'use client'

// Text Cleaner — fixes pasted text: broken lines, extra spaces, weird dashes,
// and invisible junk. All processing happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextCleanerTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('text-cleaner-settings-v1', {
    fixLines: true,
    extraSpaces: true,
    dashes: true,
    quotes: false,
    invisible: true,
    trimLines: false,
  })

  const clean = useCallback(
    (raw: string): string => {
      let out = raw

      if (settings.invisible) {
        // Strip zero-width chars, BOM, and other control/format chars
        out = out.replace(/[\u200B-\u200D\uFEFF\u00AD\u2060\u200E\u200F\u202A-\u202E]/g, '')
      }

      if (settings.fixLines) {
        // Normalize CRLF / CR to LF, then merge single breaks into spaces
        out = out.replace(/\r\n?/g, '\n')
        out = out.replace(/\n{2,}/g, '\n\n')
        out = out.replace(/([^\n])\n([^\n])/g, '$1 $2')
      }

      if (settings.extraSpaces) {
        out = out.replace(/[ \t]+/g, ' ')
        out = out.replace(/ ?\n ?/g, '\n')
        out = out.replace(/^ +| +$/gm, '')
      }

      if (settings.dashes) {
        out = out.replace(/[—–―]/g, '-')
      }

      if (settings.quotes) {
        out = out.replace(/[‘’]/g, "'")
        out = out.replace(/[“”]/g, '"')
      }

      if (settings.trimLines) {
        out = out.replace(/\n{3,}/g, '\n\n')
        out = out.trim()
      }

      return out
    },
    [settings]
  )

  const result = useMemo(() => clean(value), [value, clean])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('cleaned-text.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="text-cleaner-input">Pasted text</Label>
        <textarea
          id="text-cleaner-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste messy text here…"
          className="min-h-11 w-full rounded-md border-border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          rows={6}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="fix-lines" className="cursor-pointer">Fix broken lines</Label>
          <Switch id="fix-lines" checked={settings.fixLines} onCheckedChange={(v) => settings.set({ fixLines: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="extra-spaces" className="cursor-pointer">Collapse extra spaces</Label>
          <Switch id="extra-spaces" checked={settings.extraSpaces} onCheckedChange={(v) => settings.set({ extraSpaces: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="dashes" className="cursor-pointer">Normalize dashes</Label>
          <Switch id="dashes" checked={settings.dashes} onCheckedChange={(v) => settings.set({ dashes: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="quotes" className="cursor-pointer">Straighten quotes</Label>
          <Switch id="quotes" checked={settings.quotes} onCheckedChange={(v) => settings.set({ quotes: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="invisible" className="cursor-pointer">Strip invisible junk</Label>
          <Switch id="invisible" checked={settings.invisible} onCheckedChange={(v) => settings.set({ invisible: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="trim-lines" className="cursor-pointer">Trim blank lines</Label>
          <Switch id="trim-lines" checked={settings.trimLines} onCheckedChange={(v) => settings.set({ trimLines: v })} />
        </div>
      </div>

      {value && (
        <div className="space-y-2">
          <Label>Cleaned result</Label>
          <div className="rounded-md border-border bg-background p-3">
            <p className="whitespace-pre-wrap break-words text-sm">{result}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleCopy}
            >
              <Copy className="mr-2 size-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 size-4" />
              Download
            </Button>
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={handleClear}
            >
              <Trash2 className="mr-2 size-4" />
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}