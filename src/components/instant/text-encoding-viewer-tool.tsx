'use client'

// Encoding Viewer — decode a text file's raw bytes with a chosen encoding so
// mojibake becomes readable. All decoding happens in this tab via TextDecoder;
// no file content ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const ENCODINGS = [
  { label: 'UTF-8', value: 'utf-8' },
  { label: 'Latin-1 (ISO-8859-1)', value: 'iso-8859-1' },
  { label: 'Windows-1252', value: 'windows-1252' },
  { label: 'UTF-16LE', value: 'utf-16le' },
  { label: 'Shift_JIS', value: 'shift_jis' },
  { label: 'GBK', value: 'gbk' },
  { label: 'Big5', value: 'big5' },
  { label: 'EUC-JP', value: 'euc-jp' },
]

export function TextEncodingViewerTool() {
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [rawText, setRawText] = useState('')
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-text-encoding-viewer-settings-v1', {
    encoding: 'utf-8',
  })

  const decoded = useMemo(() => {
    if (!bytes) return ''
    try {
      return new TextDecoder(settings.encoding, { fatal: false }).decode(bytes)
    } catch {
      return ''
    }
  }, [bytes, settings.encoding])

  const handleFile = useCallback((file: File) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const buf = reader.result as ArrayBuffer
      setBytes(new Uint8Array(buf))
      setRawText('')
      toast.success('File loaded — choose an encoding below.')
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const handlePaste = useCallback((text: string) => {
    setRawText(text)
    setBytes(new TextEncoder().encode(text))
    setFileName('pasted-text.txt')
  }, [])

  const handleDownload = useCallback(() => {
    if (!decoded) return
    const blob = new Blob([decoded], { type: 'text/plain;charset=' + settings.encoding })
    downloadBlob(blob, safeFilename(fileName || 'decoded.txt'))
  }, [decoded, fileName, settings.encoding])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All decoding happens in this tab with the browser's TextDecoder. No file content is uploaded." />

      <DropZone onFile={handleFile} />

      <div className="space-y-2">
        <Label htmlFor="raw-paste">Or paste raw text</Label>
        <Textarea
          id="raw-paste"
          value={rawText}
          onChange={(e) => handlePaste(e.target.value)}
          placeholder="Paste text here..."
          className="min-h-24"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="encoding-select">Decode with</Label>
        <Select value={settings.encoding} onValueChange={(v) => settings.set(v)}>
          <SelectTrigger id="encoding-select" className="min-h-11 w-full sm:w-72">
            <SelectValue placeholder="Pick an encoding" />
          </SelectTrigger>
          <SelectContent>
            {ENCODINGS.map((enc) => (
              <SelectItem key={enc.value} value={enc.value}>
                {enc.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {bytes && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{bytes.length} bytes</Badge>
            <Badge variant="outline">{decoded.length} chars</Badge>
          </div>

          <div className="space-y-2">
            <Label>Decoded preview</Label>
            <div className="max-h-64 overflow-auto rounded-md border bg-background p-3 font-mono text-sm whitespace-pre-wrap break-all">
              {decoded || <span className="text-muted-foreground">(no decodable text)</span>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(decoded)}
              disabled={!decoded}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!decoded}
            >
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={() => {
                setBytes(null)
                setRawText('')
                setFileName('')
              }}
            >
              <Upload className="mr-2 h-4 w-4 rotate-180" /> Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
