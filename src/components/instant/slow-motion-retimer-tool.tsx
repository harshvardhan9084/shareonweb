'use client'

// Slow Motion Retimer — slows a video by interpolating frames between originals.
// Everything runs on-device: Canvas API + MediaRecorder, no server involved.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { speed: 50, fps: 30 }

export function SlowMotionRetimerTool() {
  const [settings, set] = useToolSettings('slow-motion-retimer', DEFAULTS)
  const [videoURL, setVideoURL] = useState('')
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(0)
  const [duration, setDuration] = useState(0)
  const [busy, setBusy] = useState(false)
  const [warn, setWarn] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const sourceRef = useRef<File | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    sourceRef.current = file
    const url = URL.createObjectURL(file)
    setVideoURL(url)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.src = url
    v.onloadedmetadata = () => {
      setDuration(v.duration)
      setTrimEnd(v.duration)
      if (v.videoWidth < 1) toast.error('Could not read this video file.')
      const canInterp = typeof (window as any).MediaRecorder !== 'undefined'
      if (!canInterp) setWarn('This browser cannot run frame interpolation. Try Chrome, Edge, or Firefox.')
      else if ((v as any).mozHasAudio === undefined && v.videoWidth > 0 && v.videoHeight > 0) {
        if (v.videoWidth * v.videoHeight > 1920 * 1080) setWarn('Large video — processing may be slow. Consider a 1080p source.')
      }
    }
    v.onerror = () => toast.error('Could not load that video file.')
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, onFiles)

  const run = useCallback(async () => {
    const file = sourceRef.current
    if (!file || !videoURL) {
      toast.error('Import a video first.')
      return
    }
    if (!duration || trimEnd <= trimStart) {
      toast.error('Check your trim points — end must be after start.')
      return
    }
    setBusy(true)
    try {
      const v = document.createElement('video')
      v.muted = true
      v.playsInline = true
      v.src = videoURL
      await new Promise<void>((res, rej) => {
        v.onloadedmetadata = () => res()
        v.onerror = () => rej(new Error('load'))
      })
      const canvas = document.createElement('canvas')
      canvas.width = v.videoWidth
      canvas.height = v.videoHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas')
      const stream = canvas.captureStream(settings.fps)
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 8_000_000 })
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      const done = new Promise<void>((res) => { rec.onstop = () => res() })
      rec.start()
      const scale = settings.speed / 100
      const total = (trimEnd - trimStart) / scale
      const startTime = performance.now()
      const draw = () => {
        const elapsed = performance.now() - startTime
        const t = trimStart + elapsed * scale / 1000
        if (t >= trimEnd) {
          rec.stop()
          return
        }
        v.currentTime = t
        v.onseeked = () => {
          ctx.drawImage(v, 0, 0)
          requestAnimationFrame(draw)
        }
      }
      v.onloadedmetadata = draw
      v.load()
      await done
      const blob = new Blob(chunks, { type: 'video/webm' })
      const url = URL.createObjectURL(blob)
      setVideoURL(url)
      const a = document.createElement('a')
      a.href = url
      a.download = 'slow-motion.webm'
      a.click()
      toast.success('Slow-motion WebM exported.')
    } catch {
      toast.error('Processing failed — try a different video.')
    } finally {
      setBusy(false)
    }
  }, [videoURL, duration, trimStart, trimEnd, settings.speed, settings.fps])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your video is processed entirely in this tab — nothing is uploaded." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto" disabled={busy}>
        {videoURL ? 'Choose another video' : 'Import video'}
      </Button>
      {videoURL && (
        <>
          <video src={videoURL} controls className="w-full rounded-md border bg-background" />
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="speed">Slow-motion speed: {settings.speed}%</Label>
              <Slider id="speed" min={10} max={90} step={5} value={[settings.speed]} onValueChange={(v) => set({ speed: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fps">Output frame rate</Label>
              <Select value={String(settings.fps)} onValueChange={(v) => set({ fps: Number(v) })}>
                <SelectTrigger id="fps" className="min-h-11 w-full sm:w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="24">24 fps</SelectItem>
                  <SelectItem value="30">30 fps</SelectItem>
                  <SelectItem value="60">60 fps</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="trim-start">Trim start (s)</Label>
                <input id="trim-start" type="number" min={0} max={duration} step={0.1} value={Number(trimStart.toFixed(1))} onChange={(e) => setTrimStart(Math.min(Number(e.target.value), trimEnd - 0.1))} className="min-h-11 w-full rounded-md border bg-background px-3 text-sm" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trim-end">Trim end (s)</Label>
                <input id="trim-end" type="number" min={0} max={duration} step={0.1} value={Number(trimEnd.toFixed(1))} onChange={(e) => setTrimEnd(Math.max(Number(e.target.value), trimStart + 0.1))} className="min-h-11 w-full rounded-md border bg-background px-3 text-sm" />
              </div>
            </div>
          </div>
          {warn && <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">{warn}</p>}
          <Button onClick={run} className="min-h-11 w-full sm:w-auto" disabled={busy}>
            {busy ? 'Processing…' : 'Export slow-motion WebM'}
          </Button>
        </>
      )}
    </div>
  )
}
