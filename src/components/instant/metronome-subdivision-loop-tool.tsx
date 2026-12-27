'use client'

// Subdivision Metronome — a practice metronome that plays click sounds with
// subdivisions (quarters, eighths, triplets, sixteenths) and optional bar
// looping. Everything is synthesized with Web Audio on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  bpm: 90,
  beatsPerBar: 4,
  subdivision: 'quarters',
  loopBars: 1,
}

const SUBDIVISIONS = {
  quarters: 1,
  eighths: 2,
  triplets: 3,
  sixteenths: 4,
}

export function MetronomeSubdivisionLoopTool() {
  const [settings, set] = useToolSettings('metronome-subdivision-loop', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)
  const [tapTimes, setTapTimes] = useState<number[]>([])
  const audioRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const nextTimeRef = useRef(0)
  const beatRef = useRef(0)

  const subdivisionValue = SUBDIVISIONS[settings.subdivision as keyof typeof SUBDIVISIONS] ?? 1
  const totalSteps = settings.beatsPerBar * settings.loopBars * subdivisionValue

  const playClick = useCallback((accent: boolean) => {
    if (!audioRef.current) return
    const ctx = audioRef.current
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = accent ? 1600 : 1000
    osc.type = 'sine'
    gain.gain.setValueAtTime(accent ? 0.6 : 0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.09)
  }, [])

  const stop = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    if (audioRef.current) {
      audioRef.current.close()
      audioRef.current = null
    }
    setIsPlaying(false)
    setCurrentBeat(-1)
    beatRef.current = 0
  }, [])

  const start = useCallback(() => {
    const bpm = Number(settings.bpm)
    if (!bpm || bpm < 30 || bpm > 240) {
      toast.error('BPM must be between 30 and 240.')
      return
    }
    const bars = Number(settings.loopBars)
    if (!bars || bars < 1 || bars > 8) {
      toast.error('Loop bars must be between 1 and 8.')
      return
    }
    if (!audioRef.current) {
      audioRef.current = new AudioContext()
    }
    const ctx = audioRef.current
    if (ctx.state === 'suspended') ctx.resume()
    beatRef.current = 0
    nextTimeRef.current = ctx.currentTime + 0.05
    const interval = (60 / bpm) / subdivisionValue * 1000
    setIsPlaying(true)
    timerRef.current = window.setInterval(() => {
      const now = ctx.currentTime
      while (nextTimeRef.current < now + 0.1) {
        const step = beatRef.current % totalSteps
        const beatInBar = Math.floor(step / subdivisionValue) % settings.beatsPerBar
        playClick(beatInBar === 0)
        setCurrentBeat(step)
        beatRef.current += 1
        nextTimeRef.current += interval / 1000
      }
    }, 25)
  }, [settings.bpm, settings.beatsPerBar, settings.loopBars, settings.subdivision, totalSteps, playClick])

  const handleTap = useCallback(() => {
    const now = performance.now()
    const newTimes = [...tapTimes, now].slice(-4)
    setTapTimes(newTimes)
    if (newTimes.length >= 2) {
      const diffs: number[] = []
      for (let i = 1; i < newTimes.length; i++) {
        diffs.push(newTimes[i] - newTimes[i - 1])
      }
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length
      const bpm = Math.round(60000 / avg)
      if (bpm >= 30 && bpm <= 240) {
        set({ bpm })
      }
    }
  }, [tapTimes, set])

  const downloadWav = useCallback(() => {
    const bpm = Number(settings.bpm)
    if (!bpm || bpm < 30 || bpm > 240) {
      toast.error('BPM must be between 30 and 240.')
      return
    }
    const sampleRate = 22050
    const totalSamples = Math.floor((60 / bpm) * totalSteps * sampleRate)
    const buffer = new ArrayBuffer(44 + totalSamples * 2)
    const view = new DataView(buffer)
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
      }
    }
    writeString(0, 'RIFF')
    view.setUint32(4, 36 + totalSamples * 2, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, totalSamples * 2, true)
    const stepDuration = (60 / bpm) / subdivisionValue
    const stepSamples = Math.floor(stepDuration * sampleRate)
    for (let i = 0; i < totalSamples; i++) {
      const step = Math.floor(i / stepSamples)
      const beatInBar = Math.floor(step / subdivisionValue) % settings.beatsPerBar
      const accent = beatInBar === 0
      const freq = accent ? 1600 : 1000
      const t = (i % stepSamples) / sampleRate
      const env = Math.exp(-t * 120)
      const sample = Math.sin(2 * Math.PI * freq * t) * env * (accent ? 0.6 : 0.3)
      view.setInt16(44 + i * 2, sample * 32767, true)
    }
    const blob = new Blob([buffer], { type: 'audio/wav' })
    downloadBlob(blob, 'subdivision-metronome.wav')
  }, [settings.bpm, settings.beatsPerBar, settings.loopBars, settings.subdivision, totalSteps, subdivisionValue])

  const gridCells = Array.from({ length: totalSteps }, (_, i) => i)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The metronome runs entirely in this tab. No audio is sent anywhere." />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="bpm">BPM</Label>
          <Input
            id="bpm"
            type="number"
            min={30}
            max={240}
            value={settings.bpm}
            onChange={(e) => set({ bpm: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="beats">Beats per bar</Label>
          <Select value={String(settings.beatsPerBar)} onValueChange={(v) => set({ beatsPerBar: Number(v) })}>
            <SelectTrigger id="beats" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2/4</SelectItem>
              <SelectItem value="3">3/4</SelectItem>
              <SelectItem value="4">4/4</SelectItem>
              <SelectItem value="6">6/8</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="subdivision">Subdivision</Label>
          <Select value={settings.subdivision} onValueChange={(v) => set({ subdivision: v })}>
            <SelectTrigger id="subdivision" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quarters">Quarters</SelectItem>
              <SelectItem value="eighths">Eighths</SelectItem>
              <SelectItem value="triplets">Triplets</SelectItem>
              <SelectItem value="sixteenths">Sixteenths</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="loop">Loop bars</Label>
          <Select value={String(settings.loopBars)} onValueChange={(v) => set({ loopBars: Number(v) })}>
            <SelectTrigger id="loop" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} bar{n > 1 ? 's' : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={isPlaying ? stop : start} className="min-h-11">
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={handleTap} className="min-h-11">Tap tempo</Button>
        <Button variant="outline" onClick={downloadWav} className="min-h-11">Download WAV</Button>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(totalSteps, 16)}, minmax(0, 1fr))` }}>
        {gridCells.map((i) => (
          <div
            key={i}
            className={`h-8 rounded-md border transition-colors ${
              currentBeat === i
                ? i % subdivisionValue === 0
                  ? 'bg-primary'
                  : 'bg-accent'
                : 'bg-background'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
