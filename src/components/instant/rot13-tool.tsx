'use client'

// ROT13 — Apply ROT13 and ROT-N letter rotation to text entirely on this
// device using plain browser APIs. Nothing is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { shift: 13 }

export function Rot13Tool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('rot13', DEFAULTS)

  const rotate = useCallback((text: string, shift: number) => {
    const s = ((shift % 26) + 26) % 26
    return text.replace(/[a-zA-Z]/g, (char) => {
      const isUpper = char === char.toUpperCase()
      const base = isUpper ? 65 : 97
      return String.fromCharCode(((char.charCodeAt(0) - base + s) % 26) + base)
    })
  }, [])

  const result = useMemo(() => rotate(value, settings.shift), [value, settings.shift, rotate])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet — type some text first.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is rotated in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="rot13-input">Original text</Label>
        <Input
          id="rot13-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste text here..."
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="rot13-shift">Shift</Label>
          <span className="text-sm text-muted-foreground">{settings.shift}</span>
        </div>
        <Slider
          id="rot13-shift"
          min={1}
          max={25}
          step={1}
          value={[settings.shift]}
          onValueChange={([shift]) => set({ shift })}
          className="py-2"
        />
        <p className="text-xs text-muted-foreground">
          Shift 13 is classic ROT13. Pick any other shift for a custom ROT-N.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="rot13-output">Rotated text</Label>
          <TwoStepClear
            onErase={() => setValue('')}
            question="Clear the rotated text?"
          />
        </div>
        <div className="min-h-11 rounded-md border bg-background p-3">
          <p id="rot13-output" className="break-words text-sm">
            {result || <span className="text-muted-foreground">Result appears here...</span>}
          </p>
        </div>
      </div>

      <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">
        Copy result
      </Button>
    </div>
  )
}