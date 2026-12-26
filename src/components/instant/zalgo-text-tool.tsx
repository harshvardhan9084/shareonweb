'use client'

// Zalgo Text Generator — adds combining diacritical marks above and below text
// for a corrupted glitch effect. Everything runs locally in the browser.

import { useCallback, useState } from 'react'
import { Copy, Download, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MARKS_ABOVE = [
  '\u0300', '\u0301', '\u0302', '\u0303', '\u0304', '\u0305', '\u0306', '\u0307',
  '\u0308', '\u0309', '\u030A', '\u030B', '\u030C', '\u030D', '\u030E', '\u030F',
  '\u0310', '\u0311', '\u0312', '\u0313', '\u0314', '\u0315', '\u0316', '\u0317',
  '\u0318', '\u0319', '\u031A', '\u031B', '\u031C', '\u031D', '\u031E', '\u031F',
  '\u0320', '\u0321', '\u0322', '\u0323', '\u0324', '\u0325', '\u0326', '\u0327',
  '\u0328', '\u0329', '\u032A', '\u032B', '\u032C', '\u032D', '\u032E', '\u032F',
  '\u0330', '\u0331', '\u0332', '\u0333', '\u0334', '\u0335', '\u0336', '\u0337',
  '\u0338', '\u0339', '\u033A', '\u033B', '\u033C', '\u033D', '\u033E', '\u033F',
  '\u0340', '\u0341', '\u0342', '\u0343', '\u0344', '\u0345', '\u0346', '\u0347',
  '\u0348', '\u0349', '\u034A', '\u034B', '\u034C', '\u034D', '\u034E', '\u034F',
  '\u0350', '\u0351', '\u0352', '\u0353', '\u0354', '\u0355', '\u0356', '\u0357',
  '\u0358', '\u0359', '\u035A', '\u035B', '\u035C', '\u035D', '\u035E', '\u035F',
  '\u0360', '\u0361', '\u0362', '\u0363', '\u0364', '\u0365', '\u0366', '\u0367',
  '\u0368', '\u0369', '\u036A', '\u036B', '\u036C', '\u036D', '\u036E', '\u036F'
]

const MARKS_BELOW = [
  '\u0316', '\u0317', '\u0318', '\u0319', '\u031A', '\u031B', '\u031C', '\u031D',
  '\u031E', '\u031F', '\u0320', '\u0321', '\u0322', '\u0323', '\u0324', '\u0325',
  '\u0326', '\u0327', '\u0328', '\u0329', '\u032A', '\u032B', '\u032C', '\u032D',
  '\u032E', '\u032F', '\u0330', '\u0331', '\u0332', '\u0333', '\u0334', '\u0335',
  '\u0336', '\u0337', '\u0338', '\u0339', '\u033A', '\u033B', '\u033C', '\u033D',
  '\u033E', '\u033F', '\u0340', '\u0341', '\u0342', '\u0343', '\u0344', '\u0345',
  '\u0346', '\u0347', '\u0348', '\u0349', '\u034A', '\u034B', '\u034C', '\u034D',
  '\u034E', '\u034F', '\u0350', '\u0351', '\u0352', '\u0353', '\u0354', '\u0355',
  '\u0356', '\u0357', '\u0358', '\u0359', '\u035A', '\u035B', '\u035C', '\u035D',
  '\u035E', '\u035F', '\u0360', '\u0361', '\u0362', '\u0363', '\u0364', '\u0365',
  '\u0366', '\u0367', '\u0368', '\u0369', '\u036A', '\u036B', '\u036C', '\u036D',
  '\u036E', '\u036F'
]

const MARKS_INSIDE = ['\u0335', '\u0336', '\u0337', '\u0338', '\u0339', '\u033A', '\u033B', '\u033C', '\u033D', '\u033E', '\u033F']

function randomMark(marks: string[]): string {
  return marks[Math.floor(Math.random() * marks.length)]
}

function zalgofy(input: string, above: number, below: number, inside: number): string {
  let result = ''
  for (const char of input) {
    result += char
    const countAbove = Math.floor(Math.random() * above)
    const countBelow = Math.floor(Math.random() * below)
    const countInside = Math.floor(Math.random() * inside)
    for (let i = 0; i < countAbove; i++) result += randomMark(MARKS_ABOVE)
    for (let i = 0; i < countBelow; i++) result += randomMark(MARKS_BELOW)
    for (let i = 0; i < countInside; i++) result += randomMark(MARKS_INSIDE)
  }
  return result
}

export function ZalgoTextTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const settings = useToolSettings('zalgo-text-settings-v1', { above: 5, below: 5, inside: 2 })

  const handleGenerate = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    setResult(zalgofy(value, settings.above, settings.below, settings.inside))
  }, [value, settings])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('zalgo-text.txt'))
  }, [result])

  const handleRandomize = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    setResult(zalgofy(value, 8, 8, 3))
  }, [value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="zalgo-input">Your text</Label>
        <Input
          id="zalgo-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type something creepy..."
          className="min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="zalgo-above">Above marks: {settings.above}</Label>
          <Slider
            id="zalgo-above"
            min={1}
            max={12}
            step={1}
            value={[settings.above]}
            onValueChange={(v) => settings.set({ ...settings, above: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="zalgo-below">Below marks: {settings.below}</Label>
          <Slider
            id="zalgo-below"
            min={1}
            max={12}
            step={1}
            value={[settings.below]}
            onValueChange={(v) => settings.set({ ...settings, below: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="zalgo-inside">Inside marks: {settings.inside}</Label>
          <Slider
            id="zalgo-inside"
            min={0}
            max={6}
            step={1}
            value={[settings.inside]}
            onValueChange={(v) => settings.set({ ...settings, inside: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleGenerate} className="min-h-11">Generate</Button>
        <Button onClick={handleRandomize} variant="outline" className="min-h-11">
          <Sparkles className="mr-2 h-4 w-4" /> Randomize
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <div className="flex-1 rounded-md border bg-background p-3">
              <p className="break-words text-sm leading-relaxed">{result}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" /> Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}