'use client'

// Motion Trail Scrubber — Loads a video, estimates optical flow via block matching on a canvas,
// visualizes motion vectors as trails over a scrubber timeline, and exports GIF/JSON.
// All processing is on-device using the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, DropZone, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { trailLength: 8, vectorScale: 1.5, previewWindow: 4 }

const blockSize = 8
const searchRadius = 4

type MotionData = {
  magnitudes: number[]
  vectors: { x: number; y: number }[][]
  width: number
  height: number
  fps: number
}

function computeMotion(video: HTMLVideoElement, frames: number): MotionData {
  const canvas = document.createElement('canvas')
  const width = 160
  const height = Math.max(1, Math.round((video.videoHeight / video.videoWidth) * width))
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const cols = Math.floor(width / blockSize)
  const rows = Math.floor(height / blockSize)
  const vectors: { x: number; y: number }[][] = []
  const magnitudes: number[] = []
  let prev: ImageData | null = null
  for (let f = 0; f < frames; f++) {
    video.currentTime = Math.min(f / 30, Math.max(0, video.duration - 0.05))
    ctx.drawImage(video, 0, 0, width, height)
    const curr = ctx.getImageData(0, 0, width, height)
    const frameVectors: { x: number; y: number }[] = []
    let magSum = 0
    if (prev) {
      for (let by = 0; by < rows; by++) {
        for (let bx = 0; bx < cols; bx++) {
          let bestX = 0
          let bestY = 0
          let bestScore = Infinity
          for (let dy = -searchRadius; dy <= searchRadius; dy++) {
            for (let dx = -searchRadius; dx <= searchRadius; dx++) {
              let score = 0
              for (let j = 0; j < blockSize; j++) {
                for (let i = 0; i < blockSize; i++) {
                  const px = bx * blockSize + i
                  const py = by * blockSize + j
                  const nx = px + dx
                  const ny = py + dy
                  if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
                    score += 1e9
                    continue
                  }
                  const idx = (py * width + px) * 4
                  const nIdx = (ny * width + nx) * 4
                  const dr = curr.data[idx] - prev.data[nIdx]
                  const dg = curr.data[idx + 1] - prev.data[nIdx + 1]
                  const db = curr.data[idx + 2] - prev.data[nIdx + 2]
                  score += dr * dr + dg * dg + db * db
                }
              }
              if (score < bestScore) {
                bestScore = score
                bestX = dx
                bestY = dy
              }
            }
          }
          const mag = Math.sqrt(bestX * bestX + bestY * bestY)
          magSum += mag
          frameVectors.push({ x: bestX, y: bestY })
        }
      }
    } else {
      for (let i = 0; i < rows * cols; i++) frameVectors.push({ x: 0, y: 0 })
    }
    magnitudes.push(frameVectors.length ? magSum / frameVectors.length : 0)
    vectors.push(frameVectors)
    prev = curr
  }
  return { magnitudes, vectors, width, height, fps: 30 }
}

function drawTrails(
  canvas: HTMLCanvasElement,
  data: MotionData,
  frameIndex: number,
  trailLength: number,
  vectorScale: number,
  previewWindow: number
) {
  const ctx = canvas.getContext('2d')!
  const { width, height, vectors } = data
  canvas.width = width
  canvas.height = height
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  const cols = Math.floor(width / blockSize)
  const start = Math.max(0, frameIndex - trailLength + 1)
  const end = Math.min(frameIndex + previewWindow, data.magnitudes.length - 1)
  for (let f = start; f <= end; f++) {
    const v = vectors[f]
    if (!v) continue
    const alpha = 0.15 + 0.85 * ((f - start + 1) / (end - start + 1))
    ctx.strokeStyle = `rgba(120, 200, 255, ${alpha})`
    ctx.lineWidth = 1
    for (let i = 0; i < v.length; i++) {
      const bx = (i % cols) * blockSize + blockSize / 2
      const by = Math.floor(i / cols) * blockSize + blockSize / 2
      const vec = v[i]
      const mag = Math.sqrt(vec.x * vec.x + vec.y * vec.y)
      if (mag < 0.1) continue
      const scale = vectorScale * (0.5 + 0.5 * (mag / searchRadius))
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + vec.x * scale, by + vec.y * scale)
      ctx.stroke()
    }
  }
}

function gifFromFrames(data: MotionData, trailLength: number, vectorScale: number, previewWindow: number): Blob {
  const canvas = document.createElement('canvas')
  const gif = new GIFEncoder(data.width, data.height)
  gif.setRepeat(0)
  gif.setDelay(1000 / data.fps)
  for (let f = 0; f < data.magnitudes.length; f++) {
    drawTrails(canvas, data, f, trailLength, vectorScale, previewWindow)
    gif.addFrame(canvas)
  }
  gif.finish()
  return gif.stream().getBlob()
}

