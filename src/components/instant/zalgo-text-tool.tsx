'use client'

// Zalgo Text Generator — adds combining diacritical marks above and below
// text to create a glitchy, corrupted look. All processing happens locally
// in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { intensity: 5 }

const ABOVE = [
  '\u030d', '\u030e', '\u0304', '\u0305', '\u033f', '\u0311', '\u0306',
  '\u0310', '\u0352', '\u0357', '\u0351', '\u0307', '\u0308', '\u030a',
  '\u0342', '\u0313', '\u0308', '\u0340', '\u0341', '\u0314', '\u031b',
  '\u0309', '\u0300', '\u0301', '\u030c', '\u0302', '\u0303', '\u030b'
]

const BELOW = [
  '\u0316', '\u0317', '\u0318', '\u0319', '\u031c', '\u031d', '\u031e',
  '\u031f', '\u0320', '\u0324', '\u0325', '\u0326', '\u0329', '\u032a',
  '\u032b', '\u032c', '\u032d', '\u032e', '\u032f', '\u0330', '\u0331',
  '\u0332', '\u0333', '\u0339', '\u033a', '\u033b', '\u033c', '\u0345',
  '\u0347', '\u0348', '\u0349', '\u034d', '\u034e', '\u035a', '\u035b',
  '\u035c', '\u035d', '\u035e', '\u035f', '\u0360', '\u0361', '\u0362'
]

function randomFrom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)]
}

function zalgoify(text: string, intensity: number): string {
  const aboveCount = Math.max(1, Math.floor(intensity * 0.7))
  const belowCount = Math.max(1, Math.floor(intensity * 0.5))
  let out = ''
  for (const ch of text) {
    if (ch.trim() === '') {
      out += ch
      continue
    }
    out += ch
    for (let i = 0; i < aboveCount; i++) out += randomFrom(ABOVE)
    for (let i = 0; i < belowCount; i++) out += randomFrom(BELOW)
  }
  return out
}

function downloadTxt(content: string, baseName: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const safe = baseName.trim().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '') || 'zalgo'
  downloadBlob(blob, `${safe}.txt`)
}

export function ZalgoTextTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('zalgo-text', DEFAULTS)

  const result = useMemo(() => zalgoify(text, settings.intensity), [text, settings.intensity])

  const handleCopy = useCallback(() => {
    if (!result.trim()) {
      toast.error('Type something first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result.trim()) {
      toast.error('Type something first.')
      return
    }
    downloadTxt(result, text || 'zalgo')
  }, [result, text])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text is never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="zalgo-input">Your text</Label>
        <Input
          id="zalgo-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type here..."
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="zalgo-intensity">Intensity: {settings.intensity}</Label>
        <Slider
          id="zalgo-intensity"
          min={1}
          max={10}
          step={1}
          value={[settings.intensity]}
          onValueChange={(v) => set({ intensity: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">Copy result</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 w-full sm:w-auto">Download .txt</Button>
        <TwoStepClear
          question="Clear your text?"
          onErase={() => setText('')}
          className="w-full sm:w-auto"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="zalgo-output">Zalgo result</Label>
          <div
            id="zalgo-output"
            className="min-h-11 rounded-md border bg-background p-3 text-sm break-words leading-relaxed"
            aria-live="polite"
          >
            {result}
          </div>
        </div>
      )}
    </div>
  )
}
