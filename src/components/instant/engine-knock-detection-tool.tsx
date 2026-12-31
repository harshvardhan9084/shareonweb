'use client'

// Engine Knock Detection — detects knock-like high-frequency bursts (5–10 kHz)
// in recorded or loaded engine audio using the Web Audio API and Canvas.
// All processing happens on-device; no audio leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 50 }

function analyzeKnock(buffer: AudioBuffer): { score: number; status: string; bursts: number[] } {
  const data = buffer.getChannelData(0)
  const sampleRate = buffer.sampleRate
  const fftSize = 2048
  const hop = fftSize / 2
  const frames: number[] = []

  for (let start = 0; start + fftSize <= data.length; start += hop) {
    const frame = data.slice(start, start + fftSize)
    const windowed = frame.map((v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1))))
    const real = windowed.slice()
    const imag = new Float32Array(fftSize)
    // Simple DFT for the 5–10 kHz bins (sufficient for this use case)
    let energy = 0
    for (let k = Math.floor((5000 * fftSize) / sampleRate); k <= Math.floor((10000 * fftSize) / sampleRate); k++) {
      let re = 0
      let im = 0
      for (let n = 0; n < fftSize; n++) {
        const angle = (-2 * Math.PI * k * n) / fftSize
        re += real[n] * Math.cos(angle)
        im += real[n] * Math.sin(angle)
      }
      energy += re * re + im * im
    }
    frames.push(Math.sqrt(energy / fftSize))
  }

  const max = Math.max(...frames, 0.0001)
  const normalized = frames.map((f) => f / max)
  const bursts = normalized.map((v, i) => (v > 0.25 ? i : -1)).filter((i) => i >= 0)
  const burstRatio = bursts.length / Math.max(frames.length, 1)
  const score = Math.min(100, Math.round(burstRatio * 200))
  const status = score < 25 ? 'safe' : score < 60 ? 'spark-knock' : 'bearing-thump'
  return { score, status, bursts }
}

export function EngineKnockDetectionTool() {
  const [settings, set] = useToolSettings('engine-knock-detection', DEFAULTS)
  const [status, setStatus] = useState('idle')
  const [score, setScore] = useState(0)
  const [verdict, setVerdict] = useState('')
  const [duration, setDuration] = useState(0)
  const [waveform, setWaveform] = useState<number[]>([])
  const [bursts, setBursts] = useState<number[]>([])
  const [recording, setRecording] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const { pick, input } = useFilePick('audio/*', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    const arrayBuf = await file.arrayBuffer()
    const ctx = new AudioContext()
    const buf = await ctx.decodeAudioData(arrayBuf)
    if (buf.duration < 0.5) {
      toast.error('Recording too short — please record at least 0.5 seconds.')
      return
    }
    const { score: s, status: st, bursts: b } = analyzeKnock(buf)
    setScore(s)
    setVerdict(st)
    setDuration(buf.duration)
    setWaveform(Array.from(buf.getChannelData(0).slice(0, 400)))
    setBursts(b)
    setStatus('done')
    ctx.close()
  })

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      mediaRef.current = rec
      chunksRef.current = []
      rec.ondataavailable = (e) => chunksRef.current.push(e.data)
      rec.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const arrayBuf = await blob.arrayBuffer()
        const ctx = new AudioContext()
        const buf = await ctx.decodeAudioData(arrayBuf)
        if (buf.duration < 0.5) {
          toast.error('Recording too short — please record at least 0.5 seconds.')
          return
        }
        const { score: s, status: st, bursts: b } = analyzeKnock(buf)
        setScore(s)
        setVerdict(st)
        setDuration(buf.duration)
        setWaveform(Array.from(buf.getChannelData(0).slice(0, 400)))
        setBursts(b)
        setStatus('done')
        ctx.close()
        stream.getTracks().forEach((t) => t.stop())
      }
      rec.start()
      setRecording(true)
      toast.success('Recording… speak or play engine audio now.')
    } catch {
      toast.error('Microphone access denied.')
    }
  }, [])

  const stopRecording = useCallback(() => {
    mediaRef.current?.stop()
    setRecording(false)
  }, [])

  const copyAnalysis = useCallback(() => {
    if (status !== 'done') {
      toast.error('Record or load audio first.')
      return
    }
    const text = `Knock Analysis — Duration: ${duration.toFixed(1)}s | Score: ${score}/100 | Status: ${verdict}`
    copyWithFeedback(text)
  }, [status, duration, score, verdict])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed locally in this tab. Nothing is uploaded." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={recording ? stopRecording : startRecording} className="min-h-11">
          {recording ? 'Stop Recording' : 'Record Engine Noise'}
        </Button>
        <Button variant="outline" onClick={pick} className="min-h-11">Load Audio File</Button>
        <Button variant="outline" onClick={copyAnalysis} className="min-h-11">Copy Analysis</Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="threshold">Knock sensitivity: {settings.threshold}%</Label>
        <input
          id="threshold"
          type="range"
          min={10}
          max={90}
          value={settings.threshold}
          onChange={(e) => set({ threshold: Number(e.target.value) })}
          className="w-full"
        />
      </div>
      {status === 'idle' && <p className="text-sm text-muted-foreground">Record engine noise or load an audio file to begin.</p>}
      {status === 'recording' && <p className="text-sm text-muted-foreground">Recording…</p>}
      {status === 'done' && (
        <div className="space-y-3">
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Duration: {duration.toFixed(1)}s</p>
            <p className="mt-1 text-lg font-semibold">Knock intensity: {score}/100</p>
            <Progress value={score} className="mt-2" />
            <p className="mt-2 text-sm font-medium">Status: {verdict}</p>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Waveform (red marks knock bursts)</p>
            <canvas ref={canvasRef} className="h-32 w-full rounded-md border" />
          </div>
        </div>
      )}
    </div>
  )
}
