'use client'

// Video Metadata View — reads codec, resolution, duration from MP4/MOV containers
// using the browser's built-in MP4 box parsing. No server, no upload.

import { useCallback, useState } from 'react'
import { Copy, Download, Video } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface VideoInfo {
  videoCodec: string
  audioCodec: string
  width: number
  height: number
  durationSec: number
  frameRate: number
}

function parseMp4Metadata(buf: ArrayBuffer): VideoInfo {
  const view = new DataView(buf)
  const textDecoder = new TextDecoder('utf-8')
  let offset = 0
  let videoCodec = 'Unknown'
  let audioCodec = 'None'
  let width = 0
  let height = 0
  let durationSec = 0
  let timescale = 1000
  let durationTicks = 0
  let videoTimescale = 0
  let sampleCount = 0
  let sampleDurationSum = 0
  let foundVideo = false

  function readBox(start: number): { type: string; size: number; headerSize: number; end: number } {
    if (start + 8 > buf.byteLength) return { type: '', size: 0, headerSize: 0, end: buf.byteLength }
    let size = view.getUint32(start, false)
    let headerSize = 8
    let type = textDecoder.decode(new Uint8Array(buf, start + 4, 4))
    if (size === 1) {
      size = Number(view.getBigUint64(start + 8, false))
      headerSize = 16
    }
    if (size === 0) size = buf.byteLength - start
    return { type, size, headerSize, end: start + size }
  }

  function walk(start: number, end: number) {
    let pos = start
    while (pos + 8 <= end) {
      const box = readBox(pos)
      if (box.size < 8 || box.end > end) break
      const type = box.type
      const dataStart = pos + box.headerSize
      if (type === 'moov' || type === 'trak' || type === 'mdia' || type === 'minf' || type === 'stbl') {
        walk(dataStart, box.end)
      } else if (type === 'mvhd') {
        const version = view.getUint8(dataStart)
        if (version === 1) {
          durationTicks = Number(view.getBigUint64(dataStart + 20, false))
          timescale = view.getUint32(dataStart + 28, false)
        } else {
          durationTicks = view.getUint32(dataStart + 16, false)
          timescale = view.getUint32(dataStart + 20, false)
        }
        if (timescale > 0) durationSec = durationTicks / timescale
      } else if (type === 'tkhd') {
        const version = view.getUint8(dataStart)
        const wOff = version === 1 ? dataStart + 84 : dataStart + 76
        const hOff = version === 1 ? dataStart + 88 : dataStart + 80
        width = Math.round(view.getUint32(wOff, false) / 65536)
        height = Math.round(view.getUint32(hOff, false) / 65536)
      } else if (type === 'stsd') {
        const entryCount = view.getUint32(dataStart + 4, false)
        if (entryCount > 0) {
          const entryStart = dataStart + 8
          const entrySize = view.getUint32(entryStart, false)
          const format = textDecoder.decode(new Uint8Array(buf, entryStart + 4, 4))
          if (format === 'avc1' || format === 'hvc1' || format === 'hev1' || format === 'mp4v' || format === 'vp09' || format === 'av01' || format === 'jpeg' || format === 'png ') {
            videoCodec = format.replace(/\s/g, '')
            foundVideo = true
          } else if (format === 'mp4a' || format === 'ac-3' || format === 'ec-3' || format === 'Opus' || format === 'fLaC') {
            audioCodec = format.replace(/\s/g, '')
          }
          if (entrySize > 8 && entryStart + entrySize <= buf.byteLength) {
            // parse nested boxes inside stsd
            let inner = entryStart + 8
            const innerEnd = entryStart + entrySize
            while (inner + 8 <= innerEnd) {
              const innerBox = readBox(inner)
              if (innerBox.size < 8) break
              if (innerBox.type === 'avcC') videoCodec = 'H.264 (AVC)'
              if (innerBox.type === 'hvcC') videoCodec = 'H.265 (HEVC)'
              if (innerBox.type === 'esds') {
                // find object type indicator: 0x04 then 0x11 for AAC
                for (let i = inner + 8; i < innerBox.end - 2; i++) {
                  if (view.getUint8(i) === 0x04 && view.getUint8(i + 1) === 0x11) {
                    audioCodec = 'AAC'
                    break
                  }
                }
              }
              inner += innerBox.size
            }
          }
        }
      } else if (type === 'stts') {
        const entryCount = view.getUint32(dataStart + 4, false)
        for (let i = 0; i < entryCount; i++) {
          const e = dataStart + 8 + i * 8
          const count = view.getUint32(e, false)
          const delta = view.getUint32(e + 4, false)
          sampleCount += count
          sampleDurationSum += count * delta
        }
      } else if (type === 'mdhd') {
        const version = view.getUint8(dataStart)
        if (version === 1) videoTimescale = view.getUint32(dataStart + 20, false)
        else videoTimescale = view.getUint32(dataStart + 12, false)
      }
      pos += box.size
    }
  }

  walk(0, buf.byteLength)

  let frameRate = 0
  if (videoTimescale > 0 && sampleDurationSum > 0) {
    frameRate = videoTimescale / (sampleDurationSum / sampleCount)
  }

  return { videoCodec, audioCodec, width, height, durationSec, frameRate }
}

