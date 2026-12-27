'use client'

// Frame Grabber Email — grab a single frame or up to 20 spaced frames from a
// video, overlay an email signature, and download or copy the result. All
// pixel work runs on-device via the Canvas API; no uploads, no servers.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DropZone, downloadBlob, DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  format: 'png',
  mode: 'single',
  frameCount: 6,
  showSignature: false,
  sigName: '',
  sigTitle: '',
  sigPhone: '',
}

const MAX_FRAMES = 20

export function VideoFrameGrabEmailTool() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const videoUrlRef = useRef<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [outputs, setOutputs] = useState<{ name: string; blob: Blob }[]>([])
  const [dataUrl, setDataUrl] = useState('')
  const [settings, set] = useToolSettings('video-frame-grab-email', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file.')
      return
    }
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current)
    const url = URL.createObjectURL(file)
    videoUrlRef.current = url
    setVideoFile(file)
    setOutputs([])
    setDataUrl('')
    setCurrentTime(0)
    setDuration(0)
  }, [])

  const drawFrame = useCallback((video: HTMLVideoElement, format: string): Promise<Blob> => {
    const canvas = canvasRef.current!
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(video, 0, 0)
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png'
    return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), mime, 0.92))
  }, [])

  const buildSignature = useCallback((canvas: HTMLCanvasElement, baseHeight: number) => {
    const s = settings
    if (!s.showSignature) return
    const margin = 24
    const lineH = 22
    const lines: string[] = []
    if (s.sigName) lines.push(s.sigName)
    if (s.sigTitle) lines.push(s.sigTitle)
    if (s.sigPhone) lines.push(s.sigPhone)
    if (!lines.length) return
    const extra = lines.length * lineH + margin * 2
    canvas.height = baseHeight + extra
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, baseHeight, canvas.width, extra)
    ctx.fillStyle = '#1a1a1a'
    ctx.font = '16px sans-serif'
    lines.forEach((line, i) => {
      ctx.fillText(line, margin, baseHeight + margin + i * lineH)
    })
  }, [settings])

  const grabSingle = useCallback(() => {
    const video = videoRef.current
    if (!video || !videoFile) {
      toast.error('Load a video first.')
      return
    }
    const canvas = canvasRef.current!
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(video, 0, 0)
    buildSignature(canvas, video.videoHeight)
    const mime = settings.format === 'jpeg' ? 'image/jpeg' : 'image/png'
    canvas.toBlob((blob) => {
      if (!blob) return
      const base = safeFilename(videoFile.name.replace(/\.[^.]+$/, ''), 'frame') + '_' + Math.round(video.currentTime).toString().padStart(4, '0')
      const name = base + '.' + settings.format
      setOutputs([{ name, blob }])
      const reader = new FileReader()
      reader.onload = () => setDataUrl(reader.result as string)
      reader.readAsDataURL(blob)
      toast.success('Frame captured.')
    }, mime, 0.92)
  }, [videoFile, settings, buildSignature])

  const grabBatch = useCallback(() => {
    const video = videoRef.current
    if (!video || !videoFile) {
      toast.error('Load a video first.')
      return
    }
    const count = Math.min(Math.max(settings.frameCount, 2), MAX_FRAMES)
    const canvas = canvasRef.current!
    const cols = 4
    const rows = Math.ceil(count / cols)
    const thumbW = 320
    const thumbH = 180
    canvas.width = cols * thumbW
    canvas.height = rows * thumbH
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#111'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const step = duration / count
    const blobs: Blob[] = []
    let done = 0
    for (let i = 0; i < count; i++) {
      const t = i * step
      video.currentTime = t
      video.onseeked = () => {
        const col = done % cols
        const row = Math.floor(done / cols)
        ctx.drawImage(video, col * thumbW, row * thumbH, thumbW, thumbH)
        done++
        if (done === count) {
          const mime = settings.format === 'jpeg' ? 'image/jpeg' : 'image/png'
          canvas.toBlob((blob) => {
            if (!blob) return
            const base = safeFilename(videoFile.name.replace(/\.[^.]+$/, ''), 'contact-sheet') + '_' + count
            const name = base + '.' + settings.format
            setOutputs([{ name, blob }])
            const reader = new FileReader()
            reader.onload = () => setDataUrl(reader.result as string)
            reader.readAsDataURL(blob)
            toast.success('Contact sheet ready.')
          }, mime, 0.92)
        }
      }
    }
    video.currentTime = 0
  }, [videoFile, settings, duration])

  const handleCopy = useCallback(async () => {
    if (dataUrl) {
      const ok = await copyWithFeedback(dataUrl)
      if (ok) toast.success('Image data URL copied.')
    } else {
      toast.error('Generate an image first.')
    }
  }, [dataUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All video decoding and frame capture happens in this tab. Your video never leaves this device." />
      <DropZone onFiles={handleFiles} title="Drop a video here" hint="MP4, WebM, or MOV — processed locally" accept="video/*" multiple={false} />
      {videoFile && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-3">
            <video ref={videoRef} src={videoUrlRef.current!} controls className="w-full rounded-md" onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)} onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)} />
            <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
              <span>{videoFile.name}</span>
              <span>{Math.round(currentTime)}s / {Math.round(duration)}s</span>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
                <SelectTrigger id="format" className="w-full min-h-11">
                  <span>{settings.format.toUpperCase()}</span>
                </SelectTrigger>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mode">Mode</Label>
              <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
                <SelectTrigger id="mode" className="w-full min-h-11">
                  <span>{settings.mode === 'single' ? 'Single frame' : 'Batch contact sheet'}</span>
                </SelectTrigger>
              </Select>
            </div>
          </div>
          {settings.mode === 'batch' && (
            <div className="space-y-2">
              <Label htmlFor="frameCount">Frames ({settings.frameCount})</Label>
              <Input id="frameCount" type="range" min={2} max={MAX_FRAMES} value={settings.frameCount} onChange={(e) => set({ frameCount: Number(e.target.value) })} className="min-h-11" />
            </div>
          )}
          <div className="flex items-center gap-2">
            <Switch id="showSignature" checked={settings.showSignature} onCheckedChange={(v) => set({ showSignature: v })} />
            <Label htmlFor="showSignature">Add email signature</Label>
          </div>
          {settings.showSignature && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="sigName">Name</Label>
                <Input id="sigName" value={settings.sigName} onChange={(e) => set({ sigName: e.target.value })} placeholder="Jane Doe" className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sigTitle">Title</Label>
                <Input id="sigTitle" value={settings.sigTitle} onChange={(e) => set({ sigTitle: e.target.value })} placeholder="Product Manager" className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sigPhone">Phone</Label>
                <Input id="sigPhone" value={settings.sigPhone} onChange={(e) => set({ sigPhone: e.target.value })} placeholder="+1 555-0100" className="min-h-11" />
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={settings.mode === 'single' ? grabSingle : grabBatch} className="min-h-11">
              {settings.mode === 'single' ? 'Grab frame' : 'Build contact sheet'}
            </Button>
            <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy data URL</Button>
            {outputs.length > 0 && (
              <DownloadAllButton files={outputs} archiveName="frames.zip" />
            )}
          </div>
          {outputs.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Result:</p>
              <div className="flex items-center gap-2">
                <img src={dataUrl} alt="Captured frame" className="max-h-64 rounded-md border" />
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => downloadBlob(outputs[0].blob, outputs[0].name)}>Download</Button>
              </div>
            </div>
          )}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
