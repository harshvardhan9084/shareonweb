'use client'

// SRT to VTT — converts subtitle text between SRT and WebVTT formats
// entirely in the browser. No uploads, no servers, just pure text processing.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'vtt' }

function srtToVtt(srt: string): string {
  const blocks = srt.trim().split(/\n\s*\n/)
  return blocks
    .map((block) => {
      const lines = block.split('\n')
      const timeIdx = lines.findIndex((l) => l.includes('-->'))
      if (timeIdx === -1) return ''
      const cue = lines.slice(timeIdx + 1).join('\n')
      const time = lines[timeIdx]
        .replace(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/g, '$1:$2:$3.$4')
        .replace(/(\d{2}):(\d{2}),(\d{3})/g, '00:$1:$2.$3')
      return `${time}\n${cue}`
    })
    .filter(Boolean)
    .join('\n\n')
}

function vttToSrt(vtt: string): string {
  const withoutHeader = vtt.replace(/^WEBVTT\s*\n?/, '')
  const blocks = withoutHeader.trim().split(/\n\s*\n/)
  return blocks
    .map((block, i) => {
      const lines = block.split('\n')
      const timeIdx = lines.findIndex((l) => l.includes('-->'))
      if (timeIdx === -1) return ''
      const cue = lines.slice(timeIdx + 1).join('\n')
      const time = lines[timeIdx]
        .replace(/(\d{2}):(\d{2}):(\d{2})\.(\d{3})/g, '$1:$2:$3,$4')
        .replace(/(\d{2}):(\d{2})\.(\d{3})/g, '00:$1:$2,$3')
      return `${i + 1}\n${time}\n${cue}`
    })
    .filter(Boolean)
    .join('\n\n')
}

export function SrtToVttTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('srt-to-vtt', DEFAULTS)

  const output = useMemo(() => {
    if (!input.trim()) return ''
    try {
      return settings.format === 'vtt' ? srtToVtt(input) : vttToSrt(input)
    } catch {
      return ''
    }
  }, [input, settings.format])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Convert something first.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Convert something first.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const name = settings.format === 'vtt' ? 'output.vtt' : 'output.srt'
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }, [output, settings.format])

  const handleFile = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => setInput(String(reader.result || ''))
      reader.readAsText(file)
    },
    [],
  )

  const handleUploadClick = useCallback(() => {
    const inputEl = document.createElement('input')
    inputEl.type = 'file'
    inputEl.accept = '.srt,.vtt,text/plain'
    inputEl.onchange = () => {
      const file = inputEl.files?.[0]
      if (file) handleFile([file])
    }
    inputEl.click()
  }, [handleFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your subtitle content never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="srt-input">Subtitle text</Label>
        <Textarea
          id="srt-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste SRT or WebVTT content here…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="format-select">Convert to</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
            <SelectTrigger id="format-select" className="min-h-11 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="vtt">WebVTT</SelectItem>
              <SelectItem value="srt">SRT</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="min-h-11" onClick={handleUploadClick}>
          Upload file
        </Button>
        <TwoStepClear
          question="Clear input?"
          onErase={() => setInput('')}
        />
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="output-text">Converted output</Label>
          <Textarea
            id="output-text"
            value={output}
            readOnly
            className="min-h-40"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              Download
            </Button>
            <DownloadAllButton
              files={[{ name: settings.format === 'vtt' ? 'output.vtt' : 'output.srt', blob: new Blob([output], { type: 'text/plain;charset=utf-8' }) }]}
              archiveName="output.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
