'use client'

// Frame Blend Interpolator — blends adjacent frames using canvas compositing
// to generate intermediate frames for slow-motion video. All processing is
// done client-side with the Canvas API; no video ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  factor: '2',
  blendMode: 'average' as 'average' | 'crossfade' | 'motion-compensated',
  resolution: 'original',
}

export function VideoFrameBlendInterpolatorTool() {
  const [settings, set] = useToolSettings('video-frame-blend-interpolator', DEFAULTS)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoURL, setVideoURL] = useState<string>('')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file.')
      return
    }
    const url = URL.createObjectURL(file)
    setVideoFile(file)
    setVideoURL(url)
    setResultBlob(null)
    setProgress(0)
  }, [])

  const interpolate = useCallback(async () => {
    if (!videoFile || !videoURL) {
      toast.error('Upload a video first.')
      return
    }
    setProcessing(true)
    setProgress(0)
    try {
      const video = document.createElement('video')
      video.src = videoURL
      video.muted = true
      video.playsInline = true
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(new Error('Could not load video'))
        video.load()
      })

      const factor = parseInt(settings.factor, 10)
      const sourceW = video.videoWidth
      const sourceH = video.videoHeight
      let outW = sourceW
      let outH = sourceH
      if (settings.resolution === '720p') {
        outW = 1280
        outH = Math.round((sourceH / sourceW) * 1280)
      } else if (settings.resolution === '1080p') {
        outW = 1920
        outH = Math.round((sourceH / sourceW) * 1920)
      }

      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')!
      const frameCount = Math.floor(video.duration * 30)
      const totalFrames = Math.min(Math.max(frameCount, 2), 240)
      const frames: ImageData[] = []

      const captureFrame = async (time: number): Promise<ImageData> => {
        video.currentTime = time
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve()
        })
        ctx.drawImage(video, 0, 0, outW, outH)
        return ctx.getImageData(0, 0, outW, outH)
      }

      const step = video.duration / totalFrames
      for (let i = 0; i < totalFrames; i++) {
        frames.push(await captureFrame(i * step))
        setProgress(Math.round((i / totalFrames) * 50))
      }

      const blendFrames = (a: ImageData, b: ImageData, t: number, mode: string): ImageData => {
        const out = ctx.createImageData(a.width, a.height)
        const d = out.data
        const da = a.data
        const db = b.data
        if (mode === 'crossfade') {
          for (let i = 0; i < d.length; i += 4) {
            d[i] = da[i] * (1 - t) + db[i] * t
            d[i + 1] = da[i + 1] * (1 - t) + db[i + 1] * t
            d[i + 2] = da[i + 2] * (1 - t) + db[i + 2] * t
            d[i + 3] = 255
          }
        } else if (mode === 'motion-compensated') {
          for (let i = 0; i < d.length; i += 4) {
            const lumA = 0.299 * da[i] + 0.587 * da[i + 1] + 0.114 * da[i + 2]
            const lumB = 0.299 * db[i] + 0.587 * db[i + 1] + 0.114 * db[i + 2]
            const diff = Math.abs(lumA - lumB)
            const w = Math.min(1, diff / 255 * 0.5 + 0.5)
            d[i] = da[i] * (1 - w) + db[i] * w
            d[i + 1] = da[i + 1] * (1 - w) + db[i + 1] * w
            d[i + 2] = da[i + 2] * (1 - w) + db[i + 2] * w
            d[i + 3] = 255
          }
        } else {
          for (let i = 0; i < d.length; i += 4) {
            d[i] = (da[i] + db[i]) / 2
            d[i + 1] = (da[i + 1] + db[i + 1]) / 2
            d[i + 2] = (da[i + 2] + db[i + 2]) / 2
            d[i + 3] = 255
          }
        }
        return out
      }

      const outputFrames: ImageData[] = []
      for (let i = 0; i < totalFrames - 1; i++) {
        outputFrames.push(frames[i])
        for (let j = 1; j < factor; j++) {
          const t = j / factor
          outputFrames.push(blendFrames(frames[i], frames[i + 1], t, settings.blendMode))
          setProgress(50 + Math.round(((i * factor + j) / (totalFrames * factor)) * 50))
        }
      }
      outputFrames.push(frames[totalFrames - 1])

      const mediaStream = canvas.captureStream(30)
      const recorder = new MediaRecorder(mediaStream, { mimeType: 'video/webm;codecs=vp9' })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' })
        setResultBlob(blob)
        setProcessing(false)
        setProgress(100)
        toast.success('Interpolated video ready.')
      }
      recorder.start()

      const drawFrame = (imageData: ImageData) => {
        ctx.putImageData(imageData, 0, 0)
      }

      let idx = 0
      const interval = setInterval(() => {
        if (idx >= outputFrames.length) {
          clearInterval(interval)
          recorder.stop()
          return
        }
        drawFrame(outputFrames[idx])
        idx++
      }, 1000 / 30)
    } catch {
      toast.error('Could not process the video.')
      setProcessing(false)
    }
  }, [videoFile, videoURL, settings])

  const download = useCallback(() => {
    if (resultBlob) {
      downloadBlob(resultBlob, `frame-blend-${settings.factor}x-${settings.blendMode}.webm`)
    }
  }, [resultBlob, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All video processing happens in this browser tab. Nothing is uploaded." />
      {!videoFile ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a video clip here"
          hint="MP4, WebM, or OGG — short clips work best"
          accept="video/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="truncate">{videoFile.name}</span>
            <span>({formatBytes(videoFile.size)})</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="factor-select">Slow-motion factor</Label>
              <Select value={settings.factor} onValueChange={(v) => set({ factor: v })}>
                <SelectTrigger id="factor-select" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2x</SelectItem>
                  <SelectItem value="3">3x</SelectItem>
                  <SelectItem value="4">4x</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="blend-select">Blend mode</Label>
              <Select value={settings.blendMode} onValueChange={(v) => set({ blendMode: v as 'average' | 'crossfade' | 'motion-compensated' })}>
                <SelectTrigger id="blend-select" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="average">Average</SelectItem>
                  <SelectItem value="crossfade">Crossfade</SelectItem>
                  <SelectItem value="motion-compensated">Motion-compensated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="resolution-select">Output resolution</Label>
              <Select value={settings.resolution} onValueChange={(v) => set({ resolution: v })}>
                <SelectTrigger id="resolution-select" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="original">Original</SelectItem>
                  <SelectItem value="720p">720p</SelectItem>
                  <SelectItem value="1080p">1080p</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={interpolate} disabled={processing} className="min-h-11 w-full sm:w-auto">
            {processing ? `Processing… ${progress}%` : 'Generate interpolated video'}
          </Button>
          {processing && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          {resultBlob && !processing && (
            <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">
              Download WebM
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
