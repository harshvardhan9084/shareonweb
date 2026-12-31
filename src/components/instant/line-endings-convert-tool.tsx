'use client'

// Line Endings Converter — converts CRLF, LF and CR line endings in text or files.
// All processing happens locally in the browser via Blob and TextEncoder.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { target: 'lf' as 'lf' | 'crlf' | 'cr' }

const ENDINGS = {
  lf: '\n',
  crlf: '\r\n',
  cr: '\r',
} as const

const ENDING_LABELS = {
  lf: 'LF (Unix / macOS)',
  crlf: 'CRLF (Windows)',
  cr: 'CR (Classic Mac)',
} as const

export function LineEndingsConvertTool() {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('line-endings-convert', DEFAULTS)

  const { pick, input } = useFilePick('text/plain,.txt,.md,.csv,.json,.html,.css,.js,.ts,.py,.java,.c,.cpp,.h,.sh,.bat', false, undefined, (files) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    file.text().then((content) => {
      setText(content)
      toast.success('File loaded')
    }).catch(() => toast.error('Could not read file'))
  })

  const converted = useMemo(() => {
    if (!text) return ''
    const normalized = text.replace(/\r\n|\r|\n/g, '\n')
    return normalized.replace(/\n/g, ENDINGS[settings.target])
  }, [text, settings.target])

  const originalBytes = useMemo(() => new TextEncoder().encode(text).length, [text])
  const convertedBytes = useMemo(() => new TextEncoder().encode(converted).length, [converted])

  const run = useCallback(() => {
    if (!text) {
      toast.error('Enter text or pick a file first.')
      return
    }
    set({ target: settings.target })
    toast.success(`Converted to ${ENDING_LABELS[settings.target]}`)
  }, [text, settings.target, set])

  const handleCopy = useCallback(() => {
    if (!converted) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(converted)
  }, [converted])

  const handleDownload = useCallback(() => {
    if (!converted) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([converted], { type: 'text/plain;charset=utf-8' })
    const base = fileName ? fileName.replace(/\.[^.]*$/, '') : 'converted'
    downloadBlob(blob, `${base}-${settings.target}.txt`)
  }, [converted, fileName, settings.target])

  const handleClear = useCallback(() => {
    setText('')
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything is processed in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="line-endings-input">Text or file content</Label>
        <textarea
          id="line-endings-input"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="Paste text here or pick a file…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="line-endings-target">Target format</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v as 'lf' | 'crlf' | 'cr' })}>
            <SelectTrigger id="line-endings-target" className="min-h-11 w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lf">LF (Unix / macOS)</SelectItem>
              <SelectItem value="crlf">CRLF (Windows)</SelectItem>
              <SelectItem value="cr">CR (Classic Mac)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={run} className="min-h-11">Convert</Button>
        <Button variant="outline" onClick={pick} className="min-h-11">Pick file</Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {fileName && <p className="text-sm text-muted-foreground">File: {fileName}</p>}

      {converted && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Original: {originalBytes} bytes</span>
            <span aria-hidden="true">→</span>
            <span>Result: {convertedBytes} bytes</span>
          </div>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-sm">{converted}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">Download</Button>
          </div>
        </div>
      )}

      {input}
    </div>
  )
}