function formatDuration(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return 'Unknown'
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${m}m ${s.toString().padStart(2, '0')}s`
}

export function VideoMetadataViewTool() {
  const [info, setInfo] = useState<VideoInfo | null>(null)
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-video-metadata-view-settings-v1', { showFrameRate: true })

  const handleFile = useCallback(async (file: File) => {
    if (!file) return
    const ext = file.name.toLowerCase().split('.').pop()
    if (ext !== 'mp4' && ext !== 'mov') {
      toast.error('Please choose an MP4 or MOV file.')
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const parsed = parseMp4Metadata(buf)
      if (!parsed.width && !parsed.height && !parsed.durationSec) {
        toast.error('Could not read metadata from this file.')
        return
      }
      setInfo(parsed)
      setFileName(file.name)
      toast.success('Metadata read successfully.')
    } catch {
      toast.error('Failed to parse this video file.')
    }
  }, [])

  const resultText = useCallback(() => {
    if (!info) return ''
    const lines = [
      `File: ${fileName}`,
      `Video codec: ${info.videoCodec}`,
      `Audio codec: ${info.audioCodec}`,
      `Resolution: ${info.width} × ${info.height}`,
      `Duration: ${formatDuration(info.durationSec)}`,
    ]
    if (settings.showFrameRate && info.frameRate > 0) {
      lines.push(`Frame rate: ${info.frameRate.toFixed(2)} fps`)
    }
    return lines.join('\n')
  }, [info, fileName, settings.showFrameRate])

  const handleDownload = useCallback(() => {
    const text = resultText()
    if (!text) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.(mp4|mov)$/i, '') + '-info.txt'))
  }, [resultText, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your video never leaves your device." />
      <DropZone accept="video/mp4,video/quicktime,.mp4,.mov" onFile={handleFile} label="Drop an MP4 or MOV video here" />
      {info && (
        <div className="space-y-3">
          <div className="rounded-lg border bg-background p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Video className="h-4 w-4 text-muted-foreground" />
              <span>{fileName}</span>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Video codec</dt>
                <dd className="text-right font-mono">{info.videoCodec}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Audio codec</dt>
                <dd className="text-right font-mono">{info.audioCodec}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Resolution</dt>
                <dd className="text-right font-mono">{info.width} × {info.height}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="text-right font-mono">{formatDuration(info.durationSec)}</dd>
              </div>
              {settings.showFrameRate && info.frameRate > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Frame rate</dt>
                  <dd className="text-right font-mono">{info.frameRate.toFixed(2)} fps</dd>
                </div>
              )}
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(resultText())}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
