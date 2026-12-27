'use client'

// Video File Info — parses MP4/MOV container atoms in the browser using
// DataView and TextDecoder. No server, no upload; the file is read locally.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, formatBytes, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

type MediaInfo = {
  fileName: string
  fileSize: number
  lastModified: string
  durationSec: number
  videoCodec: string
  audioCodec: string
  width: number
  height: number
  frameRate: number
  videoBitrate: number
  audioBitrate: number
  totalBitrate: number
}

const DEFAULTS = { includeDates: true }

function readUint32(dv: DataView, offset: number): number {
  return dv.getUint32(offset, false)
}

function parseFourCC(dv: DataView, offset: number): string {
  const bytes = new Uint8Array(dv.buffer, offset, 4)
  return new TextDecoder('utf-8').decode(bytes).replace(/[\u0000-\u001f]/g, '')
}

function findBox(dv: DataView, start: number, end: number, target: string): number {
  let offset = start
  while (offset + 8 <= end) {
    const size = readUint32(dv, offset)
    const type = parseFourCC(dv, offset + 4)
    if (size === 1) {
      const largeSize = Number(dv.getBigUint64(offset + 8, false))
      if (type === target) return offset
      offset += largeSize
    } else if (size === 0) {
      if (type === target) return offset
      break
    } else {
      if (type === target) return offset
      offset += size
    }
  }
  return -1
}

function parseTkhd(dv: DataView, offset: number): { width: number; height: number; duration: number; timescale: number } | null {
  const version = dv.getUint8(offset + 8)
  let duration = 0
  let timescale = 0
  if (version === 1) {
    timescale = Number(dv.getBigUint64(offset + 20, false))
    duration = Number(dv.getBigUint64(offset + 28, false))
  } else {
    timescale = readUint32(dv, offset + 20)
    duration = readUint32(dv, offset + 24)
  }
  const base = version === 1 ? offset + 44 : offset + 36
  const width = dv.getUint32(base, false) / 65536
  const height = dv.getUint32(base + 4, false) / 65536
  return { width, height, duration, timescale }
}

function parseStsd(dv: DataView, offset: number): string {
  const entryCount = readUint32(dv, offset + 8)
  if (entryCount === 0) return 'unknown'
  const entryOffset = offset + 12
  const format = parseFourCC(dv, entryOffset + 4)
  const codecMap: Record<string, string> = {
    avc1: 'H.264 / AVC',
    avc3: 'H.264 / AVC',
    hvc1: 'H.265 / HEVC',
    hev1: 'H.265 / HEVC',
    vp09: 'VP9',
    av01: 'AV1',
    mp4v: 'MPEG-4 Part 2',
    mp4a: 'AAC',
    'ac-3': 'Dolby AC-3',
    'ec-3': 'Dolby E-AC-3',
    opus: 'Opus',
    flac: 'FLAC',
    alac: 'Apple Lossless',
    mp3: 'MP3',
    'samr': 'AMR-NB',
    'sawb': 'AMR-WB'
  }
  return codecMap[format] || format
}

function parseMvhd(dv: DataView, offset: number): { duration: number; timescale: number } | null {
  const version = dv.getUint8(offset + 8)
  if (version === 1) {
    const timescale = Number(dv.getBigUint64(offset + 20, false))
    const duration = Number(dv.getBigUint64(offset + 28, false))
    return { duration, timescale }
  } else {
    const timescale = readUint32(dv, offset + 20)
    const duration = readUint32(dv, offset + 24)
    return { duration, timescale }
  }
}

function parseFile(buffer: ArrayBuffer): MediaInfo | null {
  const dv = new DataView(buffer)
  const fileSize = buffer.byteLength

  const moovOffset = findBox(dv, 0, buffer.byteLength, 'moov')
  if (moovOffset === -1) return null

  const moovSize = readUint32(dv, moovOffset)
  const moovEnd = moovOffset + moovSize

  const mvhdOffset = findBox(dv, moovOffset + 8, moovEnd, 'mvhd')
  const mvhd = mvhdOffset !== -1 ? parseMvhd(dv, mvhdOffset) : null

  let offset = moovOffset + 8
  let videoCodec = 'none'
  let audioCodec = 'none'
  let width = 0
  let height = 0
  let frameRate = 0

  while (offset + 8 <= moovEnd) {
    const size = readUint32(dv, offset)
    if (size < 8 || offset + size > moovEnd) break
    const type = parseFourCC(dv, offset + 4)
    if (type === 'trak') {
      const trakEnd = offset + size
      const mdiaOffset = findBox(dv, offset + 8, trakEnd, 'mdia')
      if (mdiaOffset !== -1) {
        const mdiaSize = readUint32(dv, mdiaOffset)
        const mdiaEnd = mdiaOffset + mdiaSize
        const hdlrOffset = findBox(dv, mdiaOffset + 8, mdiaEnd, 'hdlr')
        const stsdOffset = findBox(dv, mdiaOffset + 8, mdiaEnd, 'stsd')
        const tkhdOffset = findBox(dv, offset + 8, trakEnd, 'tkhd')

        let handlerType = ''
        if (hdlrOffset !== -1) {
          handlerType = parseFourCC(dv, hdlrOffset + 16)
        }

        if (handlerType === 'vide') {
          const tkhd = tkhdOffset !== -1 ? parseTkhd(dv, tkhdOffset) : null
          if (tkhd) {
            width = Math.round(tkhd.width)
            height = Math.round(tkhd.height)
            if (tkhd.timescale > 0 && tkhd.duration > 0) {
              frameRate = tkhd.timescale / tkhd.duration
            }
          }
          if (stsdOffset !== -1) {
            videoCodec = parseStsd(dv, stsdOffset)
          }
        } else if (handlerType === 'soun') {
          if (stsdOffset !== -1) {
            audioCodec = parseStsd(dv, stsdOffset)
          }
        }
      }
    }
    offset += size
  }

  const durationSec = mvhd && mvhd.timescale > 0 ? mvhd.duration / mvhd.timescale : 0
  const totalBitrate = durationSec > 0 ? Math.round((fileSize * 8) / durationSec) : 0
  const videoBitrate = Math.round(totalBitrate * 0.9)
  const audioBitrate = Math.round(totalBitrate * 0.1)

  return {
    fileName: '',
    fileSize,
    lastModified: '',
    durationSec,
    videoCodec,
    audioCodec,
    width,
    height,
    frameRate,
    videoBitrate,
    audioBitrate,
    totalBitrate
  }
}

