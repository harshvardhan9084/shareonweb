'use client'

// Freeze Frame Maker — capture a frame from a video, overlay a caption,
// and export it as a PNG or a looping MP4. All processing uses the Canvas
// API and MediaRecorder in this tab; nothing is sent to a server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  caption: 'Your moment here',
  fontSize: 40,
  barColor: '#000000',
  duration: 3,
}

export function VideoFrameFreezeFrameTool() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoURL, setVideoURL] = useState<string>('')
  const [fileName, setFileName] = useState<string>('video')
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [captured, setCaptured] = useState<string>('')
  const [settings, set] = useToolSettings('video-frame-freeze-frame', DEFAULTS)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file.')
      return
    }
    const url = URL.createObjectURL(file)
    setVideoURL(url)
    setFileName(safeFilename(file.name.replace(/\.[^.]+$/, ''), 'video'))
    setTime(0)
    setCaptured('')
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, onFiles)

  const onLoadedMetadata = useCallback(() => {
    const v = videoRef.current
    if (v) setDuration(v.duration)
  }, [])

  const onTimeUpdate = useCallback(() => {
    const v = videoRef.current
    if (v) setTime(v.currentTime)
  }, [])

  const captureFrame = useCallback(() => {
    const v = videoRef.current
    if (!v || !v.videoWidth) {
      toast.error('Load a video first.')
      return
    }
    const target = Math.min(Math.max(time, 0), v.duration - 0.001)
    v.currentTime = target
    v.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = v.videoWidth
      canvas.height = v.videoHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
      const text = settings.caption.trim()
      if (text) {
        const words = text.split(/\s+/)
        const lines: string[] = []
        let line = ''
        ctx.font = `bold ${settings.fontSize}px sans-serif`
        for (const word of words) {
          const test = line ? line + ' ' + word : word
          if (ctx.measureText(test).width > canvas.width * 0.9 && line) {
            lines.push(line)
            line = word
          } else {
            line = test
          }
          if (lines.length === 2) break
        }
        if (line && lines.length < 2) lines.push(line)
        const lineHeight = settings.fontSize * 1.2
        const barHeight = lines.length * lineHeight + 24
        const barY = canvas.height - barHeight
        ctx.fillStyle = settings.barColor
        ctx.globalAlpha = 0.7
        ctx.fillRect(0, barY, canvas.width, barHeight)
        ctx.globalAlpha = 1
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        lines.forEach((l, i) => {
          ctx.fillText(l, canvas.width / 2, barY + 12 + i * lineHeight + lineHeight / 2)
        })
      }
      setCaptured(canvas.toDataURL('image/png'))
      v.onseeked = null
    }
  }, [time, settings.caption, settings.fontSize, settings.barColor])

  const downloadPNG = useCallback(() => {
    if (!captured) {
      toast.error('Capture a frame first.')
      return
    }
    const a = document.createElement('a')
    a.href = captured
    a.download = `${safeFilename(fileName)}-frame.png`
    a.click()
  }, [captured, fileName])

  const downloadMP4 = useCallback(async () => {
    if (!captured) {
      toast.error('Capture a frame first.')
      return
    }
    const img = new Image()
    img.src = captured
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const stream = canvas.captureStream(30)
    const mime = 'video/mp4'
    const recorder = new MediaRecorder(stream, { mimeType: mime })
    const chunks: BlobPart[] = []
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime })
      downloadBlob(blob, `${safeFilename(fileName)}-freeze.mp4`)
    }
    recorder.start()
    setTimeout(() => recorder.stop(), settings.duration * 1000)
  }, [captured, fileName, settings.duration])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is processed in this tab with the Canvas API and MediaRecorder — nothing is uploaded." />
      {input}
      {!videoURL && (
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          Upload Video
        </Button>
      )}
      {videoURL && (
        <>
          <video
            ref={videoRef}
            src={videoURL}
            controls
            className="w-full rounded-md border border-border"
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
          />
          <div className="space-y-2">
            <Label htmlFor="time">Timestamp ({time.toFixed(1)}s)</Label>
            <Slider
              id="time"
              min={0}
              max={Math.max(duration, 0.1)}
              step={0.1}
              value={[time]}
              onValueChange={([v]) => {
                setTime(v)
                if (videoRef.current) videoRef.current.currentTime = v
              }}
              className="py-2"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="caption">Caption</Label>
            <Input
              id="caption"
              value={settings.caption}
              onChange={(e) => set({ caption: e.target.value })}
              className="min-h-11"
              placeholder="Add a caption…"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="font">Font size ({settings.fontSize}px)</Label>
            <Slider
              id="font"
              min={16}
              max={80}
              step={2}
              value={[settings.fontSize]}
              onValueChange={([v]) => set({ fontSize: v })}
              className="py-2"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bar">Bar color</Label>
            <div className="flex items-center gap-2">
              <Input
                id="bar"
                type="color"
                value={settings.barColor}
                onChange={(e) => set({ barColor: e.target.value })}
                className="h-11 w-16 p-1"
              />
              <Input
                value={settings.barColor}
                onChange={(e) => set({ barColor: e.target.value })}
                className="min-h-11 flex-1"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="duration">MP4 loop duration ({settings.duration}s)</Label>
            <Select
              value={String(settings.duration)}
              onValueChange={(v) => set({ duration: Number(v) })}
            >
              <SelectTrigger id="duration" className="min-h-11 w-full sm:w-40">
                <span>{settings.duration}s</span>
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d}s
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={captureFrame} className="min-h-11">
              Capture Frame
            </Button>
            <Button variant="outline" onClick={downloadPNG} disabled={!captured} className="min-h-11">
              Download PNG
            </Button>
            <Button variant="outline" onClick={downloadMP4} disabled={!captured} className="min-h-11">
              Download MP4
            </Button>
            <Button variant="ghost" onClick={() => {
              setVideoURL('')
              setCaptured('')
              setTime(0)
              setDuration(0)
            }} className="min-h-11">
              Reset
            </Button>
          </div>
          {captured && (
            <div className="space-y-2">
              <Label>Preview</Label>
              <img src={captured} alt="Captured frame with caption" className="w-full rounded-md border border-border" />
            </div>
          )}
        </>
      )}
    </div>
  )
}