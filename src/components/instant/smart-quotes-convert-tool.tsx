'use client'

// Smart Quotes Converter — converts straight quotes to curly typographic quotes
// and back. All processing happens locally in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Direction = 'toCurly' | 'toStraight'

export function SmartQuotesConvertTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [hasConverted, setHasConverted] = useState(false)
  const [settings, setSettings] = useToolSettings('smart-quotes-convert', {
    direction: 'toCurly' as Direction,
  })

  const toCurly = useCallback((text: string): string => {
    let out = ''
    let inSingle = false
    let inDouble = false
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (ch === "'") {
        const prev = i > 0 ? text[i - 1] : ''
        const next = i < text.length - 1 ? text[i + 1] : ''
        if (inSingle) {
          out += '\u2019'
          inSingle = false
        } else if (prev && /[a-zA-Z0-9]/.test(prev) && /[a-zA-Z0-9]/.test(next)) {
          out += '\u2019'
        } else {
          out += '\u2018'
          inSingle = true
        }
      } else if (ch === '"') {
        if (inDouble) {
          out += '\u201d'
          inDouble = false
        } else {
          out += '\u201c'
          inDouble = true
        }
      } else {
        out += ch
      }
    }
    return out
  }, [])

  const toStraight = useCallback((text: string): string => {
    return text
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
  }, [])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Please type or paste some text first.')
      setResult('')
      setHasConverted(false)
      return
    }
    const out = settings.direction === 'toCurly' ? toCurly(value) : toStraight(value)
    setResult(out)
    setHasConverted(true)
  }, [value, settings.direction, toCurly, toStraight])

  const clearAll = useCallback(() => {
    setValue('')
    setResult('')
    setHasConverted(false)
  }, [])

  const handleDownload = useCallback(() => {
    if (!hasConverted || !result) return
    const ext = settings.direction === 'toCurly' ? 'curly' : 'straight'
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`smart-quotes-${ext}.txt`))
  }, [hasConverted, result, settings.direction])

  const charCount = useMemo(() => value.length, [value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="sq-input">Input text</Label>
        <Textarea
          id="sq-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste text with straight quotes…"
          className="min-h-32 resize-y"
          rows={5}
        />
        <p className="text-xs text-muted-foreground">{charCount} characters</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sq-direction">Direction</Label>
        <Select
          value={settings.direction}
          onValueChange={(v: Direction) => setSettings(v)}
        >
          <SelectTrigger id="sq-direction" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="toCurly">To curly quotes</SelectItem>
            <SelectItem value="toStraight">To straight quotes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Convert
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {hasConverted && result && (
        <div className="space-y-2">
          <Label htmlFor="sq-result">Result</Label>
          <div className="rounded-md border bg-background p-3">
            <p id="sq-result" className="break-all whitespace-pre-wrap text-sm">{result}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={() => copyWithFeedback(result)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}