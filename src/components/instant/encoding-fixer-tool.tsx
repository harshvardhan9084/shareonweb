'use client'

// Encoding Fixer — repairs mojibake text by re-decoding bytes that were
// misread as the wrong charset (e.g., UTF-8 read as Latin-1). All decoding
// happens in this tab via TextDecoder, so nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Common wrong-encoding pairs that cause mojibake.
const PAIRS = [
  { from: 'utf-8', to: 'latin1', label: 'UTF-8 read as Latin-1' },
  { from: 'utf-8', to: 'windows-1252', label: 'UTF-8 read as Windows-1252' },
  { from: 'latin1', to: 'utf-8', label: 'Latin-1 read as UTF-8' },
  { from: 'windows-1252', to: 'utf-8', label: 'Windows-1252 read as UTF-8' },
  { from: 'latin1', to: 'windows-1252', label: 'Latin-1 read as Windows-1252' },
  { from: 'windows-1252', to: 'latin1', label: 'Windows-1252 read as Latin-1' },
]

const DEFAULTS = { live: true }

export function EncodingFixerTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('encoding-fixer', DEFAULTS)

  const results = useMemo(() => {
    if (!text.trim()) return []
    try {
      // Encode the mojibake text as bytes in the "from" encoding.
      const bytes = new TextEncoder().encode(text)
      return PAIRS.map((pair) => {
        try {
          const decoder = new TextDecoder(pair.to)
          const decoded = decoder.decode(bytes)
          // Only show a result if it actually differs from the input.
          return decoded === text || !decoded.trim()
            ? null
            : { ...pair, decoded }
        } catch {
          return null
        }
      }).filter((r): r is NonNullable<typeof r> => r !== null)
    } catch {
      return []
    }
  }, [text])

  const handlePaste = useCallback((pasted: string) => {
    setText(pasted)
  }, [])

  const clearAll = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All decoding happens right in this tab — your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="encoding-input">Mojibake text</Label>
        <Textarea
          id="encoding-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste garbled text here…"
          className="min-h-32"
          rows={5}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => handlePaste('Ã©')}
          >
            Try sample
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={clearAll}
          >
            Clear
          </Button>
        </div>
      </div>

      {results.length === 0 && text.trim() && (
        <p className="text-sm text-muted-foreground">
          No decodable repair found. Try pasting more text.
        </p>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium">Possible fixes</h2>
          {results.map((r, i) => (
            <div
              key={i}
              className="rounded-md border border-border bg-background p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {r.label}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(r.decoded)}
                >
                  Copy
                </Button>
              </div>
              <p className="mt-2 break-all text-sm">{r.decoded}</p>
            </div>
          ))}
        </div>
      )}

      {!text.trim() && (
        <p className="text-sm text-muted-foreground">
          Paste scrambled text above to see repaired versions.
        </p>
      )}
    </div>
  )
}
