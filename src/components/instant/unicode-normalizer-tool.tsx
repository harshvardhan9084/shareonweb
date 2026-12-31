'use client'

// Unicode Normalizer — normalizes text into NFC, NFD, NFKC, or NFKD,
// showing a character-by-character breakdown. Everything runs in this tab
// with the browser's built-in String.prototype.normalize.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { form: 'NFC' }

const FORMS = ['NFC', 'NFD', 'NFKC', 'NFKD'] as const

export function UnicodeNormalizerTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('unicode-normalizer', DEFAULTS)

  const form = settings.form as (typeof FORMS)[number]

  const normalized = useMemo(() => {
    if (!text) return ''
    try {
      return text.normalize(form)
    } catch {
      return ''
    }
  }, [text, form])

  const breakdown = useMemo(() => {
    if (!text) return []
    return Array.from(text).map((char, i) => {
      const normChar = char.normalize(form)
      const originalPoints = Array.from(char)
        .map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'))
        .join(' ')
      const normalizedPoints = Array.from(normChar)
        .map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'))
        .join(' ')
      return { index: i, original: char, normalized: normChar, originalPoints, normalizedPoints }
    })
  }, [text, form])

  const handleCopy = useCallback(() => {
    if (!normalized) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(normalized)
  }, [normalized])

  const handleDownload = useCallback(() => {
    if (!normalized) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([normalized], { type: 'text/plain;charset=utf-8' }), `normalized-${form.toLowerCase()}.txt`)
  }, [normalized, form])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All text stays in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="unicode-input">Text to normalize</Label>
        <Textarea
          id="unicode-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text with accents, ligatures, or special characters…"
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <Label>Normalization form</Label>
        <RadioGroup
          value={form}
          onValueChange={(v) => set({ form: v })}
          className="flex flex-wrap gap-2"
        >
          {FORMS.map((f) => (
            <Label
              key={f}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-normal"
            >
              <RadioGroupItem value={f} className="min-h-11 min-w-11" />
              {f}
            </Label>
          ))}
        </RadioGroup>
      </div>

      {text && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="unicode-output">Normalized output ({form})</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Textarea
                id="unicode-output"
                value={normalized}
                readOnly
                className="min-h-24 flex-1 font-mono text-sm"
              />
              <div className="flex flex-row gap-2 sm:flex-col">
                <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
                  Copy
                </Button>
                <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
                  Download .txt
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Character breakdown</Label>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Original</th>
                    <th className="px-3 py-2 font-medium">Original code points</th>
                    <th className="px-3 py-2 font-medium">Normalized</th>
                    <th className="px-3 py-2 font-medium">Normalized code points</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map((row) => (
                    <tr key={row.index} className="border-t border-border">
                      <td className="px-3 py-2 text-muted-foreground">{row.index}</td>
                      <td className="px-3 py-2 font-mono">{row.original || '␀'}</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">{row.originalPoints}</td>
                      <td className="px-3 py-2 font-mono">{row.normalized || '␀'}</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">{row.normalizedPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
