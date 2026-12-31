'use client'

// Subtitle Word Pulse — overlays word-by-word highlights from an SRT file
// onto a video using a canvas, then records the result with MediaRecorder.
// All processing stays on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { color: '#ff3b30', strength: 1.4, fontSize: 28 }

interface Cue {
  start: number
  end: number
  text: string
}

function parseSrt(text: string): Cue[] {
  const blocks = text.trim().split(/\n\s*\n/)
  const cues: Cue[] = []
  for (const block of blocks) {
    const lines = block.split('\n')
    const timeMatch = lines.find((l) => l.includes('-->'))
    if (!timeMatch) continue
    const [start, end] = timeMatch.split('-->').map((s) => {
      const parts = s.trim().split(':')
      const h = Number(parts[0]) || 0
      const m = Number(parts[1]) || 0
      const sec = Number(parts[2]?.replace(',', '.')) || 0
      return h * 3600 + m * 60 + sec
    })
    const text = lines.slice(lines.indexOf(timeMatch) + 1).join(' ').trim()
    if (text) cues.push({ start, end, text })
  }
  return cues.sort((a, b) => a.start - b.start)
}

export function VideoSubtitleWordPulseTool() {
  const [settings, set] = useToolSettings('video-subtitle-word-pulse', DEFAULTS)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoName, setVideoName] = useState('')
  const [videoSize, setVideoSize] = useState(0)
  const [srts, setSrts] = useState('')
  const [cues, setCues] = useState<Cue[]>([])
  const [recording, setRecording] = useState(false)
  const [recorded, setRecorded] = useState<{ name: string; blob: Blob } | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const drawFrame = useCallback(() => {
    const frame = () => {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const t = video.currentTime
      const active = cues.find((c) => t >= c.start && t < c.end)
      if (active) {
        const words = active.text.split(/\s+/)
        const wordDur = (active.end - active.start) / words.length
        const idx = Math.min(Math.floor((t - active.start) / wordDur), words.length - 1)
        const word = words[idx]
        ctx.font = `bold ${settings.fontSize}px sans-serif`
        const metrics = ctx.measureText(word)
        const w = metrics.width + 20
        const h = settings.fontSize + 16
        const x = (canvas.width - w) / 2
        const y = canvas.height - h - 40
        const pulse = 1 + (settings.strength - 1) * Math.abs(Math.sin((t - active.start) * Math.PI / wordDur))
        ctx.save()
        ctx.globalAlpha = 0.85
        ctx.fillStyle = settings.color
        ctx.beginPath()
        ctx.roundRect(x - (w * (pulse - 1)) / 2, y - (h * (pulse - 1)) / 2, w * pulse, h * pulse, 12)
        ctx.fill()
        ctx.restore()
        ctx.fillStyle = '#ffffff'
        ctx.font = `bold ${settings.fontSize * pulse}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(word, canvas.width / 2, y + h / 2)
      }
      rafRef.current = requestAnimationFrame(frame)
    }
    frame()
  }, [cues, settings])

  const startPreview = useCallback(() => {
    if (!videoRef.current) return
    videoRef.current.play()
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(drawFrame)
  }, [drawFrame])

  const handleVideo = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
    setVideoName(file.name)
    setVideoSize(file.size)
    setRecorded(null)
    setCues([])
    toast.success('Video loaded.')
  }, [])

  const handleSrt = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result)
      const parsed = parseSrt(text)
      if (!parsed.length) {
        toast.error('No valid subtitle cues found in the SRT file.')
        return
      }
      setSrts(text)
      setCues(parsed)
      toast.success(`Loaded ${parsed.length} cues.`)
    }
    reader.readAsText(file)
  }, [])

  const startRecording = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const stream = canvas.captureStream(30)
    const videoStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.()
    if (videoStream) {
      videoStream.getAudioTracks().forEach((t) => stream.addTrack(t))
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
    const recorder = new MediaRecorder(stream, { mimeType: mime })
    chunksRef.current = []
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime })
      setRecorded({ name: `${videoName.replace(/\.[^.]+$/, '')}-word-pulse.webm`, blob })
      setRecording(false)
      toast.success('Recording complete.')
    }
    mediaRecorderRef.current = recorder
    recorder.start()
    setRecording(true)
    video.play()
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(drawFrame)
  }, [videoName, drawFrame])

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    cancelAnimationFrame(rafRef.current)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your video and subtitles are processed entirely in this tab — nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <DropZone onFiles={handleVideo} title="Video file" hint="MP4, WebM — stays on this device" accept="video/*" multiple={false} />
        <DropZone onFiles={handleSrt} title="SRT subtitle file" hint="Timed cues for word highlighting" accept=".srt,text/plain" multiple={false} />
      </div>
      {videoUrl && (
        <div className="space-y-3">
          <video ref={videoRef} src={videoUrl} controls className="w-full rounded-lg border bg-black" />
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={startPreview} className="min-h-11">Preview overlay</Button>
            {!recording ? (
              <Button onClick={startRecording} disabled={!cues.length} className="min-h-11">
                Record video
              </Button>
            ) : (
              <Button onClick={stopRecording} variant="destructive" className="min-h-11">Stop recording</Button>
            )}
            {!cues.length && <span className="text-sm text-muted-foreground">Load an SRT to enable recording.</span>}
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="word-color">Highlight color</Label>
          <Input id="word-color" type="color" value={settings.color} onChange={(e) => set({ color: e.target.value })} className="min-h-11 h-11 w-full" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pulse-strength">Pulse strength</Label>
          <Slider id="pulse-strength" min={1} max={2} step={0.1} value={[settings.strength]} onValueChange={(v) => set({ strength: v[0] })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="font-size">Font size</Label>
          <Select value={String(settings.fontSize)} onValueChange={(v) => set({ fontSize: Number(v) })}>
            <SelectTrigger id="font-size" className="min-h-11 w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[18, 22, 26, 30, 34, 40].map((s) => (
                <SelectItem key={s} value={String(s)}>{s}px</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {recorded && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-md border p-3">
            <span className="flex-1 truncate text-sm">{recorded.name} ({formatBytes(recorded.blob.size)})</span>
            <DownloadAllButton files={[{ name: recorded.name, blob: recorded.blob }]} archiveName="word-pulse.zip" />
          </div>
        </div>
      )}
    </div>
  )
}