// Minimal GIF encoder (plain browser API)
class GIFEncoder {
  private width: number
  private height: number
  private frames: Uint8ClampedArray[] = []
  private delay = 100
  private repeat = 0

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
  }

  setDelay(ms: number) {
    this.delay = ms
  }

  setRepeat(count: number) {
    this.repeat = count
  }

  addFrame(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')!
    const img = ctx.getImageData(0, 0, this.width, this.height)
    this.frames.push(new Uint8ClampedArray(img.data))
  }

  finish() {
    // no-op; stream() builds the blob
  }

  stream() {
    return { getBlob: () => this.buildBlob() }
  }

  private buildBlob(): Blob {
    const width = this.width
    const height = this.height
    const palette = this.buildPalette()
    const bytes: number[] = []
    const push = (n: number) => bytes.push(n & 0xff)
    const push16 = (n: number) => {
      push(n)
      push(n >> 8)
    }
    // Header
    bytes.push(...'GIF89a'.split('').map((c) => c.charCodeAt(0)))
    push16(width)
    push16(height)
    push(0x80 | (palette.length - 1)) // GCT flag, 2^N colors
    push(0)
    push(0)
    for (let i = 0; i < palette.length; i++) {
      bytes.push(palette[i][0], palette[i][1], palette[i][2])
    }
    // Netscape loop extension
    bytes.push(0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30)
    push(3)
    push(1)
    push16(this.repeat)
    push(0)
    // Frames
    for (const frame of this.frames) {
      bytes.push(0x21, 0xf9, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00)
      push16(this.delay)
      push(0x00)
      bytes.push(0x2c)
      push16(0)
      push16(0)
      push16(width)
      push16(height)
      push(0x00)
      const indexed = new Uint8Array(width * height)
      for (let i = 0; i < width * height; i++) {
        const r = frame[i * 4]
        const g = frame[i * 4 + 1]
        const b = frame[i * 4 + 2]
        let best = 0
        let bestDist = Infinity
        for (let p = 0; p < palette.length; p++) {
          const dr = r - palette[p][0]
          const dg = g - palette[p][1]
          const db = b - palette[p][2]
          const dist = dr * dr + dg * dg + db * db
          if (dist < bestDist) {
            bestDist = dist
            best = p
          }
        }
        indexed[i] = best
      }
      const minCodeSize = 8
      bytes.push(minCodeSize)
      const lzw = this.lzwEncode(indexed, minCodeSize)
      for (let i = 0; i < lzw.length; i += 255) {
        const chunk = lzw.subarray(i, i + 255)
        bytes.push(chunk.length)
        bytes.push(...chunk)
      }
      bytes.push(0)
    }
    bytes.push(0x3b)
    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' })
  }

  private buildPalette(): number[][] {
    const palette: number[][] = []
    const used = new Set<number>()
    for (const frame of this.frames) {
      for (let i = 0; i < frame.length; i += 4) {
        const r = frame[i]
        const g = frame[i + 1]
        const b = frame[i + 2]
        const key = (r << 16) | (g << 8) | b
        used.add(key)
      }
    }
    const keys = Array.from(used).sort((a, b) => a - b)
    const maxColors = 256
    const step = Math.max(1, Math.floor(keys.length / maxColors))
    for (let i = 0; i < keys.length && palette.length < maxColors; i += step) {
      const k = keys[i]
      palette.push([(k >> 16) & 0xff, (k >> 8) & 0xff, k & 0xff])
    }
    while (palette.length < 2) palette.push([0, 0, 0])
    return palette
  }

  private lzwEncode(data: Uint8Array, minCodeSize: number): Uint8Array {
    const clearCode = 1 << minCodeSize
    const endCode = clearCode + 1
    let codeSize = minCodeSize + 1
    const dict = new Map<string, number>()
    let nextCode = endCode + 1
    const output: number[] = []
    let bitBuffer = 0
    let bitCount = 0
    const writeCode = (code: number) => {
      bitBuffer |= code << bitCount
      bitCount += codeSize
      while (bitCount >= 8) {
        output.push(bitBuffer & 0xff)
        bitBuffer >>= 8
        bitCount -= 8
      }
    }
    writeCode(clearCode)
    let current = ''
    for (let i = 0; i < data.length; i++) {
      const symbol = String.fromCharCode(data[i])
      const combined = current + symbol
      if (dict.has(combined)) {
        current = combined
      } else {
        writeCode(current.length ? dict.get(current)! : data[i])
        if (nextCode < 4096) {
          dict.set(combined, nextCode++)
          if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++
        }
        current = symbol
      }
    }
    if (current) writeCode(current.length ? dict.get(current)! : data[data.length - 1])
    writeCode(endCode)
    if (bitCount > 0) output.push(bitBuffer & 0xff)
    return new Uint8Array(output)
  }
}

