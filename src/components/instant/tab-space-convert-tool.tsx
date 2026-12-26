'use client'

// Tabs to Spaces — converts indentation between tabs and spaces at any width.
// Everything runs locally in this tab; no code ever leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TabSpaceConvertTool() {
  const [input, setInput] = useState('')
  const [settings, setSettings] = useToolSettings('tab-space-convert', { direction: 'tabs-to-spaces', width: 4 })

  const direction = settings.direction as 'tabs-to-spaces' | 'spaces-to-tabs'
  const width = Math.max(1, Math.min(8, Number(settings.width) || 4))

  const convert = useCallback(
    (text: string) => {
      if (direction === 'tabs-to-spaces') {
        return text.replace(/\t/g, ' '.repeat(width))
      }
      // spaces-to-tabs: match runs of spaces at line starts, aligned to tab width
      return text.replace(/^(?: {1,8})+/gm, (match) => {
        const totalSpaces = match.length
        const tabs = Math.floor(totalSpaces / width)
        const remainder = totalSpaces % width
        return '\t'.repeat(tabs) + ' '.repeat(remainder)
      })
    },
    [direction, width]
  )

  const output = useMemo(() => convert(input), [input, convert])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('There is no output to download yet.')
      return
    }
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), safeFilename('converted.txt'))
  }, [output])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('There is nothing to copy yet.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your code never leaves this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="direction">Direction</Label>
          <Select
            id="direction"
            value={direction}
            onValueChange={(v) => setSettings({ direction: v })}
          >
            <option value="tabs-to-spaces">Tabs to Spaces</option>
            <option value="spaces-to-tabs">Spaces to Tabs</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="width">Tab Width</Label>
          <Select
            id="width"
            value={String(width)}
            onValueChange={(v) => setSettings({ width: Number(v) })}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="input">Input Code</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your code here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="output">Output</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <Textarea
          id="output"
          value={output}
          readOnly
          placeholder="Converted code appears here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <ArrowRightLeft className="h-4 w-4" />
        <span>Live conversion — no button needed.</span>
      </div>
    </div>
  )
}
