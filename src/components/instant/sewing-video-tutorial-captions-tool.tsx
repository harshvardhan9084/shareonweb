'use client'

// Sewing Video Tutorial Captions — reads a sewing tutorial video on-device,
// detects step boundaries via audio silence and scene changes, and shows live
// captions with timecodes. All processing uses the browser's video element and
// Canvas API; nothing leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'live' as 'live' | 'step' }

interface Step { start: number; end: number; label: string }

const STEP_LABELS = ['Cutting', 'Pinning', 'Stitching', 'Pressing']

function formatTimecode(s: number) {
  const ms = Math.floor((s % 1) * 1000)
  const sec = Math.floor(s) % 60
  const min = Math.floor(s / 60) % 60
  const hr = Math.floor(s / 3600)
  return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

export function SewingVideoTutorialCaptionsTool() {
  const [settings, set] = useToolSettings('sewing-video-tutorial-captions', DEFAULTS)
  const [videoUrl, setVideoUrl] = useState('')
  const [videoName, setVideoName] = useState('')
  const [videoSize, setVideoSize] = useState(0)
  const [steps, setSteps] = useState<Step[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [processing, setProcessing] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileRef = useRef<File | null>(null)

  const { pick, input } = useFilePick('video/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    fileRef.current = file
    setVideoName(file.name)
    setVideoSize(file.size)
    setVideoUrl(URL.createObjectURL(file))
    setSteps([])
    setCurrentStep(0)
  })

  const analyze = useCallback(() => {
    const video = videoRef.current
    if (!video) { toast.error('Upload a video first.'); return }
    if (!fileRef.current) { toast.error('No video file available.'); return }
    setProcessing(true)
    const file = fileRef.current
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
    file.arrayBuffer().then((buf) => audioCtx.decodeAudioData(buf)).then((audioBuf) => {
      const channel = audioBuf.getChannelData(0)
      const sampleRate = audioBuf.sampleRate
      const windowSize = Math.floor(sampleRate * 0.5)
      const silenceThreshold = 0.01
      const pauses: number[] = []
      for (let i = 0; i < channel.length - windowSize; i += windowSize) {
        let sum = 0
        for (let j = 0; j < windowSize; j += 100) sum += Math.abs(channel[i + j])
        const avg = sum / (windowSize / 100)
        if (avg < silenceThreshold) pauses.push(i / sampleRate)
      }
      const video = videoRef.current
      if (!video) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const duration = video.duration
      const sceneBreaks: number[] = []
      let prevData: Uint8ClampedArray | null = null
      const sampleEvery = 0.5
      const doLoop = async () => {
        for (let t = 0; t < duration; t += sampleEvery) {
          video.currentTime = t
          await new Promise<void>((resolve) => { video.onseeked = () => resolve(); setTimeout(resolve, 50) })
          ctx.drawImage(video, 0, 0, 64, 36)
          const data = ctx.getImageData(0, 0, 64, 36).data
          if (prevData) {
            let diff = 0
            for (let i = 0; i < data.length; i += 16) {
              diff += Math.abs(data[i] - prevData[i])
            }
            if (diff > 3000) sceneBreaks.push(t)
          }
          prevData = data
        }
        const boundaries = [...new Set([...pauses, ...sceneBreaks])].filter((t) => t > 1 && t < duration - 1).sort((a, b) => a - b)
        const filtered: number[] = []
        for (const b of boundaries) {
          if (filtered.length === 0 || b - filtered[filtered.length - 1] > 3) filtered.push(b)
        }
        const segs: Step[] = []
        let start = 0
        for (let i = 0; i < filtered.length; i++) {
          const end = filtered[i]
          if (end - start > 2) segs.push({ start, end, label: STEP_LABELS[segs.length % STEP_LABELS.length] })
          start = end
        }
        if (duration - start > 2) segs.push({ start, end: duration, label: STEP_LABELS[segs.length % STEP_LABELS.length] })
        if (segs.length === 0) segs.push({ start: 0, end: duration, label: 'Full Tutorial' })
        setSteps(segs)
        setCurrentStep(0)
        setProcessing(false)
        toast.success(`Found ${segs.length} steps`)
      }
      doLoop()
    }).catch(() => {
      setProcessing(false)
      toast.error('Could not analyze audio — using scene changes only.')
      const video = videoRef.current
      if (!video) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const duration = video.duration
      const sceneBreaks: number[] = []
      let prevData: Uint8ClampedArray | null = null
      const sampleEvery = 0.5
      const doLoop = async () => {
        for (let t = 0; t < duration; t += sampleEvery) {
          video.currentTime = t
          await new Promise<void>((resolve) => { video.onseeked = () => resolve(); setTimeout(resolve, 50) })
          ctx.drawImage(video, 0, 0, 64, 36)
          const data = ctx.getImageData(0, 0, 64, 36).data
          if (prevData) {
            let diff = 0
            for (let i = 0; i < data.length; i += 16) diff += Math.abs(data[i] - prevData[i])
            if (diff > 3000) sceneBreaks.push(t)
          }
          prevData = data
        }
        const boundaries = sceneBreaks.filter((t) => t > 1 && t < duration - 1).sort((a, b) => a - b)
        const filtered: number[] = []
        for (const b of boundaries) {
          if (filtered.length === 0 || b - filtered[filtered.length - 1] > 3) filtered.push(b)
        }
        const segs: Step[] = []
        let start = 0
        for (let i = 0; i < filtered.length; i++) {
          const end = filtered[i]
          if (end - start > 2) segs.push({ start, end, label: STEP_LABELS[segs.length % STEP_LABELS.length] })
          start = end
        }
        if (duration - start > 2) segs.push({ start, end: duration, label: STEP_LABELS[segs.length % STEP_LABELS.length] })
        if (segs.length === 0) segs.push({ start: 0, end: duration, label: 'Full Tutorial' })
        setSteps(segs)
        setCurrentStep(0)
        setProcessing(false)
        toast.success(`Found ${segs.length} steps (scene only)`)
      }
      doLoop()
    })
  }, [])

  const downloadSrt = useCallback(() => {
    if (steps.length === 0) { toast.error('No captions yet.'); return }
    const srt = steps.map((s, i) => `${i + 1}\n${formatTimecode(s.start)} --> ${formatTimecode(s.end)}\n${s.label}\n`).join('\n')
    downloadBlob(new Blob([srt], { type: 'text/plain' }), 'sewing-captions.srt')
  }, [steps])

  const downloadOutline = useCallback(() => {
    if (steps.length === 0) { toast.error('No outline yet.'); return }
    const outline = steps.map((s, i) => `${i + 1}. ${s.label} (${Math.floor(s.start / 60)}:${String(Math.floor(s.start % 60)).padStart(2, '0')} – ${Math.floor(s.end / 60)}:${String(Math.floor(s.end % 60)).padStart(2, '0')})`).join('\n')
    downloadBlob(new Blob([outline], { type: 'text/plain' }), 'sewing-outline.txt')
  }, [steps])

  const copyOutline = useCallback(() => {
    if (steps.length === 0) { toast.error('No outline yet.'); return }
    const outline = steps.map((s, i) => `${i + 1}. ${s.label} (${Math.floor(s.start / 60)}:${String(Math.floor(s.start % 60)).padStart(2, '0')} – ${Math.floor(s.end / 60)}:${String(Math.floor(s.end % 60)).padStart(2, '0')})`).join('\n')
    copyWithFeedback(outline)
  }, [steps])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onTime = () => setCurrentTime(video.currentTime)
    video.addEventListener('timeupdate', onTime)
    return () => video.removeEventListener('timeupdate', onTime)
  }, [videoUrl])

  // Keep the highlighted step in sync with the playhead. The previous-sync
  // bookkeeping lets this adjust state during render instead of in an effect.
  const [stepSync, setStepSync] = useState<{ t: number; steps: Step[] } | null>(null)
  const matchedStep = steps.findIndex((s) => currentTime >= s.start && currentTime < s.end)
  if (!stepSync || stepSync.t !== currentTime || stepSync.steps !== steps) {
    setStepSync({ t: currentTime, steps })
    if (matchedStep >= 0) setCurrentStep(matchedStep)
  }

  const activeStep = steps[currentStep] || null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The video is decoded locally in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label>Video</Label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={pick} className="min-h-11">Choose video</Button>
          {videoName && (
            <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
              <span className="max-w-40 truncate">{videoName}</span>
              <span className="text-muted-foreground">{formatBytes(videoSize)}</span>
            </div>
          )}
        </div>
        {input}
      </div>
      {videoUrl && (
        <div className="space-y-2">
          <video ref={videoRef} src={videoUrl} controls className="w-full rounded-md border" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={analyze} disabled={processing} className="min-h-11">{processing ? 'Analyzing…' : 'Generate captions'}</Button>
            <TwoStepClear question="Clear the current video and captions?" onErase={() => { setSteps([]); setCurrentStep(0); setVideoUrl(''); setVideoName(''); setVideoSize(0); fileRef.current = null }} />
          </div>
        </div>
      )}
      {steps.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="mode-select">Mode</Label>
              <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'live' | 'step' })}>
                <SelectTrigger id="mode-select" className="min-h-11 w-40">
                  <SelectValue placeholder="Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="live">Live</SelectItem>
                  <SelectItem value="step">Step-by-step</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {settings.mode === 'step' && activeStep && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => { const v = videoRef.current; if (v) v.playbackRate = 0.5 }}>Slow down</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => { const v = videoRef.current; if (v) v.playbackRate = 1 }}>Normal</Button>
              </div>
            )}
          </div>
          <div className="rounded-md border bg-background p-4">
            {settings.mode === 'live' ? (
              <p className="text-lg font-medium">
                {activeStep ? activeStep.label : 'Playing…'}
              </p>
            ) : (
              <div className="space-y-2">
                {steps.map((s, i) => (
                  <div key={i} className={`flex items-center justify-between rounded-md px-3 py-2 ${i === currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    <span className="text-sm font-medium">{i + 1}. {s.label}</span>
                    <span className="text-xs">{Math.floor(s.start / 60)}:{String(Math.floor(s.start % 60)).padStart(2, '0')} – {Math.floor(s.end / 60)}:{String(Math.floor(s.end % 60)).padStart(2, '0')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={downloadSrt}>Download SRT</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadOutline}>Download outline</Button>
            <Button variant="outline" className="min-h-11" onClick={copyOutline}>Copy outline</Button>
          </div>
        </div>
      )}
      <canvas ref={canvasRef} width={64} height={36} className="hidden" />
    </div>
  )
}