export function VideoMotionTrailScrubberTool() {
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [frameIndex, setFrameIndex] = useState(0)
  const [motionData, setMotionData] = useState<MotionData | null>(null)
  const [loading, setLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, set] = useToolSettings('video-motion-trail-scrubber', DEFAULTS)

  const { pick, input } = useFilePick('video/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    setVideoFile(file)
    setVideoUrl(URL.createObjectURL(file))
    setMotionData(null)
    setFrameIndex(0)
  })

  const analyze = useCallback(async () => {
    if (!videoFile) {
      toast.error('Load a video first.')
      return
    }
    if (!videoRef.current) return
    setLoading(true)
    try {
      const video = videoRef.current
      await video.play()
      const frames = Math.min(60, Math.max(1, Math.floor(video.duration * 30)))
      const data = computeMotion(video, frames)
      setMotionData(data)
      setFrameIndex(0)
      toast.success('Motion analysis complete.')
    } catch {
      toast.error('Could not analyze this video.')
    } finally {
      setLoading(false)
    }
  }, [videoFile])

  useEffect(() => {
    if (!motionData || !canvasRef.current) return
    drawTrails(canvasRef.current, motionData, frameIndex, settings.trailLength, settings.vectorScale, settings.previewWindow)
  }, [motionData, frameIndex, settings.trailLength, settings.vectorScale, settings.previewWindow])

  const exportGif = useCallback(() => {
    if (!motionData) {
      toast.error('Analyze a video first.')
      return
    }
    const blob = gifFromFrames(motionData, settings.trailLength, settings.vectorScale, settings.previewWindow)
    const base = videoFile ? safeFilename(videoFile.name.replace(/\.\w+$/, ''), 'motion-trails') : 'motion-trails'
    downloadBlob(blob, `${base}-trails.gif`)
  }, [motionData, settings.trailLength, settings.vectorScale, settings.previewWindow, videoFile])

  const exportJson = useCallback(() => {
    if (!motionData) {
      toast.error('Analyze a video first.')
      return
    }
    const json = JSON.stringify({ magnitudes: motionData.magnitudes, width: motionData.width, height: motionData.height, fps: motionData.fps }, null, 2)
    const base = videoFile ? safeFilename(videoFile.name.replace(/\.\w+$/, ''), 'motion-data') : 'motion-data'
    downloadBlob(new Blob([json], { type: 'application/json' }), `${base}.json`)
  }, [motionData, videoFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is analyzed in this tab with the Canvas API. Nothing is uploaded." />
      {input}
      {!videoUrl && <DropZone onFiles={(files) => { const f = files[0]; if (f) { setVideoFile(f); setVideoUrl(URL.createObjectURL(f)); setMotionData(null); setFrameIndex(0) } }} title="Drop a video" hint="MP4, WebM, or MOV — processed locally" accept="video/*" multiple={false} />}
      {videoUrl && (
        <div className="space-y-3">
          <video ref={videoRef} src={videoUrl} className="hidden" muted playsInline />
          <div className="flex flex-wrap gap-2">
            <Button onClick={analyze} disabled={loading} className="min-h-11">{loading ? 'Analyzing…' : 'Analyze motion'}</Button>
            <Button variant="outline" onClick={() => { setVideoUrl(''); setVideoFile(null); setMotionData(null); setFrameIndex(0) }} className="min-h-11">Remove</Button>
          </div>
          {motionData && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="trail-length">Trail length: {settings.trailLength}</Label>
                <Slider id="trail-length" min={2} max={20} step={1} value={[settings.trailLength]} onValueChange={(v) => set({ trailLength: v[0] })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vector-scale">Vector scale: {settings.vectorScale.toFixed(1)}</Label>
                <Slider id="vector-scale" min={0.5} max={4} step={0.1} value={[settings.vectorScale]} onValueChange={(v) => set({ vectorScale: v[0] })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-window">Preview window: {settings.previewWindow} frames</Label>
                <Select value={String(settings.previewWindow)} onValueChange={(v) => set({ previewWindow: Number(v) })}>
                  <SelectTrigger id="preview-window" className="min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 4, 6, 8].map((n) => <SelectItem key={n} value={String(n)}>{n} frames</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <canvas ref={canvasRef} className="w-full rounded-md border border-border bg-black" />
              <div className="space-y-2">
                <Label htmlFor="scrubber">Frame scrubber: {frameIndex + 1} / {motionData.magnitudes.length}</Label>
                <Slider id="scrubber" min={0} max={motionData.magnitudes.length - 1} step={1} value={[frameIndex]} onValueChange={(v) => setFrameIndex(v[0])} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={exportGif} className="min-h-11">Download GIF</Button>
                <Button variant="outline" onClick={exportJson} className="min-h-11">Download JSON</Button>
                <Button variant="ghost" onClick={() => copyWithFeedback(JSON.stringify({ magnitudes: motionData.magnitudes }))} className="min-h-11">Copy magnitudes</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
