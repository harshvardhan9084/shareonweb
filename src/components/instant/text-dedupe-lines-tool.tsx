'use client'

// Duplicate Line Remover — removes duplicate lines from pasted text with
// optional case-insensitive and trim-aware matching. All processing happens
// locally in this tab using plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { caseInsensitive: false, trim: true }

export function TextDedupeLinesTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-dedupe-lines', DEFAULTS)

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some text first.')
      return
    }
    const lines = value.split(/\r?\n/)
    const seen = new Set<string>()
    const out: string[] = []
    for (const line of lines) {
      const key = settings.trim ? line.trim() : line
      const finalKey = settings.caseInsensitive ? key.toLowerCase() : key
      if (!seen.has(finalKey)) {
        seen.add(finalKey)
        out.push(line)
      }
    }
    setResult(out.join('\n'))
  }, [value, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'deduplicated.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="src-text">Input text</Label>
        <Textarea
          id="src-text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste text with duplicate lines here…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="case-switch"
            checked={settings.caseInsensitive}
            onCheckedChange={(v) => set({ caseInsensitive: v })}
          />
          <Label htmlFor="case-switch">Case-insensitive</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="trim-switch"
            checked={settings.trim}
            onCheckedChange={(v) => set({ trim: v })}
          />
          <Label htmlFor="trim-switch">Trim whitespace</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Remove duplicates</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={() => { setValue(''); setResult('') }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="result-text">Result</Label>
          <Textarea
            id="result-text"
            value={result}
            readOnly
            className="min-h-40"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}