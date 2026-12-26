'use client'

// Text Repeater — repeats a block of text N times, optionally with line numbers.
// All processing is done locally in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextRepeatTool() {
  const [text, setText] = useState('')
  const [count, setCount] = useState(5)
  const [settings, setSettings] = useToolSettings('text-repeat', {
    numbered: true,
    startAtZero: false,
  })

  const result = useMemo(() => {
    if (!text || count < 1) return ''
    const lines = Array.from({ length: count }, (_, i) => {
      const prefix = settings.numbered
        ? `${settings.startAtZero ? i : i + 1}. `
        : ''
      return prefix + text
    })
    return lines.join('\n')
  }, [text, count, settings.numbered, settings.startAtZero])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Add some text first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Add some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('text-repeat.txt'))
  }, [result])

  const handleCountChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const n = parseInt(e.target.value, 10)
    if (Number.isNaN(n)) {
      setCount(1)
      return
    }
    setCount(Math.min(100, Math.max(1, n)))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="repeat-input">Text to repeat</Label>
        <Textarea
          id="repeat-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste a line or block…"
          className="min-h-24"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="repeat-count">Repeat count</Label>
          <Input
            id="repeat-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={handleCountChange}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label>Numbering</Label>
          <div className="flex items-center gap-2 pt-1">
            <Switch
              checked={settings.numbered}
              onCheckedChange={(v) => setSettings({ numbered: v })}
              aria-label="Toggle line numbering"
            />
            <span className="text-sm text-muted-foreground">Add numbers</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="start-at">Start at</Label>
          <Select
            value={settings.startAtZero ? '0' : '1'}
            onValueChange={(v) => setSettings({ startAtZero: v === '0' })}
          >
            <SelectTrigger id="start-at" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0</SelectItem>
              <SelectItem value="1">1</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="repeat-result">Result</Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              disabled={!result}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!result}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <Textarea
          id="repeat-result"
          readOnly
          value={result}
          placeholder="Repeated text will appear here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
    </div>
  )
}
