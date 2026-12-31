'use client'

// Video Loop One-Second — loads a clip, compares first/last frames to auto-detect
// a seamless loop point, and exports an MP4 loop. All processing happens in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip, useFilePick, formatBytes, localYMD, useRunShortcut } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { matchFrames: 10 }

export function VideoLoopOneshotTool() {
  const [settings, set] = useToolSettings('video-loop-oneshot', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState<string>('')
  const [loopIn, setLoopIn] = useState(0)
  const [loopOut, setLoopOut] = useState(0)
  const [duration, setDuration] = useState(0)
  const [matchScore, setMatchScore] = useState(0)
  const [status, setStatus] = useState('')
  const [exportBlob, setExportBlob] = useState<Blob | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) { toast.error('Pick a video file first.'); return }
    if (!f.type.startsWith('video/')) { toast.error('That file is not a video.'); return }
    setFile(f)
    setVideoUrl(URL.createObjectURL(f))
    setStatus('Loading video…')
    setExportBlob(null)
  }, [])

  const { pick, input } = useFilePick('video/*', false, false, handleFiles)

  const analyze = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) { toast.error('Load a video first.'); return }
    if (!video.duration || !isFinite(video.duration)) { toast.error('Video is still loading — try again in a moment.'); return }

    const totalFrames = Math.floor(video.duration * 30)
    const n = Math.min(settings.matchFrames, 30)
    const step = totalFrames / n
    const grabFrame = (t: number): Promise<ImageData> => new Promise((resolve) => {
      video.currentTime = t
      const onSeek = () => {
        video.removeEventListener('seeked', onSeek)
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(new ImageData(1, 1)); return }
        ctx.drawImage(video, 0, 0)
        resolve(ctx.getImageData(0, 0, canvas.width, canvas.height))
      }
      video.addEventListener('seeked', onSeek)
    })

    const diff = (a: ImageData, b: ImageData) => {
      const d = a.data, e = b.data
      let sum = 0
      for (let i = 0; i < d.length; i += 4) {
        sum += Math.abs(d[i] - e[i]) + Math.abs(d[i+1] - e[i+1]) + Math.abs(d[i+2] - e[i+2])
      }
      return sum / (d.length / 4)
    }

    ;(async () => {
      setStatus('Comparing frames to find the loop point…')
      const firstFrames: ImageData[] = []
      const lastFrames: ImageData[] = []
      for (let i = 0; i < n; i++) {
        firstFrames.push(await grabFrame(i * step))
        lastFrames.push(await grabFrame(video.duration - (n - i) * step))
      }
      let best = 0
      let bestScore = Infinity
      for (let i = 0; i < n; i++) {
        const s = diff(firstFrames[i], lastFrames[n - 1 - i])
        if (s < bestScore) { bestScore = s; best = i }
      }
      const start = Math.max(0, best * step - 0.5)
      const end = Math.min(video.duration, start + 1)
      setLoopIn(start)
      setLoopOut(end)
      setDuration(video.duration)
      setMatchScore(Math.max(0, Math.min(100, 100 - bestScore / 10)))
      setStatus(`Found a loop at ${start.toFixed(2)}s → ${end.toFixed(2)}s (match ${Math.round(Math.max(0, Math.min(100, 100 - bestScore / 10)))}%).`)
    })()
  }, [settings.matchFrames])

  const exportLoop = useCallback(() => {
    const video = videoRef.current
    if (!video) { toast.error('Load a video first.'); return }
    if (loopOut <= loopIn) { toast.error('Loop-out must be after loop-in.'); return }
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) { toast.error('Canvas not supported here.'); return }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const stream = canvas.captureStream(30)
    const mime = 'video/mp4'
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 })
    const chunks: Blob[] = []
    recorder.ondataavailable = (e: BlobEvent) => { if (e.data.size) chunks.push(e.data) }
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime })
      setExportBlob(blob)
      setStatus(`Loop exported (${formatBytes(blob.size)}).`)
    }
    recorder.start()
    const draw = (t: number) => {
      if (t > loopOut) { recorder.stop(); return }
      video.currentTime = t
      video.onseeked = () => {
        ctx.drawImage(video, 0, 0)
        requestAnimationFrame(() => draw(t + 1 / 30))
      }
    }
    draw(loopIn)
  }, [loopIn, loopOut])

  useRunShortcut(analyze)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video is processed entirely in this tab with the browser's media APIs. Nothing is uploaded." />
      {input}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={pick} className="min-h-11 flex-1">Choose video</Button>
        {file && <span className="flex items-center text-sm text-muted-foreground">{file.name} · {formatBytes(file.size)}</span>}
      </div>
      {videoUrl && (
        <video ref={videoRef} src={videoUrl} className="max-h-64 w-full rounded-md border bg-background" controls playsInline />
      )}
      {videoUrl && (
        <div className="space-y-2">
          <Label htmlFor="match-frames">Frames to compare: {settings.matchFrames}</Label>
          <Slider id="match-frames" min={5} max={30} step={1} value={[settings.matchFrames]} onValueChange={(v) => set({ matchFrames: v[0] })} />
          <Button onClick={analyze} className="min-h-11 w-full sm:w-auto">Find loop point</Button>
        </div>
      )}
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
      {duration > 0 && (
        <div className="space-y-2">
          <Label>Loop-in: {loopIn.toFixed(2)}s · Loop-out: {loopOut.toFixed(2)}s</Label>
          <Slider min={0} max={duration} step={0.01} value={[loopIn, loopOut]} onValueChange={(v) => { setLoopIn(v[0]); setLoopOut(v[1]) }} />
          <p className="text-sm text-muted-foreground">Match confidence: {Math.round(matchScore)}%</p>
          <Button onClick={exportLoop} className="min-h-11 w-full sm:w-auto">Export MP4</Button>
        </div>
      )}
      {exportBlob && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <DownloadAllButton files={[{ name: `loop-${localYMD(new Date())}.mp4`, blob: exportBlob }]} archiveName="video-loop.zip" />
          <Button variant="outline" className="min-h-11" onClick={() => downloadBlob(exportBlob, `loop-${localYMD(new Date())}.mp4`)}>Save file</Button>
        </div>
      )}
      <TwoStepClear question="Clear the current video and analysis?" onErase={() => { setFile(null); setVideoUrl(''); setDuration(0); setStatus(''); setExportBlob(null) }} />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}