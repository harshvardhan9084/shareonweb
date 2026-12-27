'use client'

// Encoding Viewer — preview text files in different encodings to find and fix
// mojibake. Uses the browser's TextDecoder API, so everything stays on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { encoding: 'utf-8' }

const ENCODINGS = [
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'utf-16le', label: 'UTF-16 LE' },
  { value: 'utf-16be', label: 'UTF-16 BE' },
  { value: 'latin1', label: 'ISO-8859-1 (Latin-1)' },
  { value: 'windows-1252', label: 'Windows-1252' },
  { value: 'shift_jis', label: 'Shift JIS' },
  { value: 'euc-jp', label: 'EUC-JP' },
  { value: 'gbk', label: 'GBK (Simplified Chinese)' },
  { value: 'big5', label: 'Big5 (Traditional Chinese)' },
  { value: 'euc-kr', label: 'EUC-KR (Korean)' },
  { value: 'iso-8859-2', label: 'ISO-8859-2 (Central European)' },
  { value: 'koi8-r', label: 'KOI8-R (Russian)' },
]

export function TextEncodingViewerTool() {
  const [file, setFile] = useState<File | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [decoded, setDecoded] = useState('')
  const [hexPreview, setHexPreview] = useState('')
  const fileRef = useRef<File | null>(null)
  const [settings, set] = useToolSettings('text-encoding-viewer', DEFAULTS)

  const processFile = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    fileRef.current = f
    setFile(f)
    f.arrayBuffer().then((buf) => {
      const arr = new Uint8Array(buf)
      setBytes(arr)
      const hex = Array.from(arr.slice(0, 16))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ')
      setHexPreview(hex)
      try {
        const text = new TextDecoder(settings.encoding).decode(arr)
        setDecoded(text)
        if (!text.trim()) {
          toast.warning('The file decoded to empty text — try another encoding.')
        }
      } catch {
        setDecoded('')
        toast.error('That encoding is not supported by this browser.')
      }
    })
  }, [settings.encoding])

  const { pick, input } = useFilePick(undefined, false, false, processFile)

  const handleEncodingChange = useCallback((value: string) => {
    set({ encoding: value })
    if (bytes) {
      try {
        const text = new TextDecoder(value).decode(bytes)
        setDecoded(text)
        if (!text.trim()) {
          toast.warning('The file decoded to empty text — try another encoding.')
        }
      } catch {
        setDecoded('')
        toast.error('That encoding is not supported by this browser.')
      }
    }
  }, [bytes, set])

  const handleDownload = useCallback(() => {
    if (!fileRef.current) return
    const blob = new Blob([decoded], { type: 'text/plain;charset=utf-8' })
    const base = fileRef.current.name.replace(/\.[^.]*$/, '') || 'decoded'
    const filename = `${base}-${settings.encoding}.txt`
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Decoded text downloaded.')
  }, [decoded, settings.encoding])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your file is read by this browser and never leaves your device." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="encoding-select">Encoding</Label>
        <Select value={settings.encoding} onValueChange={handleEncodingChange}>
          <SelectTrigger id="encoding-select" className="min-h-11 w-full sm:w-72">
            <span>{
              ENCODINGS.find((e) => e.value === settings.encoding)?.label || 'UTF-8'
            }</span>
          </SelectTrigger>
        </Select>
      </div>
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        {file ? 'Choose another file' : 'Choose a text file'}
      </Button>
      {file && bytes && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-background p-3 text-sm">
            <p className="font-medium">{file.name}</p>
            <p className="text-muted-foreground">
              {(bytes.length / 1024).toFixed(2)} KB · first bytes: <code>{hexPreview}</code>
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="preview">Preview</Label>
            <div
              id="preview"
              className="max-h-64 min-h-24 overflow-auto rounded-md border border-border bg-background p-3 text-sm whitespace-pre-wrap break-words"
            >
              {decoded || 'No text decoded.'}
            </div>
          </div>
          {decoded && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => copyWithFeedback(decoded)}
              >
                Copy text
              </Button>
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={handleDownload}
              >
                Download .txt
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}