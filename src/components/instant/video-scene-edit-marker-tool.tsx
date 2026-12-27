'use client'

// Scene Cut Marker — analyzes a local video for scene cuts by comparing
// color histograms between sampled frames. All processing happens in the
// browser via the Canvas API; the file never leaves this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  intervalSeconds: 1,
  threshold: 0.35,
}

const INTERVALS = [0.5, 1, 2, 3, 5]

export function VideoSceneEditMarkerTool() {
  const [settings, set] = useToolSettings('video-scene-edit-marker', DEFAULTS)
  const [videoName, setVideoName] = useState('')
  const [cuts, setCuts] = useState<{ time: number; confidence: number }[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const analyze = useCallback(async (file: File) => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file.')
      return
    }

    setVideoName(file.name)
    setAnalyzing(true)
    setProgress(0)
    setCuts([])

    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.src = url
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve()
      video.onerror = () => reject(new Error('Could not load video'))
    })

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      toast.error('Canvas not supported.')
      URL.revokeObjectURL(url)
      setAnalyzing(false)
      return
    }

    const width = 160
    const height = 90
    canvas.width = width
    canvas.height = height

    const duration = video.duration
    const interval = settings.intervalSeconds
    const totalFrames = Math.floor(duration / interval)
    const histograms: Float32Array[] = []
    const times: number[] = []

    const getHistogram = (): Float32Array => {
      ctx.drawImage(video, 0, 0, width, height)
      const data = ctx.getImageData(0, 0, width, height).data
      const hist = new Float32Array(64)
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i] >> 5
        const g = data[i + 1] >> 5
        const b = data[i + 2] >> 5
        hist[(r << 4) | (g << 2) | b]++
      }
      return hist
    }

    for (let i = 0; i < totalFrames; i++) {
      const t = i * interval
      video.currentTime = Math.min(t, duration - 0.01)
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve()
        video.onerror = () => resolve()
      })
      histograms.push(getHistogram())
      times.push(t)
      setProgress(Math.round(((i + 1) / totalFrames) * 100))
    }

    const foundCuts: { time: number; confidence: number }[] = []
    const totalPixels = width * height
    for (let i = 1; i < histograms.length; i++) {
      const a = histograms[i - 1]
      const b = histograms[i]
      let diff = 0
      for (let j = 0; j < 64; j++) {
        diff += Math.abs(a[j] - b[j])
      }
      const normalized = diff / (2 * totalPixels)
      if (normalized >= settings.threshold) {
        foundCuts.push({ time: times[i], confidence: Math.min(1, normalized) })
      }
    }

    setCuts(foundCuts)
    setAnalyzing(false)
    URL.revokeObjectURL(url)
  }, [settings.intervalSeconds, settings.threshold])

  const onFilePick = useCallback((files: File[]) => {
    if (files[0]) analyze(files[0])
  }, [analyze])

  const exportCsv = useCallback(() => {
    if (cuts.length === 0) {
      toast.error('No cuts to export yet.')
      return
    }
    const lines = ['timecode,confidence']
    for (const cut of cuts) {
      const secs = Math.floor(cut.time)
      const ms = Math.round((cut.time - secs) * 1000)
      const tc = `${String(Math.floor(secs / 3600)).padStart(2, '0')}:${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
      lines.push(`${tc},${cut.confidence.toFixed(3)}`)
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const base = safeFilename(videoName.replace(/\.(mp4|mov|mkv|webm)$/i, ''), 'scene-cuts')
    downloadBlob(blob, `${base}-cuts.csv`)
  }, [cuts, videoName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="The video is analyzed entirely in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="video-input">Video file</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="video-input"
            type="file"
            accept="video/*"
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-primary-foreground"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onFilePick([f])
            }}
          />
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => document.getElementById('video-input')?.click()}>
            Browse
          </Button>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="interval-select">Sample interval</Label>
          <Select
            value={String(settings.intervalSeconds)}
            onValueChange={(v) => set({ intervalSeconds: parseFloat(v) })}
          >
            <SelectTrigger id="interval-select" className="min-h-11 w-full">
              <span>{settings.intervalSeconds}s</span>
            </SelectTrigger>
            <SelectContent>
              {INTERVALS.map((i) => (
                <SelectItem key={i} value={String(i)}>{i}s</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="threshold-slider">Cut threshold</Label>
            <Badge variant="secondary">{settings.threshold.toFixed(2)}</Badge>
          </div>
          <Slider
            id="threshold-slider"
            min={0.1}
            max={0.9}
            step={0.01}
            value={[settings.threshold]}
            onValueChange={([v]) => set({ threshold: v })}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">Higher = fewer, more confident cuts.</p>
        </div>
      </div>

      {analyzing && (
        <div className="space-y-2">
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-muted-foreground">Analyzing… {progress}%</p>
        </div>
      )}

      {!analyzing && cuts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Detected cuts ({cuts.length})</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportCsv}>
                Export CSV
              </Button>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(cuts.map((c) => c.time.toFixed(2)).join(', '))}>
                Copy times
              </Button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border border-border p-3">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Time</th>
                  <th className="pb-2 font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {cuts.map((cut, idx) => (
                  <tr key={idx} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 font-mono">{cut.time.toFixed(2)}s</td>
                    <td className="py-2">{Math.round(cut.confidence * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!analyzing && cuts.length === 0 && videoName && (
        <p className="text-sm text-muted-foreground">No cuts above the threshold. Try lowering it.</p>
      )}
    </div>
  )
}
