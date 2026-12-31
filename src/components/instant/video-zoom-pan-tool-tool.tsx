'use client'

// Video Zoom Pan Tool — applies a zoom and pan keyframe animation to a video
// clip, rendering the result to a canvas and exporting as WebM. All processing
// happens in this browser tab using Canvas and MediaRecorder APIs.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  startZoom: 100,
  endZoom: 150,
  panX: 50,
  panY: 50,
  duration: 2,
}

export function VideoZoomPanToolTool() {
  const [settings, set] = useToolSettings('video-zoom-pan-tool', DEFAULTS)
  const [videoUrl, setVideoUrl] = useState('')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [exporting, setExporting] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const { pick, input } = useFilePick('video/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
    setVideoFile(file)
    toast.success('Video loaded')
  })

  const drawFrame = useCallback((time: number) => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const progress = duration > 0 ? Math.min(time / duration, 1) : 0
    const zoom = settings.startZoom + (settings.endZoom - settings.startZoom) * progress
    const zoomFactor = zoom / 100
    const panX = settings.panX / 100
    const panY = settings.panY / 100

    const vw = video.videoWidth
    const vh = video.videoHeight
    if (!vw || !vh) return

    const scale = Math.max(canvas.width / vw, canvas.height / vh) * zoomFactor
    const drawW = vw * scale
    const drawH = vh * scale
    const x = (canvas.width - drawW) * panX
    const y = (canvas.height - drawH) * panY

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(video, x, y, drawW, drawH)
  }, [settings, duration])

  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    setDuration(video.duration)
    video.currentTime = 0
    drawFrame(0)
  }, [drawFrame])

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    setCurrentTime(video.currentTime)
    drawFrame(video.currentTime)
  }, [drawFrame])

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video) return
    const t = parseFloat(e.target.value)
    video.currentTime = t
    setCurrentTime(t)
    drawFrame(t)
  }, [drawFrame])

  const resetEffect = useCallback(() => {
    set(DEFAULTS)
    const video = videoRef.current
    if (video) {
      video.currentTime = 0
      setCurrentTime(0)
      drawFrame(0)
    }
    toast.success('Effect reset')
  }, [set, drawFrame])

  const exportVideo = useCallback(async () => {
    if (!videoFile || !videoRef.current) {
      toast.error('Load a video first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    setExporting(true)
    const stream = canvas.captureStream(30)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
    mediaRecorderRef.current = recorder
    chunksRef.current = []

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      const base = videoFile.name.replace(/\.[^.]+$/, '') || 'video'
      downloadBlob(blob, `${base}-zoom-pan.webm`)
      setExporting(false)
      toast.success('Exported WebM file')
    }

    const video = videoRef.current
    video.currentTime = 0
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve()
    })
    recorder.start()
    const startTime = performance.now()

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000
      if (elapsed >= duration || video.currentTime >= video.duration) {
        recorder.stop()
        return
      }
      video.currentTime = elapsed
      drawFrame(elapsed)
      requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [videoFile, duration, drawFrame])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is processed entirely on this device — nothing is uploaded." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full">Choose Video</Button>
      {videoUrl && (
        <>
          <video
            ref={videoRef}
            src={videoUrl}
            className="hidden"
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
          />
          <div className="space-y-2">
            <Label htmlFor="time">Playback time: {currentTime.toFixed(2)}s / {duration.toFixed(2)}s</Label>
            <input
              id="time"
              type="range"
              min="0"
              max={duration || 0}
              step="0.01"
              value={currentTime}
              onChange={handleSeek}
              className="w-full"
            />
          </div>
          <canvas ref={canvasRef} width={640} height={360} className="w-full rounded-md border border-border bg-background" />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startZoom">Start zoom (%)</Label>
              <Input
                id="startZoom"
                type="number"
                min="50"
                max="400"
                value={settings.startZoom}
                onChange={(e) => set({ startZoom: parseInt(e.target.value) || 100 })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endZoom">End zoom (%)</Label>
              <Input
                id="endZoom"
                type="number"
                min="50"
                max="400"
                value={settings.endZoom}
                onChange={(e) => set({ endZoom: parseInt(e.target.value) || 100 })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="panX">Pan X (%)</Label>
              <Input
                id="panX"
                type="number"
                min="0"
                max="100"
                value={settings.panX}
                onChange={(e) => set({ panX: parseInt(e.target.value) || 50 })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="panY">Pan Y (%)</Label>
              <Input
                id="panY"
                type="number"
                min="0"
                max="100"
                value={settings.panY}
                onChange={(e) => set({ panY: parseInt(e.target.value) || 50 })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="duration">Effect duration (s)</Label>
            <Select value={String(settings.duration)} onValueChange={(v) => set({ duration: parseFloat(v) })}>
              <SelectTrigger id="duration" className="min-h-11">
                <span>{settings.duration}s</span>
              </SelectTrigger>
              <SelectContent>
                {[0.5, 1, 2, 3, 5, 10].map((d) => (
                  <SelectItem key={d} value={String(d)}>{d}s</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={exportVideo} disabled={exporting} className="min-h-11 flex-1">
              {exporting ? 'Exporting...' : 'Export WebM'}
            </Button>
            <TwoStepClear onErase={resetEffect} question="Reset effect?" className="min-h-11" />
          </div>
        </>
      )}
    </div>
  )
}
