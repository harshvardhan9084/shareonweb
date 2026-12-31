'use client'

// Angle Scalper — scans pasted log text for secrets (API keys, tokens,
// private IPs, emails) and redacts each occurrence with a user-selectable
// mask. Fully client-side: regex scanning happens in this tab only.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mask: '***' }

const PATTERNS: { key: string; label: string; regex: RegExp }[] = [
  { key: 'apiKey', label: 'API keys', regex: /\b(?:sk|pk|ak|rk|ghp)_[A-Za-z0-9]{16,64}\b/g },
  { key: 'token', label: 'Session tokens', regex: /\b(?:token|session|auth|jwt|bearer)[=:"\s]+[A-Za-z0-9._~+/-]{12,}=?/gi },
  { key: 'privateIp', label: 'Private IPs', regex: /\b(?:10|127|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}\b/g },
  { key: 'email', label: 'Email addresses', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { key: 'creditCard', label: 'Credit cards', regex: /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})\b/g },
]

interface MatchInfo {
  start: number
  end: number
  category: string
}

function redactText(text: string, mask: string): { cleaned: string; counts: Record<string, number>; highlights: MatchInfo[][] } {
  const counts: Record<string, number> = {}
  const highlights: MatchInfo[][] = text.split('\n').map(() => [])

  let cleaned = text
  for (const pattern of PATTERNS) {
    const re = new RegExp(pattern.regex.source, pattern.regex.flags.replace('g', '') + 'g')
    let match
    while ((match = re.exec(cleaned)) !== null) {
      counts[pattern.key] = (counts[pattern.key] || 0) + 1
      // Find line index for highlight
      const prefix = cleaned.slice(0, match.index)
      const lineIndex = prefix.split('\n').length - 1
      highlights[lineIndex].push({ start: match.index - prefix.lastIndexOf('\n') - 1, end: match.index - prefix.lastIndexOf('\n') - 1 + match[0].length, category: pattern.key })
      cleaned = cleaned.slice(0, match.index) + mask + cleaned.slice(match.index + match[0].length)
      re.lastIndex = match.index + mask.length
    }
  }
  return { cleaned, counts, highlights }
}

export function AngularScalperTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [highlights, setHighlights] = useState<MatchInfo[][]>([])
  const [settings, set] = useToolSettings('angular-scalper', DEFAULTS)

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some log text first.')
      return
    }
    const { cleaned, counts, highlights } = redactText(value, settings.mask)
    setResult(cleaned)
    setCounts(counts)
    setHighlights(highlights)
    if (Object.keys(counts).length === 0) {
      toast.info('No sensitive patterns found.')
    } else {
      const total = Object.values(counts).reduce((a, b) => a + b, 0)
      toast.success(`Redacted ${total} item${total === 1 ? '' : 's'}.`)
    }
  }, [value, settings.mask])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'redacted-log.txt')
  }, [result])

  const totalCount = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The scan runs entirely in this tab — your log never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="log-input">Log text</Label>
        <Textarea
          id="log-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste log output here..."
          className="min-h-40 font-mono text-sm"
        />
        <div className="flex items-center justify-between gap-2">
          <TwoStepClear question="Clear all log text and results?" onErase={() => { setValue(''); setResult(''); setCounts(null); setHighlights([]) }} />
          <div className="flex items-center gap-2">
            <Label htmlFor="mask-select" className="text-sm">Mask</Label>
            <Select value={settings.mask} onValueChange={(v) => set({ mask: v })}>
              <SelectTrigger id="mask-select" className="w-36 min-h-11">
                <SelectValue placeholder="Mask style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="***">***</SelectItem>
                <SelectItem value="[REDACTED]">[REDACTED]</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Scan &amp; Redact</Button>
      {counts && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PATTERNS.filter((p) => counts[p.key]).map((p) => (
            <div key={p.key} className="rounded-md border bg-background p-2 text-sm">
              <span className="text-muted-foreground">{p.label}:</span> <span className="font-medium">{counts[p.key]}</span>
            </div>
          ))}
          {totalCount === 0 && <div className="col-span-2 text-sm text-muted-foreground sm:col-span-3">No sensitive patterns found.</div>}
        </div>
      )}
      {result && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap break-all">
                {value.split('\n').map((line, i) => (
                  <span key={i} className="block">
                    {line}
                    {highlights[i]?.map((h, j) => (
                      <span key={j} className="bg-yellow-200/40 rounded-sm"> </span>
                    ))}
                  </span>
                ))}
              </pre>
            </div>
            <div className="space-y-2">
              <Label>Redacted</Label>
              <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap break-all">{result}</pre>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}