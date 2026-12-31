'use client'

// CRC32 Calculator — computes CRC32 checksums of text or files.
// Runs 100% on-device using the browser's TextEncoder and FileReader.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { upper: false }

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): string {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8)
  }
  return ((crc ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0')
}

export function Crc32CalcTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('crc32-calc', DEFAULTS)

  const computeFromBytes = useCallback((bytes: Uint8Array, name: string) => {
    const crc = crc32(bytes)
    const out = settings.upper ? crc.toUpperCase() : crc
    setResult(out)
    setFileName(name)
  }, [settings.upper])

  const computeFromText = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some text first.')
      return
    }
    const bytes = new TextEncoder().encode(text)
    computeFromBytes(bytes, 'text input')
  }, [text, computeFromBytes])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result as ArrayBuffer)
      computeFromBytes(bytes, file.name)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsArrayBuffer(file)
  }, [computeFromBytes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="crc-text">Text input</Label>
        <Input
          id="crc-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-11"
        />
      </div>
      <Button onClick={computeFromText} className="min-h-11 w-full sm:w-auto">
        Compute CRC32
      </Button>
      <DropZone
        onFiles={handleFile}
        title="Drop a file here"
        hint="or click to browse — any file type works"
        accept="*/*"
        multiple={false}
      />
      {result && (
        <div className="space-y-2">
          <Label>Checksum{fileName ? ` for ${fileName}` : ''}</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}