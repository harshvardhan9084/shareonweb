'use client'

// Restaurant Noise Meter — measures ambient noise in dB(A) using the device
// microphone and Web Audio API. Everything runs locally in this tab; no audio
// is recorded, stored, or sent anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { offset: 0 }

const MAX_PEAKS = 10
const HISTORY_LENGTH = 60

function formatDB(v: number) {
  const clamped = Math.max(0, Math.min(120, v))
  return `${clamped.toFixed(1)} dB`
}

export function RestaurantNoiseMeterTool() {
  const [settings, set] = useToolSettings('restaurant-noise-meter', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [level, setLevel] = useState(0)
  const [average, setAverage] = useState(0)
  const [peaks, setPeaks] = useState<{ time: string; db: number }[]>([])
  const [history, setHistory] = useState<number[]>([])
  const audioRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const sumRef = useRef(0)
  const countRef = useRef(0)
  const peakStartRef = useRef(Date.now())
  const peakMaxRef = useRef(0)
  const peakTimeRef = useRef(Date.now())

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    audioRef.current?.close()
    audioRef.current = null
    analyserRef.current = null
    streamRef.current = null
    setRunning(false)
  }, [])

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      streamRef.current = stream
      audioRef.current = ctx
      analyserRef.current = analyser
      setRunning(true)
    } catch {
      toast.error('Microphone access denied. Allow it in browser settings.')
    }
  }, [])

  useEffect(() => {
    if (!running) return
    const data = new Uint8Array(analyserRef.current!.frequencyBinCount)
    const tick = () => {
      analyserRef.current?.getByteFrequencyData(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) sum += data[i]
      const avg = sum / data.length
      const rms = Math.sqrt(avg)
      let db = 20 * Math.log10(rms + 0.001) + 90 + settings.offset
      db = Math.max(0, Math.min(120, db))
      setLevel(db)
      sumRef.current += db
      countRef.current++
      setAverage(sumRef.current / countRef.current)
      setHistory((h) => {
        const next = [...h, db]
        return next.length > HISTORY_LENGTH ? next.slice(next.length - HISTORY_LENGTH) : next
      })
      const now = Date.now()
      if (db > peakMaxRef.current) {
        peakMaxRef.current = db
        peakTimeRef.current = now
      }
      if (now - peakStartRef.current >= 5000) {
        if (peakMaxRef.current > 0) {
          const t = new Date(peakTimeRef.current).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          setPeaks((p) => {
            const next = [{ time: t, db: peakMaxRef.current }, ...p]
            return next.slice(0, MAX_PEAKS)
          })
        }
        peakStartRef.current = now
        peakMaxRef.current = 0
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [running, settings.offset])

  useEffect(() => () => stop(), [stop])

  const reset = useCallback(() => {
    sumRef.current = 0
    countRef.current = 0
    setAverage(0)
    setPeaks([])
    setHistory([])
  }, [])

  const pct = (level / 120) * 100
  const inComfort = level >= 60 && level <= 70

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Microphone audio is analyzed live in this tab and never recorded, stored, or uploaded." />
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="offset">Calibration offset (dB)</Label>
          <Select value={String(settings.offset)} onValueChange={(v) => set({ offset: Number(v) })}>
            <SelectTrigger id="offset" className="min-h-11 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[-10, -5, 0, 5, 10].map((v) => (
                <SelectItem key={v} value={String(v)}>{v > 0 ? `+${v}` : v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button onClick={running ? stop : start} className="min-h-11">
            {running ? 'Stop' : 'Start'}
          </Button>
          <Button variant="outline" onClick={reset} className="min-h-11" disabled={!running}>
            Reset
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-border p-4">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Current level</span>
          <span className={`text-2xl font-bold ${inComfort ? 'text-green-600' : 'text-foreground'}`}>
            {formatDB(level)}
          </span>
        </div>
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-muted">
          <div className="absolute inset-y-0 left-[50%] w-[16.67%] bg-green-200/70" title="Comfort zone 60–70 dB" />
          <div className="absolute inset-y-0 left-0 bg-primary transition-all duration-150" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>0 dB</span>
          <span>60</span>
          <span>70</span>
          <span>120 dB</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {inComfort ? 'In the dining comfort zone (60–70 dB).' : level < 60 ? 'Quieter than typical dining.' : 'Louder than typical dining.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-border p-4">
          <h3 className="mb-2 text-sm font-medium">Session average</h3>
          <p className="text-3xl font-bold">{formatDB(average)}</p>
        </div>
        <div className="rounded-md border border-border p-4">
          <h3 className="mb-2 text-sm font-medium">Peaks (last 5 min)</h3>
          {peaks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No peaks logged yet.</p>
          ) : (
            <ul className="space-y-1">
              {peaks.map((p, i) => (
                <li key={i} className="flex justify-between text-sm">
                  <span>{p.time}</span>
                  <span className="font-medium">{formatDB(p.db)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-md border border-border p-4">
        <h3 className="mb-2 text-sm font-medium">History (last minute)</h3>
        <div className="flex h-20 items-end gap-0.5">
          {history.map((v, i) => (
            <div
              key={i}
              className="flex-1 rounded-t bg-primary/70"
              style={{ height: `${Math.max(2, (v / 120) * 100)}%` }}
            />
          ))}
          {history.length === 0 && <p className="text-sm text-muted-foreground">Start measuring to see the graph.</p>}
        </div>
      </div>
    </div>
  )
}
