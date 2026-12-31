'use client'

// Pitch Shift Presets — Shift audio pitch with musical presets or a fine slider,
// preview live via Web Audio detune, and render the result to WAV offline.
// Everything runs in this tab; no audio ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: 'whole-up', semitones: 2, cents: 0 }

const PRESETS = [
  { id: 'octave-down', label: 'Octave down', semitones: -12 },
  { id: 'fifth-down', label: 'Perfect fifth down', semitones: -7 },
  { id: 'fourth-down', label: 'Perfect fourth down', semitones: -5 },
  { id: 'whole-down', label: 'Whole step down', semitones: -2 },
  { id: 'half-down', label: 'Half step down', semitones: -1 },
  { id: 'none', label: 'No shift', semitones: 0 },
  { id: 'half-up', label: 'Half step up', semitones: 1 },
  { id: 'whole-up', label: 'Whole step up', semitones: 2 },
  { id: 'fourth-up', label: 'Perfect fourth up', semitones: 5 },
  { id: 'fifth-up', label: 'Perfect fifth up', semitones: 7 },
  { id: 'octave-up', label: 'Octave up', semitones: 12 },
]

export function AudioPitchShiftPresetsTool() {
  const [settings, set] = useToolSettings('audio-pitch-shift-presets', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [spectrum, setSpectrum] = useState<{ before: number[]; after: number[] } | null>(null)
  const [rendering, setRendering] = useState(false)

  const totalSemitones = settings.semitones + settings.cents / 100

  const handleFile = useCallback(async (f: File) => {
    if (!f.type.startsWith('audio/') && !f.name.match(/\.(wav|mp3)$/i)) {
      toast.error('Please choose a WAV or MP3 file.')
      return
    }
    try {
      const arrayBuf = await f.arrayBuffer()
      const ctx = new AudioContext()
      const decoded = await ctx.decodeAudioData(arrayBuf)
      setAudioBuffer(decoded)
      setFile(f)
      toast.success(`Loaded ${f.name}`)
    } catch {
      toast.error('Could not decode that audio file.')
    }
  }, [])

  const preview = useCallback(async () => {
    if (!audioBuffer) {
      toast.error('Upload an audio file first.')
      return
    }
    const ctx = new AudioContext()
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    source.detune.value = totalSemitones * 100
    source.connect(ctx.destination)
    source.start()
    setPreviewUrl('previewing')
    source.onended = () => setPreviewUrl(null)
  }, [audioBuffer, totalSemitones])

  const render = useCallback(async () => {
    if (!audioBuffer) {
      toast.error('Upload an audio file first.')
      return
    }
    setRendering(true)
    try {
      const offline = new OfflineAudioContext(audioBuffer.numberOfChannels, audioBuffer.length, audioBuffer.sampleRate)
      const source = offline.createBufferSource()
      source.buffer = audioBuffer
      source.detune.value = totalSemitones * 100
      source.connect(offline.destination)
      source.start()
      const rendered = await offline.startRendering()
      const wavBlob = audioBufferToWav(rendered)
      const base = file?.name.replace(/\.(wav|mp3)$/i, '') || 'audio'
      downloadBlob(wavBlob, `${base}-pitch-${totalSemitones > 0 ? '+' : ''}${totalSemitones.toFixed(2)}st.wav`)
      setSpectrum({
        before: computeSpectrum(audioBuffer),
        after: computeSpectrum(rendered),
      })
      toast.success('Rendered and downloaded as WAV.')
    } catch {
      toast.error('Rendering failed. Try a shorter file.')
    } finally {
      setRendering(false)
    }
  }, [audioBuffer, totalSemitones, file])

  const spectrumBars = useMemo(() => {
    if (!spectrum) return null
    const max = Math.max(...spectrum.before, ...spectrum.after, 1)
    return (
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Before</p>
          <div className="flex h-20 items-end gap-0.5">
            {spectrum.before.map((v, i) => (
              <div key={i} className="flex-1 rounded-t bg-primary/60" style={{ height: `${(v / max) * 100}%` }} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">After</p>
          <div className="flex h-20 items-end gap-0.5">
            {spectrum.after.map((v, i) => (
              <div key={i} className="flex-1 rounded-t bg-primary" style={{ height: `${(v / max) * 100}%` }} />
            ))}
          </div>
        </div>
      </div>
    )
  }, [spectrum])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your audio is processed in this tab with the Web Audio API — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="audio-file">Audio file</Label>
        <input
          id="audio-file"
          type="file"
          accept="audio/wav,audio/mp3,audio/*"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="min-h-11 w-full cursor-pointer rounded-md border border-border bg-background p-2 text-sm file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-primary-foreground file:cursor-pointer"
        />
        {file && <p className="text-xs text-muted-foreground">{file.name} · {formatBytes(file.size)}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset-select">Musical preset</Label>
        <Select value={settings.preset} onValueChange={(v) => {
          const p = PRESETS.find((x) => x.id === v)
          if (p) set({ preset: v, semitones: p.semitones })
        }}>
          <SelectTrigger id="preset-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose a preset" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Semitones: {settings.semitones > 0 ? '+' : ''}{settings.semitones}</Label>
        <Slider
          min={-12}
          max={12}
          step={1}
          value={[settings.semitones]}
          onValueChange={(v) => set({ semitones: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Cents fine-tune: {settings.cents > 0 ? '+' : ''}{settings.cents}</Label>
        <Slider
          min={-99}
          max={99}
          step={1}
          value={[settings.cents]}
          onValueChange={(v) => set({ cents: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={preview} className="min-h-11" disabled={!audioBuffer || previewUrl === 'previewing'}>
          {previewUrl === 'previewing' ? 'Previewing…' : 'Preview'}
        </Button>
        <Button onClick={render} className="min-h-11" disabled={!audioBuffer || rendering}>
          {rendering ? 'Rendering…' : 'Render & Download WAV'}
        </Button>
      </div>

      {spectrumBars && (
        <div className="rounded-md border border-border p-4">
          <p className="mb-3 text-sm font-medium">Spectrum comparison</p>
          {spectrumBars}
        </div>
      )}
    </div>
  )
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferSize = 44 + dataSize
  const arrayBuffer = new ArrayBuffer(bufferSize)
  const view = new DataView(arrayBuffer)

  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeString(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c))

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
}

function computeSpectrum(buffer: AudioBuffer): number[] {
  const channel = buffer.getChannelData(0)
  const fftSize = 256
  const hop = Math.floor(channel.length / fftSize)
  const bins = new Array(fftSize / 2).fill(0)
  const window = new Float32Array(fftSize)
  for (let i = 0; i < fftSize; i++) window[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (fftSize - 1)))

  for (let start = 0; start + fftSize < channel.length; start += hop) {
    const re = new Float32Array(fftSize)
    const im = new Float32Array(fftSize)
    for (let i = 0; i < fftSize; i++) re[i] = channel[start + i] * window[i]
    fft(re, im)
    for (let b = 0; b < bins.length; b++) {
      bins[b] += Math.sqrt(re[b] * re[b] + im[b] * im[b])
    }
  }

  const max = Math.max(...bins, 1)
  return bins.map((b) => b / max)
}

function fft(re: Float32Array, im: Float32Array) {
  const n = re.length
  if (n <= 1) return
  const half = n >> 1
  const reEven = new Float32Array(half)
  const imEven = new Float32Array(half)
  const reOdd = new Float32Array(half)
  const imOdd = new Float32Array(half)
  for (let i = 0; i < half; i++) {
    reEven[i] = re[2 * i]
    imEven[i] = im[2 * i]
    reOdd[i] = re[2 * i + 1]
    imOdd[i] = im[2 * i + 1]
  }
  fft(reEven, imEven)
  fft(reOdd, imOdd)
  for (let k = 0; k < half; k++) {
    const angle = (-2 * Math.PI * k) / n
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const reT = cos * reOdd[k] - sin * imOdd[k]
    const imT = sin * reOdd[k] + cos * imOdd[k]
    re[k] = reEven[k] + reT
    im[k] = imEven[k] + imT
    re[k + half] = reEven[k] - reT
    im[k + half] = imEven[k] - imT
  }
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
