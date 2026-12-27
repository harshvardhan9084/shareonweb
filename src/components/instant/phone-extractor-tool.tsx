'use client'

// Phone Extractor — finds and normalizes phone numbers in any text using
// plain browser regex. Everything stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeCountryCode: true }

const PHONE_REGEX = /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}/g

function normalizePhone(raw: string, includeCountryCode: boolean): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    const local = digits.slice(1)
    const formatted = `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
    return includeCountryCode ? `+1 ${formatted}` : formatted
  }
  if (digits.length > 11) {
    const country = digits.slice(0, digits.length - 10)
    const local = digits.slice(-10)
    const formatted = `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
    return includeCountryCode ? `+${country} ${formatted}` : formatted
  }
  return raw.trim()
}

export function PhoneExtractorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('phone-extractor', DEFAULTS)

  const results = useMemo(() => {
    if (!text.trim()) return []
    const matches = text.match(PHONE_REGEX) || []
    return matches.map((m) => ({
      original: m.trim(),
      normalized: normalizePhone(m, settings.includeCountryCode),
    }))
  }, [text, settings.includeCountryCode])

  const files = useMemo(
    () =>
      results.map((r, i) => ({
        name: `phone-${i + 1}.txt`,
        blob: new Blob([r.normalized], { type: 'text/plain' }),
      })),
    [results]
  )

  const handleCopyAll = useCallback(async () => {
    if (results.length === 0) {
      toast.error('No phone numbers found yet.')
      return
    }
    const all = results.map((r) => r.normalized).join('\n')
    const ok = await copyWithFeedback(all)
    if (ok) toast.success(`Copied ${results.length} number${results.length === 1 ? '' : 's'}.`)
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="phone-text">Paste or type your text</Label>
        <Textarea
          id="phone-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Call me at (555) 123-4567 or +1 555-987-6543"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary" className="text-sm">
          {results.length} found
        </Badge>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={handleCopyAll}
          disabled={results.length === 0}
        >
          Copy all
        </Button>
        <DownloadAllButton files={files} archiveName="phone-numbers.txt" />
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <Label>Results</Label>
          <ul className="space-y-2">
            {results.map((r, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 rounded-md border bg-background p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm">{r.normalized}</p>
                  <p className="truncate text-xs text-muted-foreground">{r.original}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => copyWithFeedback(r.normalized)}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {text.trim() && results.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No phone numbers found. Try a format like (555) 123-4567 or +1 555-987-6543.
        </p>
      )}
    </div>
  )
}
