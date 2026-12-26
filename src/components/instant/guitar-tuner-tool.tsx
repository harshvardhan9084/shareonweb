'use client'

// Guitar Tuner — real-time microphone pitch detection with cents deviation for six strings.
// Uses Web Audio API and runs 100% on this device; no audio leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const STRINGS_STANDARD = [
  { name: 'E2', freq: 82.41 },
  { name: 'A2', freq: 110.0 },
  { name: 'D3', freq: 146.83 },
  { name: 'G3', freq: 196.0 },
  { name: 'B3', freq: 246.94 },
  { name: 'E4', freq: 329.63 },
]

const STRINGS_DROP_D = [
  { name: 'D2', freq: 73.42 },
  { name: 'A2', freq: 110.0 },
  { name: 'D3', freq: 146.83 },
  { name: 'G3', freq: 196.0 },
  { name: 'B3', freq: 246.94 },
  { name: 'E4', freq: 329.63 },
]

export function GuitarTunerTool() {
  const [isRunning, setIsRunning] = useState(false)
  const [note, setNote] = useState('—')
  const [cents, setCents] = useState(0)
  const [closestString, setClosestString] = useState('')
  const [history, setHistory] = useState<{ note: string; cents: number }[]>([])
  const [settings, setSettings] = useToolSettings('guitar-tuner', {
    tuning: 'standard',
    reference: 440,
  })

  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number>(0)
  const streamRef = useRef<MediaStream | null>(null)
  const bufferRef = useRef<Float32Array | null>(null)

  const detectPitch = useCallback((buffer: Float32Array, sampleRate: number): number | null => {
    let sum = 0
    for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i]
    const rms = Math.sqrt(sum / buffer.length)
    if (rms < 0.01) return null

    // Autocorrelation
    const maxLag = Math.floor(sampleRate / 60)
    const minLag = Math.floor(sampleRate / 500)
    let bestLag = -1
    let bestCorr = 0
    for (let lag = minLag; lag < maxLag; lag++) {
      let corr = 0
      for (let i = 0; i < buffer.length - lag; i++) {
        corr += buffer[i] * buffer[i + lag]
      }
      corr /= buffer.length - lag
      if (corr > bestCorr) {
        bestCorr = corr
        bestLag = lag
      }
    }
    if (bestLag < 0) return null
    return sampleRate / bestLag
  }, [])

  const processAudio = useCallback(() => {
    const analyser = analyserRef.current
    const buffer = bufferRef.current
    const ctx = audioCtxRef.current
    if (!analyser || !buffer || !ctx) return

    analyser.getFloatTimeDomainData(buffer)
    const pitch = detectPitch(buffer, ctx.sampleRate)

    if (pitch) {
      const strings = settings.tuning === 'dropD' ? STRINGS_DROP_D : STRINGS_STANDARD
      let best = strings[0]
      let bestCents = Infinity
      for (const s of strings) {
        const c = 1200 * Math.log2(pitch / (s.freq * (settings.reference / 440)))
        if (Math.abs(c) < Math.abs(bestCents)) {
          bestCents = c
          best = s
        }
      }
      setNote(best.name)
      setCents(Math.round(bestCents))
      setClosestString(best.name)
      setHistory((prev) => {
        const next = [{ note: best.name, cents: Math.round(bestCents) }, ...prev]
        return next.slice(0, 5)
      })
    } else {
      setNote('—')
      setCents(0)
      setClosestString('')
    }

    rafRef.current = requestAnimationFrame(processAudio)
  }, [detectPitch, settings.tuning, settings.reference])

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)
      analyserRef.current = analyser
      bufferRef.current = new Float32Array(analyser.fftSize)
      setIsRunning(true)
      rafRef.current = requestAnimationFrame(processAudio)
      toast.success('Listening… pluck a string.')
    } catch {
      toast.error('Could not access microphone. Check permissions.')
    }
  }, [processAudio])

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    audioCtxRef.current?.close().catch(() => {})
    streamRef.current?.getTracks().forEach((t) => t.stop())
    audioCtxRef.current = null
    analyserRef.current = null
    streamRef.current = null
    bufferRef.current = null
    setIsRunning(false)
    setNote('—')
    setCents(0)
    setClosestString('')
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const centsColor = Math.abs(cents) <= 5 ? 'text-green-600' : Math.abs(cents) <= 15 ? 'text-yellow-600' : 'text-red-600'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your microphone audio is never recorded or sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tuning">Tuning</Label>
          <Select
            id="tuning"
            value={settings.tuning}
            onValueChange={(v) => setSettings({ tuning: v })}
            className="min-h-11"
          >
            <option value="standard">Standard (EADGBE)</option>
            <option value="dropD">Drop D (DADGBE)</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ref">Reference A4: {settings.reference} Hz</Label>
          <Slider
            id="ref"
            min={430}
            max={450}
            step={1}
            value={[settings.reference]}
            onValueChange={([v]) => setSettings({ reference: v })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 rounded-lg border p-6">
        <div className="text-5xl font-bold">{note}</div>
        <div className={`text-xl font-mono ${centsColor}`}>
          {closestString ? `${cents > 0 ? '+' : ''}${cents} cents` : 'Pluck a string'}
        </div>
        <div className="relative h-4 w-full max-w-md rounded-full bg-muted">
          <div
            className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full transition-all ${centsColor}`}
            style={{ left: `calc(${Math.min(100, Math.max(0, (cents + 50) / 1))}% - 6px)` }}
          />
          <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-border" />
        </div>
        <div className="flex text-xs text-muted-foreground">
          <span className="w-1/2 text-left">-50</span>
          <span className="w-1/2 text-right">+50</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={isRunning ? stop : start} className="min-h-11 flex-1">
          {isRunning ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
          {isRunning ? 'Stop' : 'Start Listening'}
        </Button>
        {history.length > 0 && (
          <Button
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11"
            onClick={() => setHistory([])}
            aria-label="Clear history"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        )}
      </div>

      {history.length > 0 && (
        <div className="space-y-1">
          <Label>Recent readings</Label>
          <div className="grid grid-cols-5 gap-1 text-center text-xs">
            {history.map((h, i) => (
              <div key={i} className="rounded border bg-background p-1">
                <div className="font-medium">{h.note}</div>
                <div className={`${Math.abs(h.cents) <= 5 ? 'text-green-600' : 'text-muted-foreground'}`}>
                  {h.cents > 0 ? '+' : ''}{h.cents}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
