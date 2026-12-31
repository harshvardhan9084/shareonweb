'use client'

// Audio Texture Synth — a small browser synth with sampled wavetable oscillators,
// a noise generator with a 2-pole lowpass filter and an LFO, plus WAV recording.
// Everything runs on-device via AudioContext; no audio leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  waveform: 'sine',
  freq: 220,
  noiseLevel: 0.1,
  filterCutoff: 8000,
  lfoRate: 0.5,
  record: false,
  partials: [0, 0, 0, 0],
  gain: 0.7,
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const BASE_FREQ = 261.63 // C4

const WAVETABLE_PRESETS: Record<string, number[]> = {
  sine: [1, 0, 0, 0, 0, 0, 0, 0],
  triangle: [1, 0, -1/9, 0, 1/25, 0, -1/49, 0],
  saw: [1, 1/2, 1/3, 1/4, 1/5, 1/6, 1/7, 1/8],
  square: [1, 0, 1/3, 0, 1/5, 0, 1/7, 0],
}

function buildWaveTable(data: number[]) {
  const real = new Float32Array(data.length)
  const imag = new Float32Array(data.length)
  data.forEach((amp, i) => { real[i] = amp })
  return { real, imag }
}

function applyPartials(preset: number[], partials: number[]) {
  const result = [...preset]
  for (let i = 0; i < 4; i++) {
    const idx = 2 + i * 2
    if (idx < result.length) result[idx] = partials[i]
  }
  return result
}

