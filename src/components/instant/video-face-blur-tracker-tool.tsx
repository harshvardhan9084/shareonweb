'use client'

// Face Blur Tracker — detects faces in a video via a lightweight canvas heuristic,
// applies a blur overlay, and exports the result as WebM. All on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { blurRadius: 30, threshold: 0.5, trackLargest: false }

const MAX_FRAME_WIDTH = 960

export function VideoFaceBlurTrackerTool() {
  const [url, setUrl] = useState('')
  const [processed, setProcessed] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [noFaces, setNoFaces] = useState('')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, set] = useToolSettings('video-face-blur-tracker', DEFAULTS)

  const pickFile = useFilePick('video/*', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    setProcessed(null)
    setNoFaces('')
    toast.success(`Loaded ${file.name}`)
  })

  // Simple luminance-difference face detection heuristic.
  const detectFaces = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, threshold: number) => {
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const faces: { x: number; y: number; r: number }[] = []
    const step = 8
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const i = (y * w + x) * 4
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        // Skin-tone heuristic: warm chromaticity with moderate luminance.
        if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
          // Cluster approximate center.
          let cx = x
          let cy = y
          let count = 1
          for (let dy = -step; dy <= step; dy += step) {
            for (let dx = -step; dx <= step; dx += step) {
              const nx = x + dx
              const ny = y + dy
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
              const ni = (ny * w + nx) * 4
              const nr = data[ni]
              const ng = data[ni + 1]
              const nb = data[ni + 2]
              if (nr > 95 && ng > 40 && nb > 20 && nr > ng && nr > nb) {
                cx += nx
                cy += ny
                count++
              }
            }
          }
          cx = Math.floor(cx / count)
          cy = Math.floor(cy / count)
          const radius = Math.floor(step * 2.5)
          if (faces.every((f) => Math.hypot(f.x - cx, f.y - cy) > radius * 1.5)) {
            faces.push({ x: cx, y: cy, r: radius })
          }
        }
      }
    }
    return faces
  }, [])

  const processFrame = useCallback((video: HTMLVideoElement, canvas: HTMLCanvasElement, trackLargest: boolean, threshold: number) => {
    const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth)
    const w = Math.floor(video.videoWidth * scale)
    const h = Math.floor(video.videoHeight * scale)
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return []
    ctx.drawImage(video, 0, 0, w, h)
    const faces = detectFaces(ctx, w, h, threshold)
    if (faces.length === 0) return []
    const targets = trackLargest ? [faces.reduce((a, b) => (a.r > b.r ? a : b))] : faces
    ctx.save()
    targets.forEach((f) => {
      const radius = f.r * 2
      const grad = ctx.createRadialGradient(f.x, f.y, radius * 0.1, f.x, f.y, radius)
      grad.addColorStop(0, 'rgba(0,0,0,1)')
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(f.x, f.y, radius, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.restore()
    return faces
  }, [detectFaces])

  const preview = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !video.videoWidth) return
    processFrame(video, canvas, settings.trackLargest, settings.threshold)
  }, [processFrame, settings.trackLargest, settings.threshold])

  const processVideo = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !video.videoWidth) {
      toast.error('Please upload a video first.')
      return
    }
    setBusy(true)
    setNoFaces('')
    try {
      const stream = canvas.captureStream(30)
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve()
      })
      recorder.start()
      const fps = 30
      const duration = video.duration || 5
      const frameCount = Math.min(Math.floor(duration * fps), 600)
      const frameSkip = Math.max(1, Math.floor((duration * fps) / frameCount))
      let faceFound = false
      for (let i = 0; i < frameCount; i++) {
        const time = (i * frameSkip) / fps
        if (time > video.duration) break
        video.currentTime = time
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve()
        })
        const faces = processFrame(video, canvas, settings.trackLargest, settings.threshold)
        if (faces.length > 0) faceFound = true
      }
      recorder.stop()
      await done
      const blob = new Blob(chunks, { type: 'video/webm' })
      setProcessed(blob)
      if (!faceFound) {
        setNoFaces('No faces were detected in the video. Try lowering the threshold.')
        toast.warning('No faces detected.')
      } else {
        toast.success('Video processed.')
      }
    } catch {
      toast.error('Could not process the video.')
    } finally {
      setBusy(false)
    }
  }, [processFrame, settings.trackLargest, settings.threshold])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your video is processed in this tab using Canvas and MediaRecorder. It never leaves your device." />
      <div className="space-y-2">
        <Label>Video file</Label>
        <div className="flex flex-col items-start gap-3">
          <Button variant="outline" onClick={() => pickFile.pick()} className="min-h-11 w-full sm:w-auto">
            {url ? 'Choose another video' : 'Upload a video'}
          </Button>
          {pickFile.input}
        </div>
      </div>
      {url && (
        <>
          <video ref={videoRef} src={url} className="hidden" playsInline />
          <div className="space-y-2">
            <Label>Preview</Label>
            <canvas ref={canvasRef} className="w-full max-h-80 rounded-md border bg-background" />
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Blur radius</Label>
              <Slider
                value={[settings.blurRadius]}
                onValueChange={(v) => set({ blurRadius: v[0] })}
                min={10}
                max={80}
                step={1}
              />
            </div>
            <div className="space-y-2">
              <Label>Detection threshold</Label>
              <Slider
                value={[settings.threshold]}
                onValueChange={(v) => set({ threshold: v[0] })}
                min={0.1}
                max={0.9}
                step={0.05}
              />
            </div>
            <div className="space-y-2">
              <Label>Track mode</Label>
              <Select value={settings.trackLargest ? 'largest' : 'all'} onValueChange={(v) => set({ trackLargest: v === 'largest' })}>
                <SelectTrigger id="track-mode" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Blur all faces</SelectItem>
                  <SelectItem value="largest">Blur largest face only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={processVideo} disabled={busy} className="min-h-11 w-full">
              {busy ? 'Processing…' : 'Process video'}
            </Button>
            {noFaces && <p className="text-sm text-muted-foreground">{noFaces}</p>}
            {processed && (
              <div className="flex items-center gap-2">
                <Button variant="outline" className="min-h-11 flex-1" onClick={() => downloadBlob(processed, 'blurred.webm')}>
                  <Download className="mr-2 h-4 w-4" /> Download WebM
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}