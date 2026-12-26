'use client'

// Column Merger — merges two lists of lines side by side with a custom separator.
// Works entirely on-device: no uploads, no servers.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ColumnMergerTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [settings, setSettings] = useToolSettings('column-merger', {
    separator: ', ',
  })
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => {
    const leftLines = left.split('\n')
    const rightLines = right.split('\n')
    const maxLines = Math.max(leftLines.length, rightLines.length)
    const rows: string[] = []
    for (let i = 0; i < maxLines; i++) {
      const l = leftLines[i] ?? ''
      const r = rightLines[i] ?? ''
      rows.push(l + settings.separator + r)
    }
    return rows.join('\n')
  }, [left, right, settings.separator])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet — add some lines first.')
      return
    }
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet — add some lines first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('merged-columns.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setLeft('')
    setRight('')
    toast.success('Both inputs cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="left-list">Left list</Label>
          <Textarea
            id="left-list"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder="Line one&#10;Line two&#10;Line three"
            className="min-h-40"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="right-list">Right list</Label>
          <Textarea
            id="right-list"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder="Item A&#10;Item B&#10;Item C"
            className="min-h-40"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs space-y-2">
          <Label htmlFor="separator">Separator</Label>
          <Input
            id="separator"
            value={settings.separator}
            onChange={(e) => settings.setSeparator(e.target.value)}
            placeholder=", "
            className="min-h-11"
          />
        </div>
        <Button variant="outline" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="merged-output">Merged result</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <Textarea
          id="merged-output"
          value={result}
          readOnly
          placeholder="Merged lines will appear here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
    </div>
  )
}