'use client'

// Column Extractor — pulls the Nth column from delimited text.
// Everything happens in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ColumnExtractorTool() {
  const [settings, setSettings] = useToolSettings('column-extractor', {
    delimiter: ',',
    customDelimiter: '',
    column: '1',
  })

  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const delimiter = settings.delimiter === 'custom' ? settings.customDelimiter : settings.delimiter
  const columnIndex = parseInt(settings.column, 10) - 1

  const result = useMemo(() => {
    if (!text.trim() || !delimiter || Number.isNaN(columnIndex) || columnIndex < 0) return ''
    const lines = text.split(/\r?\n/)
    const extracted = lines
      .map((line) => {
        const parts = line.split(delimiter)
        return parts[columnIndex] !== undefined ? parts[columnIndex].trim() : ''
      })
      .join('\n')
    return extracted
  }, [text, delimiter, columnIndex])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet — enter some text and pick a column.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet — enter some text and pick a column.')
      return
    }
    const filename = safeFilename(`column-${settings.column}.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), filename)
  }, [result, settings.column])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="delimiter">Delimiter</Label>
          <Select
            value={settings.delimiter}
            onValueChange={(v) => setSettings({ delimiter: v })}
          >
            <SelectTrigger id="delimiter" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
              <SelectItem value="custom">Custom…</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.delimiter === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-delimiter">Custom delimiter</Label>
            <Input
              id="custom-delimiter"
              value={settings.customDelimiter}
              onChange={(e) => setSettings({ customDelimiter: e.target.value })}
              placeholder="e.g. :: or |"
              className="min-h-11"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="column">Column number</Label>
          <Input
            id="column"
            type="number"
            min={1}
            step={1}
            value={settings.column}
            onChange={(e) => setSettings({ column: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="input-text">Delimited text</Label>
        <Textarea
          id="input-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your delimited text here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="output-text">Extracted column</Label>
          <span className="text-xs text-muted-foreground">
            {result ? `${result.split('\n').length} line${result.split('\n').length === 1 ? '' : 's'}` : 'Waiting for input'}
          </span>
        </div>
        <Textarea
          id="output-text"
          value={result}
          readOnly
          placeholder="The extracted column appears here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={handleCopy}
          disabled={!result}
        >
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={handleDownload}
          disabled={!result}
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}