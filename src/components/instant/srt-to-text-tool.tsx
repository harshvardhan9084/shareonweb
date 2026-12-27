'use client'

// SRT to Text — strips timestamps and cue numbers from SRT subtitles
// to produce a clean transcript. Everything runs in this tab using
// plain browser APIs; nothing is ever uploaded anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {}

function parseSrt(input: string): string {
  const normalized = input.replace(/\r\n?/g, '\n')
  const blocks = normalized.split(/\n{2,}/)
  const lines: string[] = []

  for (const block of blocks) {
    const trimmed = block.trim()
    if (!trimmed) continue

    const blockLines = trimmed.split('\n')

    const textLines = blockLines.filter((line) => {
      const trimmedLine = line.trim()
      if (!trimmedLine) return false
      if (/^\d+$/.test(trimmedLine)) return false
      if (/^\d{1,2}:\d{2}:\d{2}[,. ]\d{1,3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[,. ]\d{1,3}$/.test(trimmedLine)) return false
      if (/^\d{1,2}:\d{2}:\d{2}\s*-->\s*\d{1,2}:\d{2}:\d{2}$/.test(trimmedLine)) return false
      return true
    })

    if (textLines.length > 0) {
      lines.push(textLines.join(' ').trim())
    }
  }

  return lines.join('\n\n')
}

export function SrtToTextTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('srt-to-text', DEFAULTS)

  const { pick, input: fileInput } = useFilePick('.srt,text/plain', false, false, (files) => {
    const file = files[0]
    if (!file) return
    file.text().then((text) => {
      setInput(text)
      const out = parseSrt(text)
      setResult(out)
      if (!out) toast.error('No dialogue found in that SRT file.')
      else toast.success('SRT parsed successfully.')
    }).catch(() => toast.error('Could not read that file.'))
  })

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste SRT content or upload a file first.')
      return
    }
    const out = parseSrt(input)
    setResult(out)
    if (!out) toast.error('No dialogue found in that SRT content.')
  }, [input])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('transcript.txt', 'transcript.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your subtitles never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="srt-input">SRT content</Label>
        <Textarea
          id="srt-input"
          placeholder="Paste your SRT subtitles here…"
          className="min-h-44"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert to text</Button>
        <Button variant="outline" className="min-h-11" onClick={pick}>Upload .srt file</Button>
        <TwoStepClear
          question="Clear the SRT input and transcript?"
          onErase={() => {
            setInput('')
            setResult('')
          }}
        />
        {fileInput}
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="srt-result">Transcript</Label>
            <span className="text-xs text-muted-foreground">{result.length.toLocaleString()} characters</span>
          </div>
          <Textarea
            id="srt-result"
            readOnly
            className="min-h-44"
            value={result}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
