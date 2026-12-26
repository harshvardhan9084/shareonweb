'use client'

// Hex Dump — turns any file or text into a classic hex + ASCII dump.
// All byte processing happens locally with FileReader and TextEncoder.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, FileUp, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BYTES_PER_LINE = 16

export function HexDumpTool() {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [dump, setDump] = useState('')
  const [copied, setCopied] = useState(false)
  const [runId, setRunId] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useToolSettings('hex-dump', { uppercase: false })

  const buildDump = useCallback((bytes: Uint8Array) => {
    const lines: string[] = []
    for (let i = 0; i < bytes.length; i += BYTES_PER_LINE) {
      const slice = bytes.slice(i, i + BYTES_PER_LINE)
      const offset = i.toString(16).padStart(8, '0')
      const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ')
      const ascii = Array.from(slice, (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('')
      lines.push(settings.uppercase ? `${offset}  ${hex.toUpperCase()}  ${ascii}` : `${offset}  ${hex}  ${ascii}`)
    }
    return lines.join('\n')
  }, [settings.uppercase])

  const runFromText = useCallback(() => {
    if (!text.trim()) {
      setDump('')
      toast.error('Enter some text or drop a file first.')
      return
    }
    const bytes = new TextEncoder().encode(text)
    setDump(buildDump(bytes))
    setRunId((id) => id + 1)
  }, [text, buildDump])

  const runFromFile = useCallback((file: File) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result as ArrayBuffer)
      setDump(buildDump(bytes))
      setRunId((id) => id + 1)
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsArrayBuffer(file)
  }, [buildDump])

  useEffect(() => {
    if (fileName && dump) {
      toast.success(`Dump ready for ${safeFilename(fileName)}`)
      setFileName('')
    }
  }, [runId]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownload = useCallback(() => {
    if (!dump) return
    const base = fileName ? safeFilename(fileName).replace(/\.[^.]+$/, '') : 'hex-dump'
    downloadBlob(new Blob([dump], { type: 'text/plain' }), `${base}.txt`)
  }, [dump, fileName])

  const handleCopy = useCallback(() => {
    if (!dump) return
    copyWithFeedback(dump)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [dump])

  const clearAll = useCallback(() => {
    setText('')
    setDump('')
    setFileName('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <DropZone
        onFile={runFromFile}
        accept="*/*"
        className="min-h-11 rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground"
      >
        <FileUp className="mx-auto mb-2 h-5 w-5" />
        Drop a file here or click to browse
      </DropZone>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        aria-label="Choose a file to dump"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) runFromFile(f)
        }}
      />
      <div className="space-y-2">
        <Label htmlFor="hex-text">Or paste text</Label>
        <Textarea
          id="hex-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-24"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={runFromText} className="min-h-11 flex-1 sm:flex-none">
          Dump text
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {dump && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label className="flex-1">Hex dump</Label>
            <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-3 text-xs leading-5">
            <code>{dump}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
