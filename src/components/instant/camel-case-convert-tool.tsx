'use client'

// Camel Case Converter — converts text into camelCase, PascalCase, or dot.case
// for code naming. All logic runs in the browser; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type CaseMode = 'camel' | 'pascal' | 'dot'

const MODE_LABELS: Record<CaseMode, string> = {
  camel: 'camelCase',
  pascal: 'PascalCase',
  dot: 'dot.case',
}

function splitWords(input: string): string[] {
  return (
    input
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
  )
}

function convertLine(line: string, mode: CaseMode): string {
  const words = splitWords(line)
  if (words.length === 0) return ''

  const lower = words.map((w) => w.toLowerCase())
  const capitalized = lower.map((w) => w.charAt(0).toUpperCase() + w.slice(1))

  switch (mode) {
    case 'camel':
      return lower[0] + capitalized.slice(1).join('')
    case 'pascal':
      return capitalized.join('')
    case 'dot':
      return lower.join('.')
  }
}

export function CamelCaseConvertTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<CaseMode>('camel')
  const [copiedLine, setCopiedLine] = useState<number | null>(null)
  const [settings, setSettings] = useToolSettings('camel-case-convert', { mode: 'camel' as CaseMode })

  const activeMode = mode

  const lines = useMemo(() => input.split(/\r?\n/), [input])

  const results = useMemo(() => {
    return lines.map((line) => convertLine(line, activeMode))
  }, [lines, activeMode])

  const validLines = useMemo(() => results.filter((r) => r.length > 0), [results])

  const handleModeChange = useCallback(
    (value: string) => {
      const next = value as CaseMode
      setMode(next)
      setSettings({ mode: next })
    },
    [settings],
  )

  const handleCopyLine = useCallback(
    (line: string, index: number) => {
      if (!line) {
        toast.error('That line is empty — nothing to copy.')
        return
      }
      copyWithFeedback(line)
      setCopiedLine(index)
      window.setTimeout(() => setCopiedLine(null), 1500)
    },
    [],
  )

  const handleDownload = useCallback(() => {
    if (validLines.length === 0) {
      toast.error('Add some text first — there is nothing to download.')
      return
    }
    const content = validLines.join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const filename = safeFilename(`camel-case-${activeMode}-${new Date().toISOString().slice(0, 10)}.txt`)
    downloadBlob(blob, filename)
    toast.success(`Downloaded ${validLines.length} converted ${validLines.length === 1 ? 'line' : 'lines'}.`)
  }, [validLines, activeMode])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No text is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="camel-input">Your text — one item per line</Label>
        <Textarea
          id="camel-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. my variable name&#10;another-name_here&#10;THIS IS A LONG ONE"
          className="min-h-32 resize-y"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="camel-mode">Case mode</Label>
        <Select value={activeMode} onValueChange={handleModeChange}>
          <SelectTrigger id="camel-mode" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Choose a case" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(MODE_LABELS) as CaseMode[]).map((m) => (
              <SelectItem key={m} value={m}>
                {MODE_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-muted-foreground">Results</Label>
          <span className="text-xs text-muted-foreground">
            {validLines.length} {validLines.length === 1 ? 'line' : 'lines'} ready
          </span>
        </div>

        {validLines.length === 0 ? (
          <div className="rounded-md border border-border bg-background p-6 text-center text-sm text-muted-foreground">
            Type or paste text above — your converted names will appear here.
          </div>
        ) : (
          <ul className="space-y-2">
            {results.map((line, i) => {
              if (!line) return null
              return (
                <li key={i} className="flex items-center gap-2">
                  <code className="min-h-11 flex-1 break-all rounded-md border border-border bg-background px-3 py-2.5 text-sm">
                    {line}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-11 min-w-11 shrink-0"
                    onClick={() => handleCopyLine(line, i)}
                    aria-label={`Copy ${line}`}
                  >
                    {copiedLine === i ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <Button
        onClick={handleDownload}
        variant="outline"
        className="min-h-11 w-full sm:w-auto"
        disabled={validLines.length === 0}
      >
        <Download className="mr-2 h-4 w-4" />
        Download as .txt
      </Button>
    </div>
  )
}
