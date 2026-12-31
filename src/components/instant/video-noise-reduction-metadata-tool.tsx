'use client'

// Video Noise Stats — decodes video frames on-device, computes per-channel
// noise estimates, luminance stddev, and graininess. Exports JSON/CSV.
// Everything runs in the browser; no uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFilePick, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sampleRange: '5' }

interface StatsResult {
  perChannel: { r: number; g: number; b: number }
  luminanceStddev: number
  graininess: string
  interlacing: boolean
  framesAnalyzed: number
}

function computeStats(video: HTMLVideoElement, startSec: number, endSec: number): Promise<StatsResult> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) { reject(new Error('Canvas 2D not supported')); return }

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const fps = 30
    const startFrame = Math.floor(startSec * fps)
    const endFrame = Math.floor(endSec * fps)
    const totalFrames = Math.max(1, endFrame - startFrame)
    const sampleStep = Math.max(1, Math.floor(totalFrames / 60))

    let frameIndex = 0
    let prevData: Uint8ClampedArray | null = null
    let sumAbsDiff = { r: 0, g: 0, b: 0 }
    let sumLum = 0
    let sumLumSq = 0
    let lumSamples = 0
    let interlacedPulses = 0
    let frameCount = 0

    video.currentTime = startSec
    video.onseeked = () => {
      ctx.drawImage(video, 0, 0)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let lum = 0
      for (let i = 0; i < data.length; i += 4) {
        lum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
      }
      lum /= (canvas.width * canvas.height)
      sumLum += lum
      sumLumSq += lum * lum
      lumSamples++

      if (prevData) {
        let diffR = 0, diffG = 0, diffB = 0
        for (let i = 0; i < data.length; i += 4) {
          diffR += Math.abs(data[i] - prevData[i])
          diffG += Math.abs(data[i + 1] - prevData[i + 1])
          diffB += Math.abs(data[i + 2] - prevData[i + 2])
        }
        const px = canvas.width * canvas.height
        sumAbsDiff.r += diffR / px
        sumAbsDiff.g += diffG / px
        sumAbsDiff.b += diffB / px
        frameCount++

        // Interlacing heuristic: alternating rows have large diffs
        let rowDiff = 0
        for (let y = 0; y < canvas.height; y += 2) {
          const off = y * canvas.width * 4
          rowDiff += Math.abs(data[off] - data[off + canvas.width * 4])
        }
        if (rowDiff / (canvas.width * canvas.height / 2) > 30) interlacedPulses++
      }
      prevData = new Uint8ClampedArray(data)
      frameIndex++

      if (frameIndex < totalFrames && frameIndex % sampleStep === 0 && video.currentTime < endSec - 0.05) {
        video.currentTime = Math.min(startSec + frameIndex / fps, endSec - 0.05)
      } else {
        const n = Math.max(1, frameCount)
        const perChannel = {
          r: sumAbsDiff.r / n,
          g: sumAbsDiff.g / n,
          b: sumAbsDiff.b / n
        }
        const meanLum = sumLum / Math.max(1, lumSamples)
        const variance = Math.max(0, sumLumSq / Math.max(1, lumSamples) - meanLum * meanLum)
        const luminanceStddev = Math.sqrt(variance)
        const avgNoise = (perChannel.r + perChannel.g + perChannel.b) / 3
        let graininess = 'low'
        if (avgNoise > 12) graininess = 'high'
        else if (avgNoise > 5) graininess = 'medium'
        resolve({
          perChannel,
          luminanceStddev,
          graininess,
          interlacing: interlacedPulses > totalFrames * 0.1,
          framesAnalyzed: frameCount
        })
      }
    }
    video.onerror = () => reject(new Error('Could not decode video'))
  })
}

