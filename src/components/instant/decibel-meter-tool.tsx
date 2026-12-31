'use client'

// Decibel Meter — live room loudness from your microphone with reference levels.
// Uses the Web Audio API entirely in this tab; no audio ever leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { smoothing: 0.6 }

const REFERENCE_LEVELS = [
  { label: 'Whisper', min: -60, max: -45 },
  { label: 'Conversation', min: -45, max: -30 },
  { label: 'Vacuum', min: -30, max: -20 },
  { label: 'Loud music', min: -20, max: -10 },
  { label: 'Very loud', min: -10, max: 0 },
]

export function DecibelMeterTool() {
  const [settings, set] = useToolSettings('decibel-meter', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [level, setLevel] = useState(-60)
  const [peak, setPeak] = useState(-60)
  const [average, setAverage] = useState(-60)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const peakRef = useRef(-60)
  const sumRef = useRef(0)
  const countRef = useRef(0)

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Microphone not supported in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const ctx = new AudioContext()
      audioContextRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = settings.smoothing
      source.connect(analyser)
      analyserRef.current = analyser
      setRunning(true)
      peakRef.current = -60
      sumRef.current = 0
      countRef.current = 0
      setPeak(-60)
      setAverage(-60)
      function updateMeter() {
        const analyser = analyserRef.current
        if (!analyser) return
        const data = new Uint8Array(analyser.fftSize)
        analyser.getByteTimeDomainData(data)
        let sum = 0
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / data.length)
        const db = rms > 0 ? 20 * Math.log10(rms) : -60
        setLevel(db)
        if (db > peakRef.current) peakRef.current = db
        setPeak(peakRef.current)
        sumRef.current += db
        countRef.current++
        setAverage(sumRef.current / countRef.current)
        rafRef.current = requestAnimationFrame(updateMeter)
      }
      rafRef.current = requestAnimationFrame(updateMeter)
    } catch {
      toast.error('Could not access microphone. Check permissions.')
    }
  }, [settings.smoothing])

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    audioContextRef.current?.close()
    audioContextRef.current = null
    analyserRef.current = null
    streamRef.current = null
    setRunning(false)
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const refLabel = REFERENCE_LEVELS.find((r) => level >= r.min && level < r.max)?.label ?? 'Quiet'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your microphone audio never leaves your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Current level</span>
          <Badge variant="outline">{refLabel}</Badge>
        </div>
        <Progress value={Math.max(0, (level + 60) * 100 / 60)} className="h-4" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>-60 dB</span>
          <span className="text-2xl font-bold text-foreground">{level.toFixed(1)} dBFS</span>
          <span>0 dB</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-md border p-3">
          <div className="text-xs text-muted-foreground">Peak</div>
          <div className="text-xl font-semibold">{peak.toFixed(1)} dB</div>
        </div>
        <div className="rounded-md border p-3">
          <div className="text-xs text-muted-foreground">Average</div>
          <div className="text-xl font-semibold">{average.toFixed(1)} dB</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {REFERENCE_LEVELS.map((r) => (
          <span key={r.label} className="rounded-full border px-2 py-1 text-xs">
            {r.label}: {r.min} to {r.max} dB
          </span>
        ))}
      </div>
      {!running ? (
        <Button onClick={start} className="min-h-11 w-full sm:w-auto">Start</Button>
      ) : (
        <Button onClick={stop} variant="destructive" className="min-h-11 w-full sm:w-auto">Stop</Button>
      )}
    </div>
  )
}
