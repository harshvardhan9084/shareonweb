'use client'

// GuitarTunerTool — detects pitch from microphone input and shows cents
// deviation for the six standard guitar strings. All audio processing
// happens in this tab via the Web Audio API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { referenceTone: false }

const STRINGS = [
  { name: 'E (low)', freq: 82.41 },
  { name: 'A', freq: 110.0 },
  { name: 'D', freq: 146.83 },
  { name: 'G', freq: 196.0 },
  { name: 'B', freq: 246.94 },
  { name: 'E (high)', freq: 329.63 },
]

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function GuitarTunerTool() {
  const [settings, set] = useToolSettings('guitar-tuner', DEFAULTS)
  const [listening, setListening] = useState(false)
  const [current, setCurrent] = useState<{ note: string; cents: number; freq: number } | null>(null)
  const [selectedString, setSelectedString] = useState('E (low)')
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)

  const detectPitch = useCallback((buffer: Float32Array, sampleRate: number) => {
    let bestOffset = -1
    let bestCorrelation = 0
    const maxOffset = Math.floor(buffer.length / 2)
    for (let offset = 0; offset < maxOffset; offset++) {
      let correlation = 0
      for (let i = 0; i < maxOffset; i++) {
        correlation += buffer[i] * buffer[i + offset]
      }
      if (correlation > bestCorrelation) {
        bestCorrelation = correlation
        bestOffset = offset
      }
    }
    if (bestCorrelation > 0.01 && bestOffset > 0) {
      return sampleRate / bestOffset
    }
    return 0
  }, [])

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)
      audioCtxRef.current = ctx
      analyserRef.current = analyser
      streamRef.current = stream
      setListening(true)
      function analyze() {
        const analyser = analyserRef.current
        if (!analyser) return
        const buffer = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(buffer)
        const freq = detectPitch(buffer, audioCtxRef.current?.sampleRate ?? 44100)
        if (freq > 60 && freq < 500) {
          const midi = Math.round(69 + 12 * Math.log2(freq / 440))
          const note = NOTE_NAMES[midi % 12]
          const target = 440 * Math.pow(2, (midi - 69) / 12)
          const cents = Math.round(1200 * Math.log2(freq / target))
          setCurrent({ note, cents, freq })
        } else {
          setCurrent(null)
        }
        rafRef.current = requestAnimationFrame(analyze)
      }
      rafRef.current = requestAnimationFrame(analyze)
    } catch {
      toast.error('Microphone access was denied. Allow mic access to tune.')
    }
  }, [detectPitch])

  const stopListening = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    audioCtxRef.current?.close()
    audioCtxRef.current = null
    analyserRef.current = null
    streamRef.current = null
    setListening(false)
    setCurrent(null)
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      audioCtxRef.current?.close()
    }
  }, [])

  const playReference = useCallback((freq: number) => {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    osc.type = 'sine'
    gain.gain.value = 0.2
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 1.5)
    osc.onended = () => ctx.close()
  }, [])

  const targetFreq = STRINGS.find((s) => s.name === selectedString)?.freq ?? 82.41
  const targetNote = NOTE_NAMES[Math.round(69 + 12 * Math.log2(targetFreq / 440)) % 12]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your microphone audio is processed in this tab and never leaves your device." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="string-select">Target string</Label>
          <Select value={selectedString} onValueChange={setSelectedString}>
            <SelectTrigger id="string-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select string" />
            </SelectTrigger>
            <SelectContent>
              {STRINGS.map((s) => (
                <SelectItem key={s.name} value={s.name}>{s.name} — {s.freq.toFixed(2)} Hz</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={listening ? stopListening : startListening} className="min-h-11 w-full sm:w-auto">
          {listening ? 'Stop listening' : 'Start listening'}
        </Button>
      </div>
      {settings.referenceTone && (
        <Button variant="outline" size="sm" className="min-h-11 w-full sm:w-auto" onClick={() => playReference(targetFreq)}>
          Play {selectedString} reference tone
        </Button>
      )}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Detected note:</span>
          {current ? (
            <Badge className="min-h-8 text-base">{current.note}</Badge>
          ) : (
            <span className="text-sm text-muted-foreground">{listening ? 'Pluck a string…' : 'Not listening'}</span>
          )}
        </div>
        {current && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Flat −50¢</span>
              <span>Target {targetNote}</span>
              <span>Sharp +50¢</span>
            </div>
            <Progress value={50 + Math.max(-50, Math.min(50, current.cents))} className="h-3" />
            <div className="text-center text-sm">
              {Math.abs(current.cents) <= 5 ? (
                <span className="text-green-600 font-medium">In tune ✓</span>
              ) : (
                <span>
                  {current.cents > 0 ? 'Sharp' : 'Flat'} by {Math.abs(current.cents)}¢
                </span>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.referenceTone}
            onChange={(e) => set({ referenceTone: e.target.checked })}
            className="h-5 w-5"
          />
          Show reference tone button
        </label>
      </div>
    </div>
  )
}
