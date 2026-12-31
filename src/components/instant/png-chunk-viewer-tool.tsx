'use client'

// PNG Chunk Viewer — reads a PNG file's binary structure in the browser,
// decodes IHDR metadata, and lists every chunk with type, length, and a
// data preview. All parsing uses the FileReader API; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Chunk = { type: string; length: number; data: string; critical: boolean }

type Result = {
  chunks: Chunk[]
  width: number
  height: number
  bitDepth: number
  colorType: number
  colorTypeName: string
  interlace: string
  compression: string
  filter: string
}

const DEFAULTS = { showPreview: true }

const COLOR_TYPES: Record<number, string> = {
  0: 'Grayscale',
  2: 'Truecolor (RGB)',
  3: 'Indexed-color',
  4: 'Grayscale with alpha',
  6: 'Truecolor with alpha (RGBA)'
}

function u32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0
}

function readString(bytes: Uint8Array, offset: number, len: number): string {
  let s = ''
  for (let i = 0; i < len; i++) s += String.fromCharCode(bytes[offset + i])
  return s
}

function parsePng(buffer: ArrayBuffer): Result {
  const bytes = new Uint8Array(buffer)
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== signature[i]) throw new Error('Not a valid PNG file.')
  }

  const chunks: Chunk[] = []
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 'No'
  let compression = 'Unknown'
  let filter = 'Unknown'

  while (offset + 12 <= bytes.length) {
    const length = u32(bytes, offset)
    const type = readString(bytes, offset + 4, 4)
    const dataStart = offset + 8
    const dataEnd = Math.min(dataStart + length, bytes.length)
    const critical = type === type.toUpperCase()
    let preview = ''
    const previewLen = Math.min(16, dataEnd - dataStart)
    for (let i = 0; i < previewLen; i++) {
      preview += bytes[dataStart + i].toString(16).padStart(2, '0') + ' '
    }
    if (preview) preview = preview.trim() + (dataEnd - dataStart > 16 ? ' …' : '')

    chunks.push({ type, length, data: preview, critical })

    if (type === 'IHDR') {
      if (dataEnd - dataStart < 13) throw new Error('IHDR chunk is too short.')
      width = u32(bytes, dataStart)
      height = u32(bytes, dataStart + 4)
      bitDepth = bytes[dataStart + 8]
      colorType = bytes[dataStart + 9]
      compression = bytes[dataStart + 10] === 0 ? 'Deflate' : 'Unknown'
      filter = bytes[dataStart + 11] === 0 ? 'Adaptive' : 'Unknown'
      interlace = bytes[dataStart + 12] === 0 ? 'No' : 'Adam7'
    }

    offset = dataStart + length + 4
    if (type === 'IEND') break
  }

  if (width === 0 || height === 0) throw new Error('No valid IHDR chunk found.')

  return {
    chunks,
    width,
    height,
    bitDepth,
    colorType,
    colorTypeName: COLOR_TYPES[colorType] ?? 'Unknown',
    interlace,
    compression,
    filter
  }
}

function buildReport(r: Result): string {
  const lines = [
    `PNG Chunk Report`,
    `Dimensions: ${r.width} × ${r.height} px`,
    `Bit depth: ${r.bitDepth}`,
    `Color type: ${r.colorType} (${r.colorTypeName})`,
    `Interlace: ${r.interlace}`,
    `Compression: ${r.compression}`,
    `Filter: ${r.filter}`,
    '',
    `Chunks (${r.chunks.length}):`
  ]
  for (const c of r.chunks) {
    lines.push(`${c.type} ${c.length} bytes — ${c.data}`)
  }
  return lines.join('\n')
}

export function PngChunkViewerTool() {
  const [result, setResult] = useState<Result | null>(null)
  const [settings, set] = useToolSettings('png-chunk-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Pick a PNG file first.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parsePng(reader.result as ArrayBuffer)
        setResult(parsed)
        toast.success(`Parsed ${parsed.chunks.length} chunks`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Could not parse this file.')
        setResult(null)
      }
    }
    reader.onerror = () => toast.error('Could not read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const clear = useCallback(() => {
    setResult(null)
    toast.info('Cleared viewer')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The PNG is read and parsed entirely in this tab. Nothing is sent anywhere." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a PNG here"
        hint="Or click to browse — parsed instantly"
        accept=".png,image/png"
        multiple={false}
      />
      {result && (
        <div className="space-y-4">
          <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
            <div className="text-sm">
              <span className="text-muted-foreground">Dimensions: </span>
              <span className="font-medium">{result.width} × {result.height} px</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">Color type: </span>
              <span className="font-medium">{result.colorType} — {result.colorTypeName}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">Bit depth: </span>
              <span className="font-medium">{result.bitDepth}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">Interlace: </span>
              <span className="font-medium">{result.interlace}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-medium">Chunks ({result.chunks.length})</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(buildReport(result))}>
                Copy report
              </Button>
              <TwoStepClear question="Clear viewer?" onErase={clear} />
            </div>
          </div>

          <div className="max-h-96 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Length</th>
                  <th className="px-3 py-2 font-medium">Data preview</th>
                </tr>
              </thead>
              <tbody>
                {result.chunks.map((chunk, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-3 py-2 font-mono">
                      {chunk.type}
                      {!chunk.critical && <span className="ml-2 text-xs text-amber-600">aux</span>}
                    </td>
                    <td className="px-3 py-2 font-mono">{chunk.length}</td>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                      {settings.showPreview ? chunk.data : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}