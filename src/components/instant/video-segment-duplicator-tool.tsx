'use client'

// Segment Duplicator — duplicates a chosen segment of a video and appends it
// right after the original. Runs entirely on-device using Canvas and
// MediaRecorder; nothing is uploaded anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { copies: 1 }

export function VideoSegmentDuplicatorTool() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [output, setOutput] = useState<{ blob: Blob; size: number } | null>(null)
  const [processing, setProcessing] = useState(false)
  const [settings, set] = useToolSettings('video-segment-duplicator', DEFAULTS)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please pick a video file.')
      return
    }
    setVideoFile(file)
    setOutput(null)
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
  }, [videoUrl])

  const onLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return
    const d = videoRef.current.duration
    setDuration(d)
    setEnd(d)
  }, [])

  const onTimeUpdate = useCallback(() => {
    if (!videoRef.current) return
    const t = videoRef.current.currentTime
    if (t > end) videoRef.current.currentTime = start
  }, [start, end])

  const run = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !videoFile) {
      toast.error('Load a video first.')
      return
    }
    if (end <= start) {
      toast.error('End time must be after start time.')
      return
    }
    if (start < 0 || end > duration) {
      toast.error('Segment is outside the video length.')
      return
    }
    setProcessing(true)
    try {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')!
      const stream = canvas.captureStream(30)
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve()
      })
      recorder.start()
      video.currentTime = start
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve()
      })
      for (let i = 0; i <= settings.copies; i++) {
        video.currentTime = start
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve()
        })
        await new Promise<void>((resolve) => {
          const tick = () => {
            if (video.currentTime >= end) { resolve(); return }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            requestAnimationFrame(tick)
          }
          tick()
        })
      }
      recorder.stop()
      await done
      const blob = new Blob(chunks, { type: 'video/webm' })
      setOutput({ blob, size: blob.size })
      toast.success('Segment duplicated.')
    } catch {
      toast.error('Could not process the video.')
    } finally {
      setProcessing(false)
    }
  }, [videoFile, start, end, duration, settings.copies])

  const handleDownload = useCallback(() => {
    if (!output) return
    downloadBlob(output.blob, 'duplicated-segment.webm')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is processed entirely on this device with Canvas and MediaRecorder — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="video-input">Video file</Label>
        <Input
          id="video-input"
          type="file"
          accept="video/*"
          className="min-h-11"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
          }}
        />
      </div>
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          className="hidden"
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
        />
      )}
      <canvas ref={canvasRef} className="hidden" />
      {videoFile && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start-input">Start (s)</Label>
              <Input
                id="start-input"
                type="number"
                min={0}
                max={end}
                step={0.1}
                value={start}
                onChange={(e) => setStart(Math.min(Number(e.target.value), end))}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-input">End (s)</Label>
              <Input
                id="end-input"
                type="number"
                min={start}
                max={duration}
                step={0.1}
                value={end}
                onChange={(e) => setEnd(Math.max(Number(e.target.value), start))}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Timeline</Label>
            <Slider
              min={0}
              max={duration}
              step={0.1}
              value={[start, end]}
              onValueChange={(v) => { setStart(v[0]); setEnd(v[1]) }}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{formatBytes(videoFile.size)}</span>
              <span>{duration.toFixed(1)}s total</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="copies-select">Copies</Label>
            <Select value={String(settings.copies)} onValueChange={(v) => set({ copies: Number(v) })}>
              <SelectTrigger id="copies-select" className="min-h-11 w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={run} disabled={processing} className="min-h-11 w-full sm:w-auto">
            {processing ? 'Processing…' : 'Duplicate Segment'}
          </Button>
          {output && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="text-sm text-muted-foreground">{formatBytes(output.size)} WebM</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                Download
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
