'use client'

// Caesar Cipher — shifts letters by a chosen amount and shows all 26
// possible shifts. Everything stays on this device: the input text never
// leaves the browser tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function shiftChar(char: string, shift: number): string {
  const code = char.charCodeAt(0)
  if (code >= 65 && code <= 90) {
    return String.fromCharCode(((code - 65 + shift) % 26 + 26) % 26 + 65)
  }
  if (code >= 97 && code <= 122) {
    return String.fromCharCode(((code - 97 + shift) % 26 + 26) % 26 + 97)
  }
  return char
}

function shiftText(text: string, shift: number): string {
  let out = ''
  for (const char of text) {
    out += shiftChar(char, shift)
  }
  return out
}

export function CaesarCipherTool() {
  const [text, setText] = useState('')
  const [shift, setShift] = useState(3)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [settings, setSettings] = useToolSettings('caesar-cipher', { preserveCase: true })

  const result = useMemo(() => shiftText(text, shift), [text, shift])

  const allShifts = useMemo(() => {
    const shifts: { shift: number; text: string }[] = []
    for (let i = 0; i < 26; i++) {
      shifts.push({ shift: i, text: shiftText(text, i) })
    }
    return shifts
  }, [text])

  const copyShift = useCallback((index: number, value: string) => {
    copyWithFeedback(value)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 1500)
  }, [])

  const downloadResult = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet — type a message first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`caesar-shift-${shift}.txt`))
  }, [result, shift])

  const reset = useCallback(() => {
    setText('')
    setShift(3)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="caesar-input">Message</Label>
        <Input
          id="caesar-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your message…"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="caesar-shift">Shift amount: {shift}</Label>
        <Slider
          id="caesar-shift"
          min={-25}
          max={25}
          step={1}
          value={[shift]}
          onValueChange={(vals) => setShift(vals[0])}
          className="py-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>-25</span>
          <span>0</span>
          <span>25</span>
        </div>
      </div>

      {text && (
        <div className="space-y-2">
          <Label>Result (shift {shift})</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyShift(-1, result)}
              >
                {copiedIndex === -1 ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={downloadResult}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}

      {text && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>All 26 shifts</Label>
            <Button variant="ghost" size="sm" onClick={reset} className="min-h-11">
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border">
            <div className="divide-y">
              {allShifts.map((item, i) => (
                <div key={item.shift} className="flex items-center gap-2 p-2">
                  <span className="w-10 shrink-0 text-xs text-muted-foreground">
                    +{item.shift}
                  </span>
                  <code className="flex-1 break-all text-sm">{item.text}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 shrink-0"
                    onClick={() => copyShift(i, item.text)}
                  >
                    {copiedIndex === i ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}