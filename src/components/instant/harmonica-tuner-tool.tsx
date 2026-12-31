'use client'

// Harmonica Tuner — detects pitch from the microphone and maps it to the
// C-major Richter layout of the selected harmonica key. All audio processing
// happens in this tab via the Web Audio API; nothing is sent to a server.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { key: 'C' }

const RICHTER_LAYOUT: Record<string, Array<{ blow: string; draw: string }>> = {
  C: [
    { blow: 'C4', draw: 'D4' },
    { blow: 'E4', draw: 'G4' },
    { blow: 'G4', draw: 'B4' },
    { blow: 'C5', draw: 'D5' },
    { blow: 'E5', draw: 'F5' },
    { blow: 'G5', draw: 'A5' },
    { blow: 'C6', draw: 'B5' },
    { blow: 'E6', draw: 'D6' },
    { blow: 'G6', draw: 'F6' },
    { blow: 'C7', draw: 'A6' },
  ],
}

const NOTE_FREQS: Record<string, number> = {
  C0: 16.35, 'C#0': 17.32, D0: 18.35, 'D#0': 19.45, E0: 20.6, F0: 21.83,
  'F#0': 23.12, G0: 24.5, 'G#0': 25.96, A0: 27.5, 'A#0': 29.14, B0: 30.87,
  C1: 32.7, 'C#1': 34.65, D1: 36.71, 'D#1': 38.89, E1: 41.2, F1: 43.65,
  'F#1': 46.25, G1: 49.0, 'G#1': 51.91, A1: 55.0, 'A#1': 58.27, B1: 61.74,
  C2: 65.41, 'C#2': 69.3, D2: 73.42, 'D#2': 77.78, E2: 82.41, F2: 87.31,
  'F#2': 92.5, G2: 98.0, 'G#2': 103.83, A2: 110.0, 'A#2': 116.54, B2: 123.47,
  C3: 130.81, 'C#3': 138.59, D3: 146.83, 'D#3': 155.56, E3: 164.81, F3: 174.61,
  'F#3': 185.0, G3: 196.0, 'G#3': 207.65, A3: 220.0, 'A#3': 233.08, B3: 246.94,
  C4: 261.63, 'C#4': 277.18, D4: 293.66, 'D#4': 311.13, E4: 329.63, F4: 349.23,
  'F#4': 369.99, G4: 392.0, 'G#4': 415.3, A4: 440.0, 'A#4': 466.16, B4: 493.88,
  C5: 523.25, 'C#5': 554.37, D5: 587.33, 'D#5': 622.25, E5: 659.26, F5: 698.46,
  'F#5': 739.99, G5: 783.99, 'G#5': 830.61, A5: 880.0, 'A#5': 932.33, B5: 987.77,
  C6: 1046.5, 'C#6': 1108.73, D6: 1174.66, 'D#6': 1244.51, E6: 1318.51, F6: 1396.91,
  'F#6': 1479.98, G6: 1567.98, 'G#6': 1661.22, A6: 1760.0, 'A#6': 1864.66, B6: 1975.53,
  C7: 2093.0, 'C#7': 2217.46, D7: 2349.32, 'D#7': 2489.02, E7: 2637.02, F7: 2793.83,
  'F#7': 2959.96, G7: 3135.96, 'G#7': 3322.44, A7: 3520.0, 'A#7': 3729.31, B7: 3951.07,
  C8: 4186.01,
}

const KEYS = ['C', 'G', 'A', 'D', 'E', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'B']

function noteToFreq(note: string): number {
  return NOTE_FREQS[note] ?? 0
}

function freqToNote(freq: number): { note: string; cents: number } {
  const midi = 69 + 12 * Math.log2(freq / 440)
  const nearest = Math.round(midi)
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const note = names[((nearest % 12) + 12) % 12] + Math.floor(nearest / 12 - 1)
  const cents = Math.round((midi - nearest) * 100)
  return { note, cents }
}

