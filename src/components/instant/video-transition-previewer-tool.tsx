'use client'

// Video Transition Previewer — upload two short clips, pick a transition,
// tune duration and easing, preview on a canvas, and export as WebM.
// All rendering and encoding happens locally with Canvas + MediaRecorder.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Play, Pause, RotateCcw, Download } from 'lucide-react'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  transition: 'crossfade',
  duration: 0.8,
  easing: 'ease-in-out',
}

const TRANSITIONS = [
  { value: 'crossfade', label: 'Crossfade' },
  { value: 'slide', label: 'Slide' },
  { value: 'wipe', label: 'Wipe' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'spin', label: 'Spin' },
]

const EASINGS = [
  { value: 'linear', label: 'Linear' },
  { value: 'ease-in', label: 'Ease In' },
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease-in-out', label: 'Ease In Out' },
]

const DEMO_CLIPS = [
  { name: 'Demo clip 1', url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
  { name: 'Demo clip 2', url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
]

function ease(t: number, easing: string): number {
  switch (easing) {
    case 'linear': return t
    case 'ease-in': return t * t
    case 'ease-out': return 1 - (1 - t) * (1 - t)
    case 'ease-in-out': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    default: return t
  }
}

export function VideoTransitionPreviewerTool() {
  const [settings, set] = useToolSettings('video-transition-previewer', DEFAULTS)
  const [clipA, setClipA] = useState<string | null>(null)
  const [clipB, setClipB] = useState<string | null>(null)
  const [clipAName, setClipAName] = useState('')
  const [clipBName, setClipBName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [exporting, setExporting] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const videoARef = useRef<HTMLVideoElement>(null)
  const videoBRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const rafRef = useRef<number>(0)
  const startTimeRef = useRef(0)
  const recordingRef = useRef(false)
  const recordedChunksRef = useRef<Blob[]>([])

  const handleFilesA = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setClipA(url)
    setClipAName(file.name)
    setCurrentTime(0)
    setIsPlaying(false)
  }, [])

  const handleFilesB = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setClipB(url)
    setClipBName(file.name)
    setCurrentTime(0)
    setIsPlaying(false)
  }, [])

  const { pick: pickA, input: inputA } = useFilePick('video/*', false, false, handleFilesA)
  const { pick: pickB, input: inputB } = useFilePick('video/*', false, false, handleFilesB)

  const loadDemo = useCallback((which: 'A' | 'B') => {
    const clip = DEMO_CLIPS[which === 'A' ? 0 : 1]
    if (which === 'A') {
      setClipA(clip.url)
      setClipAName(clip.name)
    } else {
      setClipB(clip.url)
      setClipBName(clip.name)
    }
    setCurrentTime(0)
    setIsPlaying(false)
  }, [])

  const drawFrame = useCallback((time: number) => {
    const canvas = canvasRef.current
    const vA = videoARef.current
    const vB = videoBRef.current
    if (!canvas || !vA || !vB) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const totalDuration = Math.min(vA.duration, vB.duration)
    const transDur = settings.duration
    const clipDur = totalDuration - transDur
    if (clipDur <= 0) return

    const t = Math.min(time / clipDur, 1)
    const transStart = clipDur
    const transT = Math.max(0, Math.min((time - transStart) / transDur, 1))
    const eased = ease(transT, settings.easing)

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (time < transStart) {
      ctx.drawImage(vA, 0, 0, canvas.width, canvas.height)
    } else {
      const w = canvas.width
      const h = canvas.height

      switch (settings.transition) {
        case 'crossfade':
          ctx.drawImage(vA, 0, 0, w, h)
          ctx.globalAlpha = eased
          ctx.drawImage(vB, 0, 0, w, h)
          ctx.globalAlpha = 1
          break
        case 'slide':
          ctx.drawImage(vA, 0, 0, w, h)
          ctx.drawImage(vB, -w * (1 - eased), 0, w, h)
          break
        case 'wipe':
          ctx.drawImage(vA, 0, 0, w, h)
          ctx.save()
          ctx.beginPath()
          ctx.rect(0, 0, w * eased, h)
          ctx.clip()
          ctx.drawImage(vB, 0, 0, w, h)
          ctx.restore()
          break
        case 'zoom':
          const scaleA = 1 - 0.3 * eased
          const scaleB = 0.7 + 0.3 * eased
          ctx.save()
          ctx.translate(w / 2, h / 2)
          ctx.scale(scaleA, scaleA)
          ctx.translate(-w / 2, -h / 2)
          ctx.drawImage(vA, 0, 0, w, h)
          ctx.restore()
          ctx.save()
          ctx.translate(w / 2, h / 2)
          ctx.scale(scaleB, scaleB)
          ctx.translate(-w / 2, -h / 2)
          ctx.drawImage(vB, 0, 0, w, h)
          ctx.restore()
          break
        case 'spin':
          ctx.drawImage(vA, 0, 0, w, h)
          ctx.save()
          ctx.translate(w / 2, h / 2)
          ctx.rotate(eased * Math.PI * 2)
          ctx.translate(-w / 2, -h / 2)
          ctx.drawImage(vB, 0, 0, w, h)
          ctx.restore()
          break
      }
    }
  }, [settings])

  const startRecording = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const stream = canvas.captureStream(30)
    const mimeType = 'video/webm;codecs=vp9'
    const recorder = MediaRecorder.isTypeSupported(mimeType)
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream)
    recordedChunksRef.current = []
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' })
      downloadBlob(blob, 'transition-preview.webm')
      setExporting(false)
    }
    mediaRecorderRef.current = recorder
    recorder.start()
    recordingRef.current = true
  }, [])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    recordingRef.current = false
  }, [])

  const play = useCallback(() => {
    const vA = videoARef.current
    const vB = videoBRef.current
    if (!vA || !vB) return
    if (!clipA || !clipB) {
      toast.error('Load both clips first.')
      return
    }
    if (vA.readyState < 2 || vB.readyState < 2) {
      toast.error('Clips are still loading. Try again in a moment.')
      return
    }
    const totalDuration = Math.min(vA.duration, vB.duration)
    const transDur = settings.duration
    const clipDur = totalDuration - transDur
    if (clipDur <= 0) {
      toast.error('Transition duration is longer than the clips.')
      return
    }
    vA.currentTime = 0
    vB.currentTime = 0
    startTimeRef.current = performance.now()
    setIsPlaying(true)
    if (exporting) startRecording()
  }, [clipA, clipB, settings.duration, exporting, startRecording])

  const pause = useCallback(() => {
    setIsPlaying(false)
    if (recordingRef.current) stopRecording()
  }, [stopRecording])

  const restart = useCallback(() => {
    setCurrentTime(0)
    setIsPlaying(false)
  }, [])

  useEffect(() => {
    if (!isPlaying) return
    let lastTime = 0
    const tick = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000
      setCurrentTime(elapsed)
      lastTime = elapsed
      const vA = videoARef.current
      const vB = videoBRef.current
      if (vA && vB) {
        const totalDuration = Math.min(vA.duration, vB.duration)
        if (elapsed >= totalDuration) {
          setIsPlaying(false)
          if (recordingRef.current) stopRecording()
          return
        }
        vA.currentTime = Math.min(elapsed, vA.duration - 0.01)
        vB.currentTime = Math.min(Math.max(0, elapsed - settings.duration), vB.duration - 0.01)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [isPlaying, settings.duration, stopRecording])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const draw = () => drawFrame(currentTime)
    draw()
    const interval = setInterval(draw, 33)
    return () => clearInterval(interval)
  }, [currentTime, drawFrame])

  useEffect(() => {
    const vA = videoARef.current
    const vB = videoBRef.current
    const onLoad = () => setCurrentTime(0)
    if (vA) vA.addEventListener('loadedmetadata', onLoad)
    if (vB) vB.addEventListener('loadedmetadata', onLoad)
    return () => {
      if (vA) vA.removeEventListener('loadedmetadata', onLoad)
      if (vB) vB.removeEventListener('loadedmetadata', onLoad)
    }
  }, [clipA, clipB])

  const handleExport = useCallback(() => {
    if (!clipA || !clipB) {
      toast.error('Load both clips first.')
      return
    }
    setExporting(true)
    play()
  }, [clipA, clipB, play])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything renders and encodes in this tab. Your clips never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Clip A</Label>
          <div className="flex gap-2">
            <Button onClick={pickA} variant="outline" className="min-h-11 flex-1">Upload A</Button>
            <Button onClick={() => loadDemo('A')} variant="ghost" className="min-h-11">Demo</Button>
          </div>
          {clipAName && <p className="text-xs text-muted-foreground">{clipAName}</p>}
          {inputA}
        </div>
        <div className="space-y-2">
          <Label>Clip B</Label>
          <div className="flex gap-2">
            <Button onClick={pickB} variant="outline" className="min-h-11 flex-1">Upload B</Button>
            <Button onClick={() => loadDemo('B')} variant="ghost" className="min-h-11">Demo</Button>
          </div>
          {clipBName && <p className="text-xs text-muted-foreground">{clipBName}</p>}
          {inputB}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="transition-select">Transition</Label>
          <Select value={settings.transition} onValueChange={(v) => set({ transition: v })}>
            <SelectTrigger id="transition-select" className="min-h-11">
              <span>{TRANSITIONS.find((t) => t.value === settings.transition)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {TRANSITIONS.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="easing-select">Easing</Label>
          <Select value={settings.easing} onValueChange={(v) => set({ easing: v })}>
            <SelectTrigger id="easing-select" className="min-h-11">
              <span>{EASINGS.find((e) => e.value === settings.easing)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {EASINGS.map((e) => (
                <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration-slider">Duration: {settings.duration.toFixed(1)}s</Label>
        <Slider
          id="duration-slider"
          min={0.2}
          max={2}
          step={0.1}
          value={[settings.duration]}
          onValueChange={(v) => set({ duration: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          className="aspect-video w-full rounded-md border border-border bg-background"
          aria-label="Transition preview"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={isPlaying ? pause : play} className="min-h-11">
          {isPlaying ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {isPlaying ? 'Pause' : 'Play'}
        </Button>
        <Button onClick={restart} variant="outline" className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" />
          Restart
        </Button>
        <Button onClick={handleExport} variant="outline" className="min-h-11" disabled={exporting}>
          <Download className="mr-2 h-4 w-4" />
          {exporting ? 'Exporting…' : 'Export WebM'}
        </Button>
      </div>

      <video ref={videoARef} src={clipA ?? undefined} className="hidden" muted playsInline />
      <video ref={videoBRef} src={clipB ?? undefined} className="hidden" muted playsInline />
    </div>
  )
}
