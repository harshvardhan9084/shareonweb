'use client'

// SRT to VTT — converts subtitle text between SRT and WebVTT formats.
// Detects the input format automatically and converts live as you type.
// All parsing and formatting happens in this tab with plain string logic.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Cue {
  start: string
  end: string
  text: string
}

function parseSrt(srt: string): Cue[] {
  const cues: Cue[] = []
  let current: Cue | null = null

  for (const rawLine of srt.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      if (current) {
        cues.push(current)
        current = null
      }
      continue
    }

    const timeMatch = line.match(/^(\d{1,2}:\d{2}:\d{2},\d{3})\s+-{2,}\s+(\d{1,2}:\d{2}:\d{2},\d{3})$/)
    if (timeMatch) {
      current = { start: timeMatch[1].replace(',', '.'), end: timeMatch[2].replace(',', '.'), text: '' }
      continue
    }

    if (current) {
      current.text += (current.text ? '\n' : '') + line
    }
  }

  if (current) cues.push(current)
  return cues
}

function parseVtt(vtt: string): Cue[] {
  const cues: Cue[] = []
  let current: Cue | null = null

  for (const rawLine of vtt.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      if (current) {
        cues.push(current)
        current = null
      }
      continue
    }

    if (/^WEBVTT/i.test(line)) continue

    const timeMatch = line.match(/^(\d{1,2}:\d{2}:\d{2}\.\d{3})\s+-{2,}\s+(\d{1,2}:\d{2}:\d{2}\.\d{3})$/)
    if (timeMatch) {
      current = { start: timeMatch[1].replace('.', ','), end: timeMatch[2].replace('.', ','), text: '' }
      continue
    }

    if (current) {
      current.text += (current.text ? '\n' : '') + line
    }
  }

  if (current) cues.push(current)
  return cues
}

function srtToVtt(srt: string): string {
  const cues = parseSrt(srt)
  if (cues.length === 0) return ''

  const lines = ['WEBVTT', '']
  for (const cue of cues) {
    lines.push(`${cue.start} --> ${cue.end}`)
    lines.push(cue.text)
    lines.push('')
  }
  return lines.join('\n').trimEnd() + '\n'
}

function vttToSrt(vtt: string): string {
  const cues = parseVtt(vtt)
  if (cues.length === 0) return ''

  const lines: string[] = []
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i]
    lines.push(String(i + 1), `${cue.start} --> ${cue.end}`, cue.text, '')
  }
  return lines.join('\n').trimEnd() + '\n'
}

export function SrtToVttTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [isSrt, setIsSrt] = useState(true)
  const [settings, setSettings] = useToolSettings('srt-to-vtt', { autoDetect: true })

  const detectFormat = useCallback((text: string): 'srt' | 'vtt' => {
    if (!settings.autoDetect) return isSrt ? 'srt' : 'vtt'
    if (/\d{1,2}:\d{2}:\d{2},\d{3}/.test(text)) return 'srt'
    if (/\d{1,2}:\d{2}:\d{2}\.\d{3}/.test(text)) return 'vtt'
    return isSrt ? 'srt' : 'vtt'
  }, [settings.autoDetect, isSrt])

  const convert = useCallback((text: string, toVtt: boolean): string => {
    if (!text.trim()) return ''
    const out = toVtt ? srtToVtt(text) : vttToSrt(text)
    if (!out) toast.error('Could not find any subtitle cues in that text.')
    return out
  }, [])

  const handleChange = useCallback((text: string) => {
    setValue(text)
    const detected = detectFormat(text)
    const toVtt = detected === 'srt'
    setIsSrt(detected === 'srt')
    setResult(convert(text, toVtt))
  }, [detectFormat, convert])

  const pickFile = useFilePick((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      handleChange(text)
    }
    reader.readAsText(file)
  })

  const outputExt = useMemo(() => (isSrt ? '.vtt' : '.srt'), [isSrt])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(result, safeFilename(`subtitles${outputExt}`), 'text/plain')
  }, [result, outputExt])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your subtitles never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="src-subtitles">Subtitle text (SRT or WebVTT)</Label>
        <Textarea
          id="src-subtitles"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Paste SRT or VTT text here, or drop a file…"
          className="min-h-40 font-mono text-sm"
          aria-describedby="src-hint"
        />
        <p id="src-hint" className="text-xs text-muted-foreground">
          I auto-detect the format and convert to the other one.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="min-h-11" onClick={pickFile}>
          <FileText className="mr-2 h-4 w-4" />
          Pick file
        </Button>
        <Button variant="outline" className="min-h-11" onClick={() => { setValue(''); setResult('') }}>
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="out-subtitles">Converted output ({isSrt ? 'VTT' : 'SRT'})</Label>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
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
            id="out-subtitles"
            value={result}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
