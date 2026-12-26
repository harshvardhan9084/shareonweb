'use client'

// Char Code Converter — converts text to Unicode code points and back in any base.
// All conversion happens locally in the browser using standard JavaScript string methods.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CharCodeConvertTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [base, setBase] = useState('10')
  const [toCode, setToCode] = useState(true)
  const [settings, setSettings] = useToolSettings('char-code-convert', { separator: ' ' })

  const convert = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some text or code points first.')
      return
    }
    const radix = Number(base)
    if (toCode) {
      const codes = Array.from(input).map((ch) => ch.codePointAt(0)!.toString(radix).toUpperCase())
      setOutput(codes.join(settings.separator))
    } else {
      const parts = input.trim().split(/[\s,]+/)
      const chars = []
      for (const p of parts) {
        const n = parseInt(p, radix)
        if (Number.isNaN(n)) {
          toast.error('Invalid code points for the selected base.')
          return
        }
        chars.push(String.fromCodePoint(n))
      }
      setOutput(chars.join(''))
    }
  }, [input, base, toCode, settings.separator])

  const onInputChange = useCallback((v: string) => {
    setInput(v)
    if (v.trim()) convert()
  }, [convert])

  const download = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('char-code-output.txt'))
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex items-center gap-2">
          <Switch id="direction" checked={toCode} onCheckedChange={setToCode} />
          <Label htmlFor="direction">{toCode ? 'Text → Code' : 'Code → Text'}</Label>
        </div>
        <div className="w-full sm:w-40">
          <Label htmlFor="base">Base</Label>
          <Select value={base} onValueChange={setBase}>
            <option value="2">Binary (2)</option>
            <option value="8">Octal (8)</option>
            <option value="10">Decimal (10)</option>
            <option value="16">Hex (16)</option>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="input">{toCode ? 'Text input' : 'Code points input'}</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={toCode ? 'Type or paste text…' : 'e.g. 72 101 108 108 111'}
          className="min-h-24"
        />
      </div>
      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {output && (
        <div className="space-y-2">
          <Label>Output</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{output}</code>
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