function transposeNote(note: string, semitones: number): string {
  const match = note.match(/^([A-G]#?)(\d)$/)
  if (!match) return note
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const idx = names.indexOf(match[1])
  const octave = parseInt(match[2])
  const midi = (octave + 1) * 12 + idx + semitones
  return names[((midi % 12) + 12) % 12] + Math.floor(midi / 12 - 1)
}

function keyToSemitones(key: string): number {
  const order = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const idx = order.indexOf(key)
  return idx >= 0 ? idx : 0
}

export function HarmonicaTunerTool() {
  const [settings, set] = useToolSettings('harmonica-tuner', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [micError, setMicError] = useState('')
  const [result, setResult] = useState<{ hole: number; blowDraw: string; note: string; cents: number } | null>(null)
  const [tooQuiet, setTooQuiet] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    audioCtxRef.current?.close()
    audioCtxRef.current = null
    analyserRef.current = null
    streamRef.current = null
    setRunning(false)
    setResult(null)
    setTooQuiet(false)
  }, [])

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const audioCtx = new AudioContext()
      audioCtxRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)
      analyserRef.current = analyser
      setMicError('')
      setRunning(true)
      function detectPitch() {
        const analyser = analyserRef.current
        if (!analyser) return
        const bufferLength = analyser.fftSize
        const timeData = new Float32Array(bufferLength)
        analyser.getFloatTimeDomainData(timeData)
        let rms = 0
        for (let i = 0; i < bufferLength; i++) rms += timeData[i] * timeData[i]
        rms = Math.sqrt(rms / bufferLength)
        if (rms < 0.01) {
          setTooQuiet(true)
          setResult(null)
          rafRef.current = requestAnimationFrame(detectPitch)
          return
        }
        setTooQuiet(false)
        let maxCorr = 0
        let bestLag = -1
        for (let lag = 10; lag < bufferLength / 2; lag++) {
          let corr = 0
          for (let i = 0; i < bufferLength - lag; i += 4) {
            corr += timeData[i] * timeData[i + lag]
          }
          if (corr > maxCorr) {
            maxCorr = corr
            bestLag = lag
          }
        }
        if (bestLag <= 0) {
          rafRef.current = requestAnimationFrame(detectPitch)
          return
        }
        const sampleRate = audioCtxRef.current?.sampleRate ?? 48000
        const freq = sampleRate / bestLag
        if (freq < 60 || freq > 2000) {
          rafRef.current = requestAnimationFrame(detectPitch)
          return
        }
        const { note, cents } = freqToNote(freq)
        const semitones = keyToSemitones(settings.key)
        const transposed = transposeNote(note, -semitones)
        const layout = RICHTER_LAYOUT.C
        let found = false
        for (let h = 0; h < layout.length; h++) {
          const blowFreq = noteToFreq(transposeNote(layout[h].blow, semitones))
          const drawFreq = noteToFreq(transposeNote(layout[h].draw, semitones))
          const blowDiff = Math.abs(freq - blowFreq)
          const drawDiff = Math.abs(freq - drawFreq)
          const closest = Math.min(blowDiff, drawDiff)
          if (closest < 15) {
            const isBlow = blowDiff < drawDiff
            const targetFreq = isBlow ? blowFreq : drawFreq
            const targetCents = Math.round(1200 * Math.log2(freq / targetFreq))
            setResult({ hole: h + 1, blowDraw: isBlow ? 'Blow' : 'Draw', note: transposed, cents: targetCents })
            found = true
            break
          }
        }
        if (!found) {
          setResult(null)
        }
        rafRef.current = requestAnimationFrame(detectPitch)
      }
      rafRef.current = requestAnimationFrame(detectPitch)
    } catch {
      setMicError('Microphone access was denied or unavailable.')
      toast.error('Microphone access is required for tuning.')
    }
  }, [settings.key])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const needleRotation = result ? result.cents * 0.9 : 0

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Audio is processed live in this tab. Nothing is recorded or sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="harmonica-key">Harmonica key</Label>
        <Select value={settings.key} onValueChange={(v) => set({ key: v })}>
          <SelectTrigger id="harmonica-key" className="min-h-11 w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KEYS.map(k => (
              <SelectItem key={k} value={k}>{k}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={running ? stop : start} className="min-h-11 w-full sm:w-auto">
          {running ? 'Stop' : 'Start listening'}
        </Button>
      </div>
      {micError && (
        <p className="text-sm text-destructive" role="alert">{micError}</p>
      )}
      {running && tooQuiet && !result && (
        <p className="text-sm text-muted-foreground">Too quiet — play a single note on your harmonica.</p>
      )}
      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Hole</p>
              <p className="text-2xl font-bold">{result.hole}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Blow/Draw</p>
              <p className="text-2xl font-bold">{result.blowDraw}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Note</p>
              <p className="text-2xl font-bold">{result.note}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cents</p>
              <p className="text-2xl font-bold">{result.cents > 0 ? '+' : ''}{result.cents}</p>
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground mb-2">Tuner needle</p>
            <div className="relative h-16 w-full rounded-md bg-muted overflow-hidden">
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-background" />
              <div
                className="absolute top-1 bottom-1 w-1 rounded-full bg-primary transition-transform duration-100"
                style={{ left: `calc(50% + ${needleRotation}%)`, transform: 'translateX(-50%)' }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {Math.abs(result.cents) <= 5 ? 'In tune!' : Math.abs(result.cents) <= 20 ? 'Close — keep adjusting.' : 'Keep tuning — you are off by ' + Math.abs(result.cents) + ' cents.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
