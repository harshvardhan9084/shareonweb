'use client'

// SRT to Text — strips cue numbers and timestamps from SRT subtitles,
// leaving a clean transcript. All parsing happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileText, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SrtToTextTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('srt-to-text', { mergeLines: true })
  const { pick } = useFilePick()

  const parseSrt = useCallback((input: string): string => {
    const blocks = input.trim().split(/\n\s*\n/)
    const lines: string[] = []

    for (const block of blocks) {
      const contentLines = block.split('\n').filter((line, idx, arr) => {
        if (idx === 0 && /^\d+$/.test(line.trim())) return false
        if (line.includes('-->')) return false
        return line.trim().length > 0
      })
      if (contentLines.length) lines.push(contentLines.join(' ').trim())
    }

    return lines.join('\n')
  }, [])

  const result = useMemo(() => {
    if (!value.trim()) return ''
    const parsed = parseSrt(value)
    if (!parsed) {
      toast.error('No subtitle text found. Check your SRT content.')
      return ''
    }
    return parsed
  }, [value, parseSrt])

  const handleFilePick = useCallback(async () => {
    const file = await pick()
    if (!file) return
    const text = await file.text()
    setValue(text)
    toast.success('SRT file loaded.')
  }, [pick])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('transcript.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your subtitles never leave your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="srt-input">SRT content</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleFilePick}>
            <FileText className="mr-2 h-4 w-4" />
            Pick .srt file
          </Button>
        </div>
        <Textarea
          id="srt-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your SRT subtitles here…"
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
        <Button className="min-h-11" onClick={() => copyWithFeedback(result)} disabled={!result}>
          Copy transcript
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!result}>
          <Download className="mr-2 h-4 w-4" />
          Download .txt
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Transcript</Label>
          <div className="rounded-md border bg-background p-3 text-sm leading-relaxed whitespace-pre-wrap">
            {result}
          </div>
        </div>
      )}
    </div>
  )
}