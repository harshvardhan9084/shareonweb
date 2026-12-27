'use client'

// Motion Blur Trail — renders a video segment to an offscreen canvas at ~15fps,
// accumulating frames with fading alpha to create a motion trail effect. Exports
// the result as MP4 (WebM fallback) entirely on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { useFilePick, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  startTime: 0,
  duration: 5,
  trailLength: 5,
  blendMode: 'alpha' as 'additive' | 'alpha',
  brightness: 1,
}

const FPS = 15
const MAX_SOURCE_SECONDS = 30

export function VideoMotioBlurTrailTool() {
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [processing, setProcessing] = useState(false)
  const [truncated, setTruncated] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [settings, set] = useToolSettings('video-motio-blur-trail', DEFAULTS)

  const { pick, input } = useFilePick('video/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    setVideoFile(file)
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.src = url
    video.onloadedmetadata = () => {
      if (video.duration > MAX_SOURCE_SECONDS) {
        setTruncated(true)
        set({ duration: Math.min(settings.duration, MAX_SOURCE_SECONDS) })
        toast.warning('Video is longer than 30s — I trimmed it to 30s.')
      } else {
        setTruncated(false)
      }
      URL.revokeObjectURL(url)
    }
  })

  const render = useCallback(async () => {
    if (!videoFile) {
      toast.error('Upload a video first.')
      return
    }
    if (settings.duration <= 0) {
      toast.error('Duration must be greater than 0.')
      return
    }
    setProcessing(true)
    try {
      const url = URL.createObjectURL(videoFile)
      const video = document.createElement('video')
      video.src = url
      video.muted = true
      video.playsInline = true
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(new Error('Could not load video.'))
      })

      const totalFrames = Math.max(1, Math.round(settings.duration * FPS))
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas not supported.')

      const stream = canvas.captureStream(FPS)
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm'
      const recorder = new MediaRecorder(stream, { mimeType })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve()
      })
      recorder.start()

      video.currentTime = settings.startTime
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve()
      })

      for (let i = 0; i < totalFrames; i++) {
        video.currentTime = settings.startTime + i / FPS
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve()
        })
        ctx.globalAlpha = settings.blendMode === 'alpha' ? 1 / settings.trailLength : 1
        ctx.globalCompositeOperation = settings.blendMode === 'additive' ? 'lighter' : 'source-over'
        ctx.filter = `brightness(${settings.brightness})`
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        if (settings.blendMode === 'alpha' && i > 0) {
          ctx.globalCompositeOperation = 'destination-in'
          ctx.fillStyle = 'rgba(0,0,0,0.85)'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
      }

      recorder.stop()
      await done
      const blob = new Blob(chunks, { type: mimeType })
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm'
      downloadBlob(blob, `motion-trail-${Date.now()}.${ext}`)
      URL.revokeObjectURL(url)
      toast.success('Motion trail video exported.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rendering failed.')
    } finally {
      setProcessing(false)
    }
  }, [videoFile, settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All video processing happens in this tab on your device — nothing is uploaded." />
      {input}
      <div className="space-y-2">
        <Label>Source video</Label>
        <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">
          {videoFile ? videoFile.name : 'Choose a video'}
        </Button>
        {truncated && <p className="text-sm text-muted-foreground">Source trimmed to 30 seconds.</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="start">Start time (seconds)</Label>
        <Input
          id="start"
          type="number"
          min={0}
          step={0.1}
          value={settings.startTime}
          onChange={(e) => set({ startTime: Math.max(0, Number(e.target.value)) })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="duration">Duration (seconds)</Label>
        <Input
          id="duration"
          type="number"
          min={0.1}
          step={0.1}
          value={settings.duration}
          onChange={(e) => set({ duration: Math.max(0.1, Number(e.target.value)) })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label>Trail length (frames)</Label>
        <Slider
          min={1}
          max={10}
          step={1}
          value={[settings.trailLength]}
          onValueChange={(v) => set({ trailLength: v[0] })}
          className="py-4"
        />
        <p className="text-sm text-muted-foreground">{settings.trailLength} frame{settings.trailLength > 1 ? 's' : ''}</p>
      </div>
      <div className="space-y-2">
        <Label>Blend mode</Label>
        <Select
          value={settings.blendMode}
          onValueChange={(v) => set({ blendMode: v as 'additive' | 'alpha' })}
        >
          <SelectTrigger id="blend" className="min-h-11 w-full sm:w-48">
            <span>{settings.blendMode === 'alpha' ? 'Alpha' : 'Additive'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="alpha">Alpha</SelectItem>
            <SelectItem value="additive">Additive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Brightness boost</Label>
        <Slider
          min={0.5}
          max={3}
          step={0.1}
          value={[settings.brightness]}
          onValueChange={(v) => set({ brightness: v[0] })}
          className="py-4"
        />
        <p className="text-sm text-muted-foreground">{settings.brightness.toFixed(1)}x</p>
      </div>
      <Button onClick={render} disabled={processing} className="min-h-11 w-full sm:w-auto">
        {processing ? 'Rendering…' : 'Render & download'}
      </Button>
    </div>
  )
}
