'use client'

// Text Truncator — cuts text to an exact length with an ellipsis and an
// optional word-boundary mode. Everything runs in this tab, so your text
// never leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextTruncateTool() {
  const [value, setValue] = useState('')
  const [maxLen, setMaxLen] = useState(80)
  const settings = useToolSettings('sow-text-truncate-settings-v1', {
    wordBoundary: true,
    ellipsis: true,
  })

  const truncate = useCallback(
    (text: string, max: number, word: boolean, ell: boolean) => {
      if (text.length <= max) return text
      const slice = text.slice(0, max - (ell ? 1 : 0))
      const trimmed = word ? slice.slice(0, Math.max(slice.lastIndexOf(' '), 0)) : slice
      const base = trimmed.replace(/\s+$/, '')
      return ell ? base + '…' : base
    },
    []
  )

  const result = useMemo(
    () => truncate(value, maxLen, settings.wordBoundary, settings.ellipsis),
    [value, maxLen, settings.wordBoundary, settings.ellipsis, truncate]
  )

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = Number(e.target.value)
    if (!Number.isFinite(n) || n < 1) {
      toast.error('Max length must be at least 1.')
      return
    }
    setMaxLen(Math.min(Math.floor(n), 10000))
  }

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), safeFilename('truncated-text.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setMaxLen(80)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="truncate-input">Input text</Label>
        <textarea
          id="truncate-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste your text here…"
          rows={5}
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="max-length">Max length (characters)</Label>
          <Input
            id="max-length"
            type="number"
            min={1}
            max={10000}
            value={maxLen}
            onChange={handleMaxChange}
            className="min-h-11"
          />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="word-boundary" className="cursor-pointer">Respect word boundaries</Label>
            <Switch
              id="word-boundary"
              checked={settings.wordBoundary}
              onCheckedChange={(c) => settings.set('wordBoundary', c)}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="ellipsis" className="cursor-pointer">Add ellipsis</Label>
            <Switch
              id="ellipsis"
              checked={settings.ellipsis}
              onCheckedChange={(c) => settings.set('ellipsis', c)}
            />
          </div>
        </div>
      </div>

      <div className="rounded-md border border-border bg-background p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">Result</span>
          <span className="text-xs text-muted-foreground">
            {result.length} / {maxLen} chars
          </span>
        </div>
        <p className="break-words text-sm" aria-live="polite">
          {result || <span className="text-muted-foreground">Truncated text appears here.</span>}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => copyWithFeedback(result)}
          disabled={!result}
        >
          <Copy className="mr-2 size-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleDownload}
          disabled={!result}
        >
          <Download className="mr-2 size-4" />
          Download
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}
