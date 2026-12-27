'use client'

// Color Space Histogram — draw live per-channel histograms from a video in
// RGB, HSL, YUV, or Lab. Everything is processed in this tab with the
// Canvas API; no video ever leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { useFilePick, DropZone, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  space: 'rgb',
  mode: 'overlay',
  channels: { r: true, g: true, b: true },
}

const CHANNELS: Record<string, { label: string; color: string }[]> = {
  rgb: [
    { label: 'R', color: '#ef4444' },
    { label: 'G', color: '#22c55e' },
    { label: 'B', color: '#3b82f6' },
  ],
  hsl: [
    { label: 'H', color: '#f97316' },
    { label: 'S', color: '#a855f7' },
    { label: 'L', color: '#eab308' },
  ],
  yuv: [
    { label: 'Y', color: '#e5e7eb' },
    { label: 'U', color: '#22d3ee' },
    { label: 'V', color: '#f472b6' },
  ],
  lab: [
    { label: 'L', color: '#d1d5db' },
    { label: 'a', color: '#4ade80' },
    { label: 'b', color: '#60a5fa' },
  ],
}

export function VideoColorSpaceHistogramTool() {
  const [settings, set] = useToolSettings('video-color-space-histogram', DEFAULTS)
  const [videoUrl, setVideoUrl] = useState('')
  const [videoName, setVideoName] = useState('')
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [analyzing, setAnalyzing] = useState(false)
  const [frameStats, setFrameStats] = useState<{ t: number; ch: number[] }[]>([])
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const statsRef = useRef<{ t: number; ch: number[] }[]>([])
  const [histogram, setHistogram] = useState<number[][]>([])

  const drawHistogram = useCallback((bins: number[][]) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    ctx.fillStyle = '#09090b'
    ctx.fillRect(0, 0, w, h)
    const maxBin = Math.max(1, ...bins.flat())
    const channels = CHANNELS[settings.space] || CHANNELS.rgb
    const barW = w / 256
    channels.forEach((ch, ci) => {
      if (!settings.channels[ch.label.toLowerCase() as keyof typeof settings.channels]) return
      const color = ch.color
      if (settings.mode === 'overlay') {
        ctx.globalAlpha = 0.45
        ctx.fillStyle = color
        for (let i = 0; i < 256; i++) {
          const bh = (bins[ci]?.[i] || 0) / maxBin * (h - 20)
          ctx.fillRect(i * barW, h - bh, barW + 1, bh)
        }
      } else {
        ctx.globalAlpha = 1
        ctx.fillStyle = color
        let offset = 0
        for (let i = 0; i < 256; i++) {
          const bh = (bins[ci]?.[i] || 0) / maxBin * (h - 80)
          ctx.fillRect(i * barW, h - 80 - offset - bh, barW + 1, bh)
          offset += bh
        }
      }
    })
    ctx.globalAlpha = 1
  }, [settings.space, settings.mode, settings.channels])

  const analyzeFrame = useCallback((video: HTMLVideoElement): number[][] => {
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return Array.from({ length: 3 }, () => new Array(256).fill(0))
    const off = document.createElement('canvas')
    off.width = w
    off.height = h
    const octx = off.getContext('2d', { willReadFrequently: true })
    if (!octx) return Array.from({ length: 3 }, () => new Array(256).fill(0))
    octx.drawImage(video, 0, 0)
    const data = octx.getImageData(0, 0, w, h).data
    const bins: number[][] = Array.from({ length: 3 }, () => new Array(256).fill(0))
    const isHsl = settings.space === 'hsl'
    const isYuv = settings.space === 'yuv'
    const isLab = settings.space === 'lab'
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      if (isHsl) {
        const max = Math.max(r, g, b) / 255
        const min = Math.min(r, g, b) / 255
        const l = (max + min) / 2
        const d = max - min
        let s = 0
        let hue = 0
        if (d !== 0) {
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
          if (max === r / 255) hue = ((g / 255 - b / 255) / d) % 6
          else if (max === g / 255) hue = (b / 255 - r / 255) / d + 2
          else hue = (r / 255 - g / 255) / d + 4
          hue = (hue * 60 + 360) % 360
        }
        bins[0][Math.round(hue / 360 * 255)]++
        bins[1][Math.round(s * 255)]++
        bins[2][Math.round(l * 255)]++
      } else if (isYuv) {
        const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
        const u = Math.round(-0.14713 * r - 0.28886 * g + 0.436 * b + 128)
        const v = Math.round(0.615 * r - 0.51499 * g - 0.10001 * b + 128)
        bins[0][Math.max(0, Math.min(255, y))]++
        bins[1][Math.max(0, Math.min(255, u))]++
        bins[2][Math.max(0, Math.min(255, v))]++
      } else if (isLab) {
        const sr = r / 255
        const sg = g / 255
        const sb = b / 255
        const lin = (c: number) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
        const rr = lin(sr) * 0.4124 + lin(sg) * 0.3576 + lin(sb) * 0.1805
        const gg = lin(sr) * 0.2126 + lin(sg) * 0.7152 + lin(sb) * 0.0722
        const bb = lin(sr) * 0.0193 + lin(sg) * 0.1192 + lin(sb) * 0.9505
        const fx = rr / 0.95047
        const fy = gg
        const fz = bb / 1.08883
        const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116
        const l = 116 * f(fy) - 16
        const a = 500 * (f(fx) - f(fy))
        const b2 = 200 * (f(fy) - f(fz))
        bins[0][Math.max(0, Math.min(255, Math.round((l / 100) * 255)))]++
        bins[1][Math.max(0, Math.min(255, Math.round((a + 128) / 256 * 255)))]++
        bins[2][Math.max(0, Math.min(255, Math.round((b2 + 128) / 256 * 255)))]++
      } else {
        bins[0][r]++
        bins[1][g]++
        bins[2][b]++
      }
    }
    return bins
  }, [settings.space])

  const analyzeAll = useCallback(() => {
    const video = videoRef.current
    if (!video || !video.duration) {
      toast.error('Upload a video first.')
      return
    }
    setAnalyzing(true)
    const total = Math.min(300, Math.max(1, Math.floor(video.duration * 10)))
    const step = video.duration / total
    const allStats: { t: number; ch: number[] }[] = []
    let idx = 0
    const processFrame = () => {
      if (idx >= total) {
        statsRef.current = allStats
        setFrameStats(allStats)
        setAnalyzing(false)
        return
      }
      video.currentTime = idx * step
      video.onseeked = () => {
        const bins = analyzeFrame(video)
        allStats.push({ t: idx * step, ch: bins.map((b) => b.reduce((s, v) => s + v, 0)) })
        idx++
        if (idx % 20 === 0) {
          setHistogram(bins)
          drawHistogram(bins)
        }
        processFrame()
      }
    }
    processFrame()
  }, [analyzeFrame, drawHistogram])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !video.duration) return
    const onTime = () => {
      setCurrentTime(video.currentTime)
      const bins = analyzeFrame(video)
      setHistogram(bins)
      drawHistogram(bins)
    }
    video.addEventListener('timeupdate', onTime)
    video.addEventListener('loadedmetadata', () => setDuration(video.duration))
    return () => {
      video.removeEventListener('timeupdate', onTime)
      video.removeEventListener('loadedmetadata', () => setDuration(video.duration))
    }
  }, [analyzeFrame, drawHistogram])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file.')
      return
    }
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
    setVideoName(file.name)
    setFrameStats([])
    statsRef.current = []
    setTimeout(() => {
      const video = videoRef.current
      if (video) {
        video.load()
        video.src = url
        video.play().catch(() => {})
      }
    }, 0)
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, onFiles)

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Draw a histogram first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename(videoName || 'histogram', 'histogram.png'))
    }, 'image/png')
  }, [videoName])

  const downloadCsv = useCallback(() => {
    if (statsRef.current.length === 0) {
      toast.error('Run full analysis first.')
      return
    }
    const rows = ['time_s,ch0,ch1,ch2']
    statsRef.current.forEach((s) => rows.push(`${s.t.toFixed(3)},${s.ch[0]},${s.ch[1]},${s.ch[2]}`))
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, safeFilename(videoName || 'stats', 'histogram-stats.csv'))
  }, [videoName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The video is decoded in this tab with the Canvas API. Nothing is uploaded." />
      {!videoUrl ? (
        <DropZone onFiles={onFiles} title="Drop a video" hint="MP4, WebM, or MOV — processed locally" accept="video/*" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <video ref={videoRef} src={videoUrl} className="max-h-48 rounded-md border" controls playsInline />
            <div className="space-y-2 min-w-40 flex-1">
              <div className="space-y-1">
                <Label htmlFor="space-select">Color space</Label>
                <Select value={settings.space} onValueChange={(v) => set({ space: v })}>
                  <SelectTrigger id="space-select" className="min-h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rgb">RGB</SelectItem>
                    <SelectItem value="hsl">HSL</SelectItem>
                    <SelectItem value="yuv">YUV</SelectItem>
                    <SelectItem value="lab">Lab</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="mode-select">Mode</Label>
                <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
                  <SelectTrigger id="mode-select" className="min-h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overlay">Overlay</SelectItem>
                    <SelectItem value="stacked">Stacked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {(CHANNELS[settings.space] || CHANNELS.rgb).map((ch) => {
              const key = ch.label.toLowerCase()
              return (
                <div key={key} className="flex items-center gap-2">
                  <Switch
                    id={`ch-${key}`}
                    checked={!!settings.channels[key as keyof typeof settings.channels]}
                    onCheckedChange={(v) => set({ channels: { ...settings.channels, [key]: v } })}
                  />
                  <Label htmlFor={`ch-${key}`} className="text-sm" style={{ color: ch.color }}>{ch.label}</Label>
                </div>
              )
            })}
          </div>
          <div className="space-y-2">
            <Label>Playhead</Label>
            <Slider
              value={[currentTime]}
              min={0}
              max={Math.max(duration, 0.01)}
              step={0.01}
              onValueChange={([v]) => {
                if (videoRef.current) videoRef.current.currentTime = v
                setCurrentTime(v)
              }}
              className="min-h-11"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{currentTime.toFixed(2)}s</span>
              <span>{duration.toFixed(2)}s</span>
            </div>
          </div>
          <canvas ref={canvasRef} width={640} height={240} className="w-full rounded-md border bg-background" />
          <div className="flex flex-wrap gap-3">
            <Button onClick={analyzeAll} disabled={analyzing} className="min-h-11">
              {analyzing ? 'Analyzing…' : 'Analyze all frames'}
            </Button>
            <Button variant="outline" onClick={downloadPng} className="min-h-11">PNG snapshot</Button>
            <Button variant="outline" onClick={downloadCsv} className="min-h-11">CSV stats</Button>
            <Button variant="ghost" onClick={() => {
              setVideoUrl('')
              setVideoName('')
              setFrameStats([])
              statsRef.current = []
            }} className="min-h-11">New video</Button>
          </div>
        </div>
      )}
      {input}
    </div>
  )
}
