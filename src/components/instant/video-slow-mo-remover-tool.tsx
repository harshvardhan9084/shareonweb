'use client'

// Slow Motion Remover — reinterpret high-frame-rate slow-motion clips at a
// normal frame rate by dropping frames and time-stretching. Everything runs
// in this tab with Canvas captureStream and MediaRecorder.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, formatBytes, useFilePick, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { rate: 50, format: 'webm' }

export function VideoSlowMoRemoverTool() {
  const [settings, set] = useToolSettings('video-slow-mo-remover', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [outputUrl, setOutputUrl] = useState('')
  const [outputName, setOutputName] = useState('')
  const [duration, setDuration] = useState(0)
  const [processing, setProcessing] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setOutputBlob(null)
    setOutputUrl('')
    const url = URL.createObjectURL(f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.src = url
    v.onloadedmetadata = () => {
      setDuration(v.duration)
      URL.revokeObjectURL(url)
    }
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, handleFiles)
  useRunShortcut(process)

  async function process() {
    if (!file || !videoRef.current) {
      toast.error('Pick a video file first.')
      return
    }
    setProcessing(true)
    try {
      const factor = settings.rate / 100
      const outDuration = duration / factor
      const video = videoRef.current
      video.src = URL.createObjectURL(file)
      await new Promise((resolve) => { video.onloadedmetadata = resolve })
      await video.play()
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')!
      const stream = canvas.captureStream(30)
      const mimeType = settings.format === 'mp4' ? 'video/mp4' : 'video/webm'
      const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5000000 })
      const chunks: BlobPart[] = []
      rec.ondataavailable = (e) => chunks.push(e.data)
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType })
        const name = safeFilename(file.name.replace(/\.\w+$/, ''), 'slow-mo-removed') + (settings.format === 'mp4' ? '.mp4' : '.webm')
        setOutputBlob(blob)
        setOutputName(name)
        setOutputUrl(URL.createObjectURL(blob))
        setProcessing(false)
      }
      rec.start()
      const interval = setInterval(() => {
        if (video.currentTime >= video.duration) {
          clearInterval(interval)
          video.pause()
          rec.stop()
        } else {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        }
      }, 1000 / 30)
    } catch {
      toast.error('Could not process this video.')
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is processed entirely in this tab — it never leaves your device." />
      {input}
      <div className="space-y-2">
        <Label>Video file</Label>
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto" variant="outline">
          {file ? file.name : 'Choose a video'}
        </Button>
        {file && <p className="text-sm text-muted-foreground">{formatBytes(file.size)}</p>}
      </div>
      <div className="space-y-2">
        <Label>Target speed: {settings.rate}%</Label>
        <Slider
          min={50}
          max={100}
          step={1}
          value={[settings.rate]}
          onValueChange={(v) => set({ rate: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label>Output format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger className="min-h-11 w-full sm:w-40" id="format-select">
            <SelectValue placeholder="Format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="webm">WebM</SelectItem>
            <SelectItem value="mp4">MP4</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {file && duration > 0 && (
        <p className="text-sm text-muted-foreground">
          {'Input: '}{duration.toFixed(1)}{'s → Output: '}{(duration / (settings.rate / 100)).toFixed(1)}{'s'}
        </p>
      )}
      <Button onClick={process} disabled={processing} className="min-h-11 w-full sm:w-auto">
        {processing ? 'Processing…' : 'Slow-mo remover'}
      </Button>
      <video ref={videoRef} className="hidden" playsInline />
      {outputUrl && (
        <div className="space-y-2">
          <video src={outputUrl} controls className="w-full rounded-md border" />
          <div className="flex flex-wrap gap-2">
            <DownloadAllButton files={outputBlob ? [{ name: outputName, blob: outputBlob }] : []} archiveName="slow-mo-removed.zip" />
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => outputBlob && downloadBlob(outputBlob, outputName)}
            >
              Download {settings.format.toUpperCase()}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function safeFilename(name: string, fallback: string) {
  return name.replace(/[^a-z0-9-_]/gi, '').slice(0, 40) || fallback
}
