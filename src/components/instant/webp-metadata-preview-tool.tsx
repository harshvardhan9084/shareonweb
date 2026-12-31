'use client'

// WebP Info Viewer — reads a WebP file's RIFF chunk structure and displays
// VP8/VP8L/VP8X details, dimensions, animation, alpha, ICC/EXIF presence, and
// a palette preview for lossless images. All parsing happens in this browser tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Chunk {
  fourCC: string
  size: number
}

interface WebPInfo {
  chunks: Chunk[]
  format: string
  width: number
  height: number
  hasAlpha: boolean
  animationFrames: number | null
  hasICC: boolean
  hasEXIF: boolean
  lossless: boolean
  palette: string[] | null
  fileSize: number
  rawSize: number
}

function parseWebP(buffer: ArrayBuffer): WebPInfo {
  const bytes = new Uint8Array(buffer)
  if (bytes.length < 12 ||
    String.fromCharCode(...bytes.slice(0, 4)) !== 'RIFF' ||
    String.fromCharCode(...bytes.slice(8, 12)) !== 'WEBP') {
    throw new Error('Not a valid WebP file')
  }

  const chunks: Chunk[] = []
  let offset = 12
  let format = ''
  let width = 0
  let height = 0
  let hasAlpha = false
  let animationFrames: number | null = null
  let hasICC = false
  let hasEXIF = false
  let lossless = false
  let palette: string[] | null = null

  while (offset + 8 <= bytes.length) {
    const fourCC = String.fromCharCode(...bytes.slice(offset, offset + 4))
    const size = bytes[offset + 4] | (bytes[offset + 5] << 8) | (bytes[offset + 6] << 16) | (bytes[offset + 7] << 24)
    chunks.push({ fourCC, size })

    if (fourCC === 'VP8X') {
      const flags = bytes[offset + 8]
      hasAlpha = (flags & 0x10) !== 0
      hasICC = (flags & 0x20) !== 0
      hasEXIF = (flags & 0x08) !== 0
      animationFrames = 0
      width = 1 + (bytes[offset + 12] | (bytes[offset + 13] << 8) | (bytes[offset + 14] << 16))
      height = 1 + (bytes[offset + 15] | (bytes[offset + 16] << 8) | (bytes[offset + 17] << 16))
    } else if (fourCC === 'VP8L') {
      lossless = true
      const b0 = bytes[offset + 8]
      const b1 = bytes[offset + 9]
      const b2 = bytes[offset + 10]
      const b3 = bytes[offset + 11]
      width = 1 + (((b1 & 0x3F) << 8) | b0)
      height = 1 + (((b3 & 0x3F) << 8) | b2)
      hasAlpha = (b1 & 0x80) !== 0
    } else if (fourCC === 'VP8 ') {
      const b0 = bytes[offset + 12]
      const b1 = bytes[offset + 13]
      const b2 = bytes[offset + 14]
      const b3 = bytes[offset + 15]
      width = b0 | (b1 << 8)
      height = b2 | (b3 << 8)
    } else if (fourCC === 'ANIM') {
      animationFrames = (bytes[offset + 16] | (bytes[offset + 17] << 8) | (bytes[offset + 18] << 16) | (bytes[offset + 19] << 24))
    }

    offset += 8 + size + (size % 2)
  }

  if (!format) format = lossless ? 'VP8L (Lossless)' : (animationFrames !== null ? 'VP8X (Animated)' : 'VP8 (Lossy)')

  const rawSize = width * height * 4
  return { chunks, format, width, height, hasAlpha, animationFrames, hasICC, hasEXIF, lossless, palette, fileSize: bytes.length, rawSize }
}

function tryDecodePalette(buffer: ArrayBuffer): string[] | null {
  try {
    const blob = new Blob([buffer], { type: 'image/webp' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.src = url
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 1
    const ctx = canvas.getContext('2d')
    if (!ctx) { URL.revokeObjectURL(url); return null }
    ctx.drawImage(img, 0, 0, 256, 1)
    const data = ctx.getImageData(0, 0, 256, 1).data
    const colors: string[] = []
    for (let i = 0; i < data.length; i += 4) {
      const hex = '#' + [data[i], data[i + 1], data[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')
      if (!colors.includes(hex)) colors.push(hex)
      if (colors.length >= 32) break
    }
    URL.revokeObjectURL(url)
    return colors
  } catch {
    return null
  }
}

export function WebpMetadataPreviewTool() {
  const [info, setInfo] = useState<WebPInfo | null>(null)
  const [json, setJson] = useState('')
  const [, set] = useToolSettings('webp-metadata-preview', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.webp') && file.type !== 'image/webp') {
      toast.error('Please choose a .webp file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const buffer = reader.result as ArrayBuffer
        const parsed = parseWebP(buffer)
        if (parsed.lossless) parsed.palette = tryDecodePalette(buffer)
        setInfo(parsed)
        const out = {
          format: parsed.format,
          dimensions: `${parsed.width}×${parsed.height}`,
          hasAlpha: parsed.hasAlpha,
          animationFrames: parsed.animationFrames,
          hasICC: parsed.hasICC,
          hasEXIF: parsed.hasEXIF,
          lossless: parsed.lossless,
          fileSizeBytes: parsed.fileSize,
          estimatedRawSizeBytes: parsed.rawSize,
          chunks: parsed.chunks
        }
        setJson(JSON.stringify(out, null, 2))
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Could not parse this file.')
      }
    }
    reader.onerror = () => toast.error('Failed to read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const { pick, input } = useFilePick('image/webp,.webp', false, false, handleFiles)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing happens in this tab using the FileReader API. The file never leaves your device." />
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">Choose WebP file</Button>
      {input}

      {info && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{info.format}</Badge>
                <Badge variant="secondary">{info.width}×{info.height}px</Badge>
                {info.hasAlpha && <Badge variant="secondary">Alpha</Badge>}
                {info.animationFrames !== null && <Badge variant="secondary">{info.animationFrames} frames</Badge>}
                {info.hasICC && <Badge variant="secondary">ICC</Badge>}
                {info.hasEXIF && <Badge variant="secondary">EXIF</Badge>}
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-muted-foreground">File size</p>
                  <p className="font-medium">{info.fileSize.toLocaleString()} bytes</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Raw size est.</p>
                  <p className="font-medium">{info.rawSize.toLocaleString()} bytes</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Chunks</p>
                  <p className="font-medium">{info.chunks.length}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Lossless</p>
                  <p className="font-medium">{info.lossless ? 'Yes' : 'No'}</p>
                </div>
              </div>
              {info.palette && info.palette.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="mb-2 text-sm text-muted-foreground">Palette preview (lossless)</p>
                    <div className="flex flex-wrap gap-1">
                      {info.palette.map((color, i) => (
                        <div key={i} className="h-8 w-8 rounded border" style={{ backgroundColor: color }} title={color} />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 pt-6">
              <p className="text-sm font-medium">Chunk structure</p>
              <div className="max-h-48 overflow-y-auto rounded-md border bg-muted p-3">
                {info.chunks.map((chunk, i) => (
                  <div key={i} className="flex justify-between py-0.5 font-mono text-xs">
                    <span>{chunk.fourCC}</span>
                    <span className="text-muted-foreground">{chunk.size.toLocaleString()} B</span>
                  </div>
 ))}
              </div>
              <Separator />
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border bg-background p-2 text-xs">metadata.json</code>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(json)}>Copy JSON</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
