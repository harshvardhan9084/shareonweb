'use client'

// Text Joiner — join lines with a comma, space, pipe, or custom delimiter.
// Everything runs on this device; no text is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextJoinerTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('text-joiner', {
    delimiter: 'comma',
    customDelimiter: '',
  })

  const delimiters = useMemo(
    () => ({
      comma: ',',
      space: ' ',
      pipe: ' | ',
      custom: settings.customDelimiter,
    }),
    [settings.customDelimiter],
  )

  const joined = useMemo(() => {
    const delim = delimiters[settings.delimiter as keyof typeof delimiters] ?? ','
    return value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join(delim)
  }, [value, delimiters, settings.delimiter])

  const handleCopy = useCallback(() => {
    if (!joined) {
      toast.error('Nothing to copy — add some lines first.')
      return
    }
    copyWithFeedback(joined)
  }, [joined])

  const handleDownload = useCallback(() => {
    if (!joined) {
      toast.error('Nothing to download — add some lines first.')
      return
    }
    const blob = new Blob([joined], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('joined-text.txt'))
  }, [joined])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="joiner-input">Lines to join</Label>
        <Textarea
          id="joiner-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="One line per item…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="joiner-delimiter">Delimiter</Label>
          <Select
            value={settings.delimiter}
            onValueChange={(v) => setSettings({ delimiter: v })}
          >
            <SelectTrigger id="joiner-delimiter" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a delimiter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comma">Comma (,)</SelectItem>
              <SelectItem value="space">Space ( )</SelectItem>
              <SelectItem value="pipe">Pipe ( | )</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.delimiter === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="joiner-custom">Custom delimiter</Label>
            <Input
              id="joiner-custom"
              value={settings.customDelimiter}
              onChange={(e) => setSettings({ customDelimiter: e.target.value })}
              placeholder="e.g. ---"
              className="min-h-11 font-mono"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Result</Label>
        <div className="rounded-md border bg-background p-4">
          <p className="break-all text-sm text-muted-foreground">
            {joined || 'Joined text will appear here.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          onClick={handleCopy}
          className="min-h-11 flex-1"
          disabled={!joined}
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="min-h-11 flex-1"
          disabled={!joined}
        >
          <Download className="mr-2 h-4 w-4" />
          Download .txt
        </Button>
      </div>
    </div>
  )
}
