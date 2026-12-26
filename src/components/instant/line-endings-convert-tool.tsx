'use client'

// Line Endings Converter — converts CRLF, LF, and CR line endings in text or files.
// Runs entirely in the browser using plain string operations; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  todayYMD,
  useRunShortcut,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type LineEnding = 'crlf' | 'lf' | 'cr'

export function LineEndingsConvertTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('')
  const [settings, setSettings] = useToolSettings('line-endings-convert', {
    target: 'lf' as LineEnding,
  })

  const detectEnding = useCallback((text: string): LineEnding => {
    if (text.includes('\r\n')) return 'crlf'
    if (text.includes('\r')) return 'cr'
    if (text.includes('\n')) return 'lf'
    return 'lf'
  }, [])

  const currentEnding = useMemo(() => detectEnding(value), [value, detectEnding])

  const convert = useCallback(
    (text: string, target: LineEnding): string => {
      const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      if (target === 'lf') return normalized
      if (target === 'crlf') return normalized.replace(/\n/g, '\r\n')
      return normalized.replace(/\n/g, '\r')
    },
    []
  )

  const run = useCallback(() => {
    if (!value) {
      toast.error('Paste some text or drop a file first.')
      return
    }
    const out = convert(value, settings.target)
    setResult(out)
    toast.success(`Converted to ${settings.target.toUpperCase()} line endings.`)
  }, [value, settings.target, convert])

  useRunShortcut(run)

  const handleFile = useCallback(
    async (file: File) => {
      const text = await file.text()
      setValue(text)
      setFileName(file.name)
      const detected = detectEnding(text)
      const out = convert(text, settings.target)
      setResult(out)
      toast.success(`Detected ${detected.toUpperCase()} endings. Converted to ${settings.target.toUpperCase()}.`)
    },
    [settings.target, convert, detectEnding]
  )

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
    setFileName('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const base = fileName ? safeFilename(fileName).replace(/\.[^.]+$/, '') : 'converted-text'
    const name = `${base}-${settings.target}-${todayYMD()}.txt`
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), name)
  }, [result, fileName, settings.target])

  const lineCount = useMemo(() => (value ? value.split(/\n/).length : 0), [value])
  const charCount = useMemo(() => value.length, [value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Label htmlFor="src">Input text or drop a file</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Current: {currentEnding.toUpperCase()}</Badge>
            <Badge variant="outline">{lineCount} lines</Badge>
            <Badge variant="outline">{charCount} chars</Badge>
          </div>
        </div>
        <Textarea
          id="src"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste text here or drop a file below…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2 sm:flex-1">
          <Label htmlFor="target">Convert to</Label>
          <Select
            value={settings.target}
            onValueChange={(v) => setSettings({ target: v as LineEnding })}
          >
            <SelectTrigger id="target" className="min-h-11">
              <SelectValue placeholder="Choose target line ending" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="crlf">CRLF (Windows)</SelectItem>
              <SelectItem value="lf">LF (Unix/macOS)</SelectItem>
              <SelectItem value="cr">CR (Classic Mac)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      <DropZone onFile={handleFile} />

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <Label>Result</Label>
              <Badge variant="secondary">{settings.target.toUpperCase()}</Badge>
            </div>
            <pre className="max-h-48 overflow-auto rounded-md border bg-background p-3 text-sm font-mono whitespace-pre-wrap break-words">
              {result}
            </pre>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
