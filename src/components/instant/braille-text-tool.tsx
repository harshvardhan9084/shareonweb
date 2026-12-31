'use client'

// Braille Translator — converts text to Unicode Braille patterns and back.
// Uses the standard Unicode Braille block (U+2800–U+28FF) with a simple
// mapping from ASCII characters to dot patterns. Fully on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'toBraille' as 'toBraille' | 'fromBraille' }

// ASCII to Braille dot-pattern mapping (Unicode Braille block).
const CHAR_TO_BRAILLE: Record<string, string> = {
  a: '⠁', b: '⠃', c: '⠉', d: '⠙', e: '⠑', f: '⠋', g: '⠛', h: '⠓',
  i: '⠊', j: '⠚', k: '⠅', l: '⠇', m: '⠍', n: '⠝', o: '⠕', p: '⠏',
  q: '⠟', r: '⠗', s: '⠎', t: '⠞', u: '⠥', v: '⠧', w: '⠺', x: '⠭',
  y: '⠽', z: '⠵',
  '1': '⠁', '2': '⠃', '3': '⠉', '4': '⠙', '5': '⠑',
  '6': '⠋', '7': '⠛', '8': '⠓', '9': '⠊', '0': '⠚',
  ',': '⠂', ';': '⠆', ':': '⠒', '.': '⠲', '!': '⠖',
  '?': '⠦', '(': '⠶', ')': '⠶', ' ': ' ', '\'': '⠄', '-': '⠤',
  '"': '⠦', '/': '⠌', '@': '⠈', '&': '⠯', '*': '⠡',
  '+': '⠬', '=': '⠿', '%': '⠨', '$': '⠩', '#': '⠼',
  '_': '⠸', '|': '⠳', '~': '⠱', '^': '⠘', '[': '⠣', ']': '⠜',
  '{': '⠷', '}': '⠾', '<': '⠢', '>': '⠪', '`': '⠔'
}

// Braille pattern to ASCII reverse mapping.
const BRAILLE_TO_CHAR: Record<string, string> = Object.fromEntries(
  Object.entries(CHAR_TO_BRAILLE).map(([k, v]) => [v, k])
)

function toBraille(text: string): string {
  return text
    .toLowerCase()
    .split('')
    .map((ch) => CHAR_TO_BRAILLE[ch] ?? ch)
    .join('')
}

function fromBraille(text: string): string {
  return text
    .split('')
    .map((ch) => BRAILLE_TO_CHAR[ch] ?? ch)
    .join('')
}

export function BrailleTextTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('braille-text', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some text or Braille first.')
      setOutput('')
      return
    }
    const result =
      settings.mode === 'toBraille' ? toBraille(input) : fromBraille(input)
    setOutput(result)
  }, [input, settings.mode])

  const handleModeChange = useCallback(
    (value: string) => {
      set({ mode: value as 'toBraille' | 'fromBraille' })
      setOutput('')
    },
    [set]
  )

  const placeholder = useMemo(
    () =>
      settings.mode === 'toBraille'
        ? 'Type or paste text here…'
        : 'Paste Braille dots here…',
    [settings.mode]
  )

  const handlePaste = useCallback(
    (text: string) => {
      setInput(text)
      const result =
        settings.mode === 'toBraille' ? toBraille(text) : fromBraille(text)
      setOutput(result)
    },
    [settings.mode]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="braille-mode">Direction</Label>
          <Select value={settings.mode} onValueChange={handleModeChange}>
            <SelectTrigger id="braille-mode" className="min-h-11 w-full">
              <span>{settings.mode === 'toBraille' ? 'Text → Braille' : 'Braille → Text'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="toBraille">Text → Braille</SelectItem>
              <SelectItem value="fromBraille">Braille → Text</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="braille-input">
            {settings.mode === 'toBraille' ? 'Plain text' : 'Braille input'}
          </Label>
          <Input
            id="braille-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          {settings.mode === 'toBraille' ? 'Convert to Braille' : 'Decode Braille'}
        </Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => {
            setInput('')
            setOutput('')
          }}
        />
      </div>

      {output && (
        <div className="space-y-2">
          <Label htmlFor="braille-output">Result</Label>
          <div className="flex items-center gap-2">
            <code
              id="braille-output"
              className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm"
            >
              {output}
            </code>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(output)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}