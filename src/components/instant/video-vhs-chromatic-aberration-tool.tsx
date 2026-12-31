'use client'

// VHS Chromatic Aberration — adds analog VHS distortion (RGB split, scanlines,
// jitter, noise, vintage LUT) to a video and exports as WebM. All processing
// happens on-device with Canvas and MediaRecorder.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  split: 8,
  scanline: 0.35,
  jitter: 0.2,
  bleed: 0.4,
  preset: 'vintage' as 'vintage' | 'none',
}

const LUT_VINTAGE = [1.1, 0.95, 0.8]

export function VideoVhsChromaticAberrationTool() {
  const [settings, set] = useToolSettings('video-vhs-chromatic-aberration', DEFAULTS)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const [hasVideo, setHasVideo] = useState(false)
  const fileRef = useRef<File | null>(null)
  const rafRef = useRef<number>(0)
  const timeRef = useRef(0)

  const processFrame = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    if (video.readyState < 2) { rafRef.current = requestAnimationFrame(processFrame); return }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = video.videoWidth
    const h = video.videoHeight
    if (w === 0 || h === 0) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }

    const split = settings.split
    const jitterAmp = settings.jitter * 6
    const jx = Math.sin(timeRef.current * 0.02) * jitterAmp
    const jy = Math.cos(timeRef.current * 0.017) * jitterAmp * 0.5

    ctx.drawImage(video, jx, jy, w, h)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data

    const scanGap = 4
    const scanOpacity = settings.scanline
    const bleedAmt = settings.bleed
    const useLut = settings.preset === 'vintage'

    for (let y = 0; y < h; y++) {
      const rowStart = y * w * 4
      for (let x = 0; x < w; x++) {
        const i = rowStart + x * 4
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]

        let nr = r, ng = g, nb = b
        if (useLut) {
          nr = Math.min(255, r * LUT_VINTAGE[0])
          ng = Math.min(255, g * LUT_VINTAGE[1])
          nb = Math.min(255, b * LUT_VINTAGE[2])
        }

        const shift = Math.max(0, Math.min(w - 1, x + split))
        const si = rowStart + shift * 4
        nr = (nr * (1 - bleedAmt) + data[si] * bleedAmt)
        nb = (nb * (1 - bleedAmt) + data[si + 2] * bleedAmt)

        if (y % scanGap === 0) {
          nr = nr * (1 - scanOpacity) + 10 * scanOpacity
          ng = ng * (1 - scanOpacity) + 10 * scanOpacity
          nb = nb * (1 - scanOpacity) + 10 * scanOpacity
        }

        const noise = (Math.random() - 0.5) * 18
        data[i] = Math.max(0, Math.min(255, nr + noise))
        data[i + 1] = Math.max(0, Math.min(255, ng + noise))
        data[i + 2] = Math.max(0, Math.min(255, nb + noise))
      }
    }

    ctx.putImageData(imageData, 0, 0)
    timeRef.current += 1
    rafRef.current = requestAnimationFrame(processFrame)
  }, [settings])

  useEffect(() => {
    if (sourceUrl && hasVideo) {
      rafRef.current = requestAnimationFrame(processFrame)
    }
    return () => cancelAnimationFrame(rafRef.current)
  }, [sourceUrl, hasVideo, processFrame])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please pick a video file.')
      return
    }
    fileRef.current = file
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    const url = URL.createObjectURL(file)
    setSourceUrl(url)
    setHasVideo(true)
    toast.success('Video loaded — adjust the sliders.')
  }, [sourceUrl])

  const handleExport = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !('captureStream' in video) || !video.duration || !isFinite(video.duration)) {
      toast.error('Video is not ready to export.')
      return
    }
    setIsExporting(true)
    try {
      const stream = (video as HTMLVideoElement & { captureStream(frameRate?: number): MediaStream }).captureStream(30)
      const mime = 'video/webm'
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }
      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve()
      })
      recorder.start()
      video.currentTime = 0
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve()
      })
      video.play()
      const duration = video.duration * 1000
      await new Promise<void>((resolve) => setTimeout(resolve, duration + 200))
      recorder.stop()
      await done
      const blob = new Blob(chunks, { type: mime })
      const base = fileRef.current?.name || 'vhs-video'
      const safe = base.replace(/[^a-z0-9._-]/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'vhs-video'
      downloadBlob(blob, safe.replace(/\.[^.]+$/, '') + '.webm')
      toast.success('VHS video downloaded.')
    } catch {
      toast.error('Export failed. Try a shorter video.')
    } finally {
      setIsExporting(false)
      video.pause()
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All video processing happens in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="video-input">Video file</Label>
        <input
          id="video-input"
          type="file"
          accept="video/*"
          className="min-h-11 w-full rounded-md border border-border bg-background p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFiles([f])
          }}
        />
      </div>

      {hasVideo && (
        <div className="space-y-4">
          <div className="relative">
            <video ref={videoRef} src={sourceUrl} className="hidden" playsInline muted crossOrigin="anonymous" />
            <canvas ref={canvasRef} className="w-full rounded-md border border-border" aria-label="VHS preview" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="split-slider">Channel split: {settings.split}px</Label>
              <Slider id="split-slider" min={0} max={20} step={1} value={[settings.split]} onValueChange={(v) => set({ split: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scanline-slider">Scanline opacity: {Math.round(settings.scanline * 100)}%</Label>
              <Slider id="scanline-slider" min={0} max={1} step={0.01} value={[settings.scanline]} onValueChange={(v) => set({ scanline: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="jitter-slider">Jitter intensity: {Math.round(settings.jitter * 100)}%</Label>
              <Slider id="jitter-slider" min={0} max={1} step={0.01} value={[settings.jitter]} onValueChange={(v) => set({ jitter: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bleed-slider">Color bleed: {Math.round(settings.bleed * 100)}%</Label>
              <Slider id="bleed-slider" min={0} max={1} step={0.01} value={[settings.bleed]} onValueChange={(v) => set({ bleed: v[0] })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="preset-select">Color preset</Label>
            <Select value={settings.preset} onValueChange={(v) => set({ preset: v as 'vintage' | 'none' })}>
              <SelectTrigger id="preset-select" className="w-full min-h-11">
                <SelectValue placeholder="Choose preset" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vintage">Vintage LUT</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleExport} disabled={isExporting} className="min-h-11 w-full sm:w-auto">
            {isExporting ? 'Exporting…' : 'Download WebM'}
          </Button>
        </div>
      )}
    </div>
  )
}