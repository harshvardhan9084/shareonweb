'use client'

// Braille Translator — converts text to Unicode Braille patterns and back.
// All logic runs in this tab; no data leaves your device.

import { useMemo, useState } from 'react'
import { Copy, Download, ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BRAILLE_START = 0x2800

const CHAR_MAP: Record<string, number> = {
  a: 1, b: 3, c: 9, d: 25, e: 17, f: 11, g: 27, h: 19, i: 10, j: 26,
  k: 5, l: 7, m: 13, n: 29, o: 21, p: 15, q: 31, r: 23, s: 14, t: 30,
  u: 37, v: 39, w: 58, x: 45, y: 61, z: 53,
  '1': 1, '2': 3, '3': 9, '4': 25, '5': 17, '6': 11, '7': 27, '8': 19, '9': 10, '0': 26,
  ',': 2, ';': 6, ':': 14, '.': 30, '!': 6, '?': 22, '(': 38, ')': 46, ' ': 0
}

const REVERSE_MAP = new Map<number, string>()
for (const [char, code] of Object.entries(CHAR_MAP)) {
  if (!REVERSE_MAP.has(code)) REVERSE_MAP.set(code, char)
}

function textToBraille(text: string): string {
  let out = ''
  for (const ch of text.toLowerCase()) {
    const code = CHAR_MAP[ch]
    if (code !== undefined) {
      out += String.fromCharCode(BRAILLE_START + code)
    } else {
      out += ch
    }
  }
  return out
}

function brailleToText(input: string): string {
  let out = ''
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= BRAILLE_START && code < BRAILLE_START + 64) {
      const mapped = REVERSE_MAP.get(code - BRAILLE_START)
      out += mapped ?? '?'
    } else {
      out += ch
    }
  }
  return out
}

export function BrailleTextTool() {
  const [input, setInput] = useState('')
  const [toBraille, setToBraille] = useState(true)
  const [settings, setSettings] = useToolSettings('braille-text', { defaultMode: 'toBraille' })

  const result = useMemo(() => {
    if (!input) return ''
    return toBraille ? textToBraille(input) : brailleToText(input)
  }, [input, toBraille])

  const handleModeChange = () => {
    setToBraille((prev) => !prev)
    setInput('')
  }

  const handleCopy = async () => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result)
  }

  const handleDownload = () => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(result, safeFilename('braille-output.txt'), 'text/plain')
  }

  const handleSwap = () => {
    if (result) {
      setInput(result)
    }
    setToBraille((prev) => !prev)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="mode-switch" className="text-sm font-medium">
          {toBraille ? 'Text → Braille' : 'Braille → Text'}
        </Label>
        <Switch
          id="mode-switch"
          checked={toBraille}
          onCheckedChange={handleModeChange}
          aria-label="Switch conversion direction"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="braille-input">Input</Label>
        <Textarea
          id="braille-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={toBraille ? 'Type or paste text here…' : 'Paste Braille characters here…'}
          className="min-h-32 resize-y"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleSwap} variant="outline" className="min-h-11">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Swap
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="braille-result">Output</Label>
          <div className="rounded-md border bg-background p-3">
            <p id="braille-result" className="break-all text-sm leading-relaxed" lang={toBraille ? 'und' : 'en'}>
              {result}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} variant="outline" className="min-h-11">
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