export function VideoNoiseReductionMetadataTool() {
  const [settings, set] = useToolSettings('video-noise-reduction-metadata', DEFAULTS)
  const [videoUrl, setVideoUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [stats, setStats] = useState<StatsResult | null>(null)
  const [loading, setLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please pick a video file.')
      return
    }
    setFileName(file.name)
    setFileSize(file.size)
    setStats(null)
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, onFiles)

  const runAnalysis = useCallback(() => {
    const video = videoRef.current
    if (!video || !videoUrl) {
      toast.error('Upload a video first.')
      return
    }
    const rangeSec = parseFloat(settings.sampleRange) || 5
    setLoading(true)
    computeStats(video, 0, Math.min(rangeSec, video.duration || rangeSec))
      .then((s) => {
        setStats(s)
        toast.success('Noise stats computed.')
      })
      .catch(() => toast.error('Failed to analyze video.'))
      .finally(() => setLoading(false))
  }, [videoUrl, settings.sampleRange])

  const exportJSON = useCallback(() => {
    if (!stats) return
    const blob = new Blob([JSON.stringify(stats, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename(fileName || 'video-noise-stats', 'stats') + '.json')
  }, [stats, fileName])

  const exportCSV = useCallback(() => {
    if (!stats) return
    const header = 'metric,value\n'
    const rows = [
      `channel_r_noise,${stats.perChannel.r.toFixed(4)}`,
      `channel_g_noise,${stats.perChannel.g.toFixed(4)}`,
      `channel_b_noise,${stats.perChannel.b.toFixed(4)}`,
      `luminance_stddev,${stats.luminanceStddev.toFixed(4)}`,
      `graininess,${stats.graininess}`,
      `interlacing_flagged,${stats.interlacing}`,
      `frames_analyzed,${stats.framesAnalyzed}`
    ]
    const blob = new Blob([header + rows.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, safeFilename(fileName || 'video-noise-stats', 'stats') + '.csv')
  }, [stats, fileName])

  const maxNoise = stats ? Math.max(stats.perChannel.r, stats.perChannel.g, stats.perChannel.b, 0.01) : 1

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your video is decoded in this tab only. Nothing ever leaves your device." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="video-file">Video file</Label>
        <Button id="video-file" onClick={pick} className="min-h-11 w-full sm:w-auto" variant="outline">
          {fileName ? `Change: ${fileName}` : 'Upload a video'}
        </Button>
        {fileName && (
          <p className="text-sm text-muted-foreground">{fileName} · {formatBytes(fileSize)}</p>
        )}
      </div>
      {videoUrl && (
        <video ref={videoRef} src={videoUrl} className="hidden" preload="metadata" />
      )}
      <div className="space-y-2">
        <Label htmlFor="sample-range">Sample range (seconds)</Label>
        <Select value={settings.sampleRange} onValueChange={(v) => set({ sampleRange: v })}>
          <SelectTrigger id="sample-range" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">First 5s</SelectItem>
            <SelectItem value="10">First 10s</SelectItem>
            <SelectItem value="30">First 30s</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={runAnalysis} disabled={loading || !videoUrl} className="min-h-11 w-full sm:w-auto">
        {loading ? 'Analyzing…' : 'Analyze noise'}
      </Button>
      {stats && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">R noise</p>
              <p className="text-lg font-semibold">{stats.perChannel.r.toFixed(3)}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">G noise</p>
              <p className="text-lg font-semibold">{stats.perChannel.g.toFixed(3)}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">B noise</p>
              <p className="text-lg font-semibold">{stats.perChannel.b.toFixed(3)}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Lum stddev</p>
              <p className="text-lg font-semibold">{stats.luminanceStddev.toFixed(3)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-secondary px-3 py-1 text-sm">Graininess: {stats.graininess}</span>
            {stats.interlacing && (
              <span className="rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive">Interlacing flagged</span>
            )}
            <span className="text-sm text-muted-foreground">{stats.framesAnalyzed} frames analyzed</span>
          </div>
          <div className="h-16 w-full rounded-md border bg-background p-2">
            <div className="flex h-full items-end gap-px">
              {[stats.perChannel.r, stats.perChannel.g, stats.perChannel.b].map((v, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm"
                  style={{ height: `${Math.max(4, (v / maxNoise) * 100)}%`, backgroundColor: i === 0 ? '#ef4444' : i === 1 ? '#22c55e' : '#3b82f6' }}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportJSON}>Export JSON</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportCSV}>Export CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}