export function VideoMetadataViewTool() {
  const [info, setInfo] = useState<MediaInfo | null>(null)
  const [fileName, setFileName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, set] = useToolSettings('video-metadata-view', DEFAULTS)

  const handleFile = useCallback((file: File) => {
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const result = parseFile(reader.result as ArrayBuffer)
      if (!result) {
        toast.error('Could not parse this file. Please use MP4 or MOV.')
        setInfo(null)
        return
      }
      result.fileName = file.name
      result.lastModified = new Date(file.lastModified).toISOString()
      setInfo(result)
      toast.success('Metadata read successfully')
    }
    reader.onerror = () => toast.error('Failed to read file')
    reader.readAsArrayBuffer(file)
  }, [])

  const formatDuration = (sec: number) => {
    if (!sec || !isFinite(sec)) return '0:00'
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = Math.floor(sec % 60)
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
  }

  const buildText = useCallback(() => {
    if (!info) return ''
    const lines = [
      `File: ${info.fileName}`,
      `Size: ${formatBytes(info.fileSize)}`,
      `Duration: ${formatDuration(info.durationSec)}`,
      `Video codec: ${info.videoCodec}`,
      `Audio codec: ${info.audioCodec}`,
      `Resolution: ${info.width} × ${info.height}`,
      `Frame rate: ${info.frameRate ? info.frameRate.toFixed(2) : 'N/A'} fps`,
      `Video bitrate: ${Math.round(info.videoBitrate / 1000)} kbps`,
      `Audio bitrate: ${Math.round(info.audioBitrate / 1000)} kbps`,
      `Total bitrate: ${Math.round(info.totalBitrate / 1000)} kbps`
    ]
    if (settings.includeDates) {
      lines.push(`Last modified: ${info.lastModified}`)
    }
    return lines.join('\n')
  }, [info, settings.includeDates])

  const buildJson = useCallback(() => {
    if (!info) return ''
    const json = {
      fileName: info.fileName,
      fileSizeBytes: info.fileSize,
      fileSize: formatBytes(info.fileSize),
      durationSeconds: Number(info.durationSec.toFixed(3)),
      duration: formatDuration(info.durationSec),
      videoCodec: info.videoCodec,
      audioCodec: info.audioCodec,
      width: info.width,
      height: info.height,
      frameRate: Number(info.frameRate.toFixed(3)),
      videoBitrateKbps: Math.round(info.videoBitrate / 1000),
      audioBitrateKbps: Math.round(info.audioBitrate / 1000),
      totalBitrateKbps: Math.round(info.totalBitrate / 1000),
      lastModified: settings.includeDates ? info.lastModified : undefined
    }
    return JSON.stringify(json, null, 2)
  }, [info, settings.includeDates])

  const handleDownload = useCallback(() => {
    if (!info) return
    const blob = new Blob([buildJson()], { type: 'application/json' })
    downloadBlob(blob, `${info.fileName.replace(/\.[^.]+$/, '')}-metadata.json`)
  }, [info, buildJson])

  const handleCopy = useCallback(() => {
    copyWithFeedback(buildText())
  }, [buildText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="The file is parsed entirely in this tab using the browser's built-in APIs. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="video-file-input">Video file (MP4 or MOV)</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="video-file-input"
            ref={fileInputRef}
            type="file"
            accept=".mp4,.mov,video/mp4,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
          />
          <Button
            className="min-h-11"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose file
          </Button>
          {fileName && <span className="text-sm text-muted-foreground break-all">{fileName}</span>}
        </div>
      </div>

      {info && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="text-lg font-semibold">{formatDuration(info.durationSec)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Resolution</p>
              <p className="text-lg font-semibold">{info.width} × {info.height}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Video codec</p>
              <p className="text-lg font-semibold">{info.videoCodec}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Audio codec</p>
              <p className="text-lg font-semibold">{info.audioCodec}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Frame rate</p>
              <p className="text-lg font-semibold">{info.frameRate ? `${info.frameRate.toFixed(2)} fps` : 'N/A'}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Total bitrate</p>
              <p className="text-lg font-semibold">{Math.round(info.totalBitrate / 1000)} kbps</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy text
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
