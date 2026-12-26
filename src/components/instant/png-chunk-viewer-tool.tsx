'use client'

// PNG Chunk Viewer — parses the binary structure of a PNG file in the
// browser: validates the signature, walks every chunk (length, type, data
// size), and decodes IHDR into width/height/bit depth/color type. All
// parsing happens locally with FileReader and TextDecoder.

import { useCallback, useState } from 'react'
import { FileImage } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type PngChunk = { type: string; length: number; offset: number; dataSize: number }

type ParsedPng = {
  signatureOk: boolean
  width?: number
  height?: number
  bitDepth?: number
  colorType?: number
  colorTypeName?: string
  compression?: number
  filter?: number
  interlace?: number
  chunks: PngChunk[]
}

const COLOR_TYPES: Record<number, string> = {
  0: 'Grayscale',
  2: 'Truecolor',
  3: 'Indexed-color (palette)',
  4: 'Grayscale with alpha',
  6: 'Truecolor with alpha',
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

export function PngChunkViewerTool() {
  const [result, setResult] = useState<ParsedPng | null>(null)
  const [settings, setSettings] = useToolSettings('png-chunk-viewer', { showEmpty: false })

  const parsePng = useCallback(
    async (file: File) => {
      const buf = await file.arrayBuffer()
      const bytes = new Uint8Array(buf)

      if (bytes.length < 8) {
        setResult(null)
        toast.error('File is too small to be a PNG.')
        return
      }

      const signatureOk = PNG_SIGNATURE.every((v, i) => bytes[i] === v)
      if (!signatureOk) {
        setResult(null)
        toast.error('Invalid PNG signature.')
        return
      }

      const chunks: PngChunk[] = []
      let offset = 8
      let ihdr: { width?: number; height?: number; bitDepth?: number; colorType?: number; compression?: number; filter?: number; interlace?: number } = {}

      while (offset + 8 <= bytes.length) {
        const lenView = new DataView(bytes.buffer, offset, 4)
        const length = lenView.getUint32(0, false)
        const type = new TextDecoder().decode(bytes.subarray(offset + 4, offset + 8))
        const dataStart = offset + 8
        const dataEnd = dataStart + length

        if (dataEnd > bytes.length) {
          toast.error('Truncated chunk data.')
          break
        }

        chunks.push({ type, length, offset, dataSize: length })

        if (type === 'IHDR' && length >= 13) {
          const dv = new DataView(bytes.buffer, dataStart, 13)
          ihdr = {
            width: dv.getUint32(0, false),
            height: dv.getUint32(4, false),
            bitDepth: dv.getUint8(8),
            colorType: dv.getUint8(9),
            compression: dv.getUint8(10),
            filter: dv.getUint8(11),
            interlace: dv.getUint8(12),
          }
        }

        offset = dataEnd + 4 // skip CRC
        if (type === 'IEND') break
      }

      if (!ihdr.width) {
        setResult(null)
        toast.error('No IHDR chunk found.')
        return
      }

      setResult({
        signatureOk,
        ...ihdr,
        colorTypeName: ihdr.colorType !== undefined ? COLOR_TYPES[ihdr.colorType] : undefined,
        chunks,
      })
      toast.success('PNG parsed successfully.')
    },
    []
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PNG never leaves your device." />
      <DropZone
        accept="image/png,.png"
        onFile={parsePng}
        label="Drop a PNG here or click to browse"
      />

      {result && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileImage className="h-4 w-4" />
              PNG Structure
              <Badge variant={result.signatureOk ? 'default' : 'destructive'} className="ml-auto">
                {result.signatureOk ? 'Valid signature' : 'Bad signature'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {result.width && result.height && (
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div className="rounded-md border bg-background p-2">
                  <div className="text-xs text-muted-foreground">Dimensions</div>
                  <div className="font-medium">{result.width} × {result.height}</div>
                </div>
                <div className="rounded-md border bg-background p-2">
                  <div className="text-xs text-muted-foreground">Bit depth</div>
                  <div className="font-medium">{result.bitDepth}</div>
                </div>
                <div className="rounded-md border bg-background p-2">
                  <div className="text-xs text-muted-foreground">Color type</div>
                  <div className="font-medium">{result.colorType} — {result.colorTypeName}</div>
                </div>
                <div className="rounded-md border bg-background p-2">
                  <div className="text-xs text-muted-foreground">Interlace</div>
                  <div className="font-medium">{result.interlace === 1 ? 'Adam7' : 'None'}</div>
                </div>
              </div>
            )}

            <Separator />

            <ScrollArea className="h-64 rounded-md border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background">
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="p-2 font-medium">Type</th>
                    <th className="p-2 font-medium">Offset</th>
                    <th className="p-2 font-medium">Data</th>
                    <th className="p-2 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {result.chunks.map((c, i) => (
                    <tr key={`${c.type}-${i}`} className="border-t">
                      <td className="p-2 font-mono">{c.type}</td>
                      <td className="p-2 font-mono text-muted-foreground">{c.offset}</td>
                      <td className="p-2 font-mono text-muted-foreground">{formatBytes(c.dataSize)}</td>
                      <td className="p-2 font-mono text-muted-foreground">{formatBytes(c.length + 12)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>

            <Button
              variant="outline"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                setResult(null)
                toast.info('Cleared result. Drop a new PNG to parse.')
              }}
            >
              Clear
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