export function AudioTextureSynthTool() {
  const [settings, set] = useToolSettings('audio-texture-synth', DEFAULTS)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const oscGainRef = useRef<GainNode | null>(null)
  const noiseRef = useRef<AudioBufferSourceNode | null>(null)
  const noiseGainRef = useRef<GainNode | null>(null)
  const filterRef = useRef<BiquadFilterNode | null>(null)
  const lfoRef = useRef<OscillatorNode | null>(null)
  const lfoGainRef = useRef<GainNode | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [isRecording, setIsRecording] = useState(false)

  const ensureAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }, [])

  const stopSynth = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop()
    }
    oscRef.current?.stop()
    noiseRef.current?.stop()
    lfoRef.current?.stop()
    oscRef.current?.disconnect()
    noiseRef.current?.disconnect()
    lfoRef.current?.disconnect()
    oscGainRef.current?.disconnect()
    noiseGainRef.current?.disconnect()
    filterRef.current?.disconnect()
    lfoGainRef.current?.disconnect()
    masterGainRef.current?.disconnect()
    oscRef.current = null
    noiseRef.current = null
    lfoRef.current = null
    oscGainRef.current = null
    noiseGainRef.current = null
    filterRef.current = null
    lfoGainRef.current = null
    masterGainRef.current = null
    setIsPlaying(false)
    setIsRecording(false)
  }, [])

  const startSynth = useCallback(() => {
    const ctx = ensureAudio()
    if (oscRef.current) return

    // Master gain
    const master = ctx.createGain()
    master.gain.value = settings.gain
    master.connect(ctx.destination)
    masterGainRef.current = master

    // Oscillator with wavetable
    const table = buildWaveTable(applyPartials(WAVETABLE_PRESETS[settings.waveform] || WAVETABLE_PRESETS.sine, settings.partials))
    const osc = ctx.createOscillator()
    osc.setPeriodicWave(ctx.createPeriodicWave(table.real, table.imag))
    osc.frequency.value = settings.freq
    const oscGain = ctx.createGain()
    oscGain.gain.value = 1 - settings.noiseLevel
    osc.connect(oscGain)
    oscGain.connect(master)
    osc.start()
    oscRef.current = osc
    oscGainRef.current = oscGain

    // Noise generator
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer
    noise.loop = true
    const noiseGain = ctx.createGain()
    noiseGain.gain.value = settings.noiseLevel
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = settings.filterCutoff
    filter.Q.value = 0.7
    noise.connect(noiseGain)
    noiseGain.connect(filter)
    filter.connect(master)
    noise.start()
    noiseRef.current = noise
    noiseGainRef.current = noiseGain
    filterRef.current = filter

    // LFO on filter cutoff
    const lfo = ctx.createOscillator()
    lfo.frequency.value = settings.lfoRate
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = Math.min(settings.filterCutoff * 0.5, 4000)
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()
    lfoRef.current = lfo
    lfoGainRef.current = lfoGain

    // Recording
    if (settings.record) {
      const dest = ctx.createMediaStreamDestination()
      master.connect(dest)
      const recorder = new MediaRecorder(dest.stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' })
        downloadBlob(blob, 'audio-texture.wav')
        setIsRecording(false)
      }
      recorder.start()
      recorderRef.current = recorder
      setIsRecording(true)
    }

    setIsPlaying(true)
  }, [ensureAudio, settings])

  useEffect(() => {
    return () => stopSynth()
  }, [stopSynth])

  const handleSlider = useCallback((key: string, value: number) => {
    set({ [key]: value })
    if (key === 'freq' && oscRef.current) oscRef.current.frequency.value = value
    if (key === 'noiseLevel' && noiseGainRef.current) noiseGainRef.current.gain.value = value
    if (key === 'filterCutoff' && filterRef.current) {
      filterRef.current.frequency.value = value
      if (lfoGainRef.current) lfoGainRef.current.gain.value = Math.min(value * 0.5, 4000)
    }
    if (key === 'lfoRate' && lfoRef.current) lfoRef.current.frequency.value = value
    if (key === 'gain' && masterGainRef.current) {
      masterGainRef.current.gain.value = value
      if (value === 0) stopSynth()
    }
  }, [set, stopSynth])

  const handlePartial = useCallback((idx: number, value: number) => {
    const partials = [...settings.partials]
    partials[idx] = value
    set({ partials })
    if (oscRef.current && audioCtxRef.current) {
      const table = buildWaveTable(applyPartials(WAVETABLE_PRESETS[settings.waveform] || WAVETABLE_PRESETS.sine, partials))
      const newOsc = audioCtxRef.current.createOscillator()
      newOsc.setPeriodicWave(audioCtxRef.current.createPeriodicWave(table.real, table.imag))
      newOsc.frequency.value = settings.freq
      newOsc.connect(oscGainRef.current!)
      newOsc.start()
      oscRef.current?.stop()
      oscRef.current?.disconnect()
      oscRef.current = newOsc
    }
  }, [settings, set])

  const handleWaveform = useCallback((value: string) => {
    set({ waveform: value })
    if (oscRef.current && audioCtxRef.current) {
      const table = buildWaveTable(applyPartials(WAVETABLE_PRESETS[value] || WAVETABLE_PRESETS.sine, settings.partials))
      const newOsc = audioCtxRef.current.createOscillator()
      newOsc.setPeriodicWave(audioCtxRef.current.createPeriodicWave(table.real, table.imag))
      newOsc.frequency.value = settings.freq
      newOsc.connect(oscGainRef.current!)
      newOsc.start()
      oscRef.current?.stop()
      oscRef.current?.disconnect()
      oscRef.current = newOsc
    }
  }, [settings, set])

  const handlePiano = useCallback((midiNote: number, octave: number) => {
    const freq = BASE_FREQ * Math.pow(2, midiNote / 12 + (octave - 4))
    handleSlider('freq', Math.round(freq))
  }, [handleSlider])

  const renderPiano = () => {
    const keys: React.ReactElement[] = []
    for (let octave = 3; octave <= 5; octave++) {
      for (let note = 0; note < 12; note++) {
        const isBlack = [1, 3, 6, 8, 10].includes(note)
        const freq = BASE_FREQ * Math.pow(2, note / 12 + (octave - 4))
        const isActive = Math.abs(settings.freq - freq) < 0.5
        keys.push(
          <button
            key={`${octave}-${note}`}
            type="button"
            onClick={() => handlePiano(note, octave)}
            className={`min-h-11 rounded border text-xs font-medium transition-colors ${
              isBlack
                ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                : 'bg-background text-foreground hover:bg-muted'
            } ${isActive ? 'ring-2 ring-primary' : ''}`}
            aria-label={`${NOTE_NAMES[note]}${octave} key`}
          >
            {NOTE_NAMES[note]}{octave}
          </button>
        )
      }
    }
    return keys
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All synthesis and recording happen in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="waveform">Waveform</Label>
        <Select value={settings.waveform} onValueChange={handleWaveform}>
          <SelectTrigger id="waveform" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sine">Sine</SelectItem>
            <SelectItem value="triangle">Triangle</SelectItem>
            <SelectItem value="saw">Saw</SelectItem>
            <SelectItem value="square">Square</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Harmonic partials (amplitudes)</Label>
        <div className="grid grid-cols-4 gap-2">
          {settings.partials.map((p, i) => (
            <div key={i} className="space-y-1">
              <Label className="text-xs">Partial {i + 1}</Label>
              <Slider
                min={0}
                max={1}
                step={0.01}
                value={[p]}
                onValueChange={(v) => handlePartial(i, v[0])}
              />
              <span className="text-xs text-muted-foreground">{p.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="freq">Frequency: {settings.freq} Hz</Label>
        <Slider
          id="freq"
          min={40}
          max={2000}
          step={1}
          value={[settings.freq]}
          onValueChange={(v) => handleSlider('freq', v[0])}
        />
      </div>

      <div className="space-y-2">
        <Label>Piano keyboard</Label>
        <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
          {renderPiano()}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="noise">Noise level: {Math.round(settings.noiseLevel * 100)}%</Label>
        <Slider
          id="noise"
          min={0}
          max={1}
          step={0.01}
          value={[settings.noiseLevel]}
          onValueChange={(v) => handleSlider('noiseLevel', v[0])}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter">Filter cutoff: {settings.filterCutoff} Hz</Label>
        <Slider
          id="filter"
          min={200}
          max={16000}
          step={10}
          value={[settings.filterCutoff]}
          onValueChange={(v) => handleSlider('filterCutoff', v[0])}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="lfo">LFO rate: {settings.lfoRate.toFixed(1)} Hz</Label>
        <Slider
          id="lfo"
          min={0.1}
          max={10}
          step={0.1}
          value={[settings.lfoRate]}
          onValueChange={(v) => handleSlider('lfoRate', v[0])}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="gain">Master gain: {Math.round(settings.gain * 100)}%</Label>
        <Slider
          id="gain"
          min={0}
          max={1}
          step={0.01}
          value={[settings.gain]}
          onValueChange={(v) => handleSlider('gain', v[0])}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border p-4">
        <div className="space-y-1">
          <Label htmlFor="record">Record output to WAV</Label>
          <p className="text-xs text-muted-foreground">Starts recording with the synth.</p>
        </div>
        <Switch
          id="record"
          checked={settings.record}
          onCheckedChange={(v) => set({ record: v })}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            if (settings.gain === 0) {
              toast.error('Set gain above zero first.')
              return
            }
            if (isPlaying) stopSynth()
            else startSynth()
          }}
          className="min-h-11"
        >
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        {isRecording && (
          <span className="flex items-center gap-2 text-sm text-red-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            Recording…
          </span>
        )}
      </div>
    </div>
  )
}