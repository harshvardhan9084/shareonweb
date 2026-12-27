'use client'

// ASMR Audio Mixer — generates a loopable 30-second ambient sound bed
// by layering synth textures (brown noise, crackle, rain, room tone).
// All synthesis and rendering happens on-device via the Web Audio API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  brownOn: true,
  brownVol: 70,
  brownCut: 4000,
  crackleOn: true,
  crackleVol: 40,
  crackleCut: 6000,
  rainOn: true,
  rainVol: 50,
  rainCut: 3000,
  roomOn: true,
  roomVol: 30,
  roomCut: 1000,
}

const SAMPLE_RATE = 44100
const DURATION = 30

function createBrownNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, SAMPLE_RATE * DURATION, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.5
  }
  return buffer
}

function createCrackleBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, SAMPLE_RATE * DURATION, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    if (Math.random() < 0.002) {
      const popLen = Math.floor(Math.random() * 40) + 5
      for (let j = 0; j < popLen && i + j < data.length; j++) {
        data[i + j] = (Math.random() * 2 - 1) * (1 - j / popLen)
      }
      i += popLen
    }
  }
  return buffer
}

function createRainBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, SAMPLE_RATE * DURATION, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  let envelope = 0
  for (let i = 0; i < data.length; i++) {
    const burst = Math.random() < 0.08 ? Math.random() * 2 - 1 : 0
    envelope += (burst - envelope) * 0.1
    data[i] = envelope * 0.6
  }
  return buffer
}

function createRoomBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, SAMPLE_RATE * DURATION, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const sine = Math.sin(2 * Math.PI * 60 * (i / SAMPLE_RATE))
    const noise = Math.random() * 2 - 1
    data[i] = sine * 0.2 + noise * 0.15
  }
  return buffer
}

function renderMix(settings: typeof DEFAULTS): Promise<Blob> {
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE * DURATION, SAMPLE_RATE)
  const master = ctx.createGain()
  master.gain.value = 0.8
  master.connect(ctx.destination)

  const layers: { name: string; buffer: AudioBuffer; vol: number; cut: number }[] = []
  if (settings.brownOn) layers.push({ name: 'Brown Noise', buffer: createBrownNoiseBuffer(ctx), vol: settings.brownVol / 100, cut: settings.brownCut })
  if (settings.crackleOn) layers.push({ name: 'Crackle', buffer: createCrackleBuffer(ctx), vol: settings.crackleVol / 100, cut: settings.crackleCut })
  if (settings.rainOn) layers.push({ name: 'Rain', buffer: createRainBuffer(ctx), vol: settings.rainVol / 100, cut: settings.rainCut })
  if (settings.roomOn) layers.push({ name: 'Room Tone', buffer: createRoomBuffer(ctx), vol: settings.roomVol / 100, cut: settings.roomCut })

  const nameCount = new Map<string, number>()
  layers.forEach((layer) => {
    const src = ctx.createBufferSource()
    src.buffer = layer.buffer
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = layer.cut
    const gain = ctx.createGain()
    gain.gain.value = layer.vol
    src.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    src.start(0)

    const base = layer.name
    const count = (nameCount.get(base) ?? 0) + 1
    nameCount.set(base, count)
    const displayName = count > 1 ? `${base} layer ${count}` : base
    console.log(`Mix bus: ${displayName}`)
  })

  return ctx.startRendering().then((rendered) => {
    const wav = encodeWav(rendered)
    return new Blob([wav], { type: 'audio/wav' })
  })
}

function encodeWav(buffer: AudioBuffer): ArrayBuffer {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferOut = new ArrayBuffer(44 + dataSize)
  const view = new DataView(bufferOut)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) channels.push(buffer.getChannelData(ch))

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
  }

  return bufferOut
}

export function AsmrAudioMixerTool() {
  const [settings, set] = useToolSettings('asmr-audio-mixer', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [renderedBlob, setRenderedBlob] = useState<Blob | null>(null)
  const [rendering, setRendering] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const toggleLayer = useCallback((key: keyof typeof DEFAULTS) => {
    set({ [key]: !settings[key] })
  }, [set, settings])

  const preview = useCallback(async () => {
    setRendering(true)
    try {
      const blob = await renderMix(settings)
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
      setRenderedBlob(blob)
      if (audioRef.current) {
        audioRef.current.src = url
        audioRef.current.play()
      }
      toast.success('Preview ready — playing now.')
    } catch {
      toast.error('Could not render preview.')
    } finally {
      setRendering(false)
    }
  }, [settings])

  const download = useCallback(async () => {
    if (!renderedBlob) {
      setRendering(true)
      try {
        const blob = await renderMix(settings)
        setRenderedBlob(blob)
        downloadBlob(blob, 'asmr-ambient-mix.wav')
      } catch {
        toast.error('Could not render audio.')
      } finally {
        setRendering(false)
      }
      return
    }
    downloadBlob(renderedBlob, 'asmr-ambient-mix.wav')
  }, [renderedBlob, settings])

  const layerControls = [
    { key: 'brownOn' as const, volKey: 'brownVol' as const, cutKey: 'brownCut' as const, label: 'Brown Noise' },
    { key: 'crackleOn' as const, volKey: 'crackleVol' as const, cutKey: 'crackleCut' as const, label: 'Crackle' },
    { key: 'rainOn' as const, volKey: 'rainVol' as const, cutKey: 'rainCut' as const, label: 'Rain' },
    { key: 'roomOn' as const, volKey: 'roomVol' as const, cutKey: 'roomCut' as const, label: 'Room Tone' },
  ]

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All synthesis and rendering happen in this tab — no audio leaves your device." />

      <div className="space-y-4">
        {layerControls.map((layer) => (
          <div key={layer.key} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Switch
                  id={`${layer.key}-switch`}
                  checked={settings[layer.key]}
                  onCheckedChange={() => toggleLayer(layer.key)}
                />
                <Label htmlFor={`${layer.key}-switch`} className="text-sm font-medium">{layer.label}</Label>
              </div>
            </div>
            {settings[layer.key] && (
              <div className="space-y-3 pl-1">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <Label htmlFor={`${layer.volKey}`}>Volume</Label>
                    <span>{settings[layer.volKey]}%</span>
                  </div>
                  <Slider
                    id={`${layer.volKey}`}
                    min={0}
                    max={100}
                    step={1}
                    value={[settings[layer.volKey]]}
                    onValueChange={(v) => set({ [layer.volKey]: v[0] })}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <Label htmlFor={`${layer.cutKey}`}>Filter cutoff</Label>
                    <span>{settings[layer.cutKey]} Hz</span>
                  </div>
                  <Slider
                    id={`${layer.cutKey}`}
                    min={100}
                    max={8000}
                    step={50}
                    value={[settings[layer.cutKey]]}
                    onValueChange={(v) => set({ [layer.cutKey]: v[0] })}
                    className="min-h-11"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={preview} disabled={rendering} className="min-h-11 flex-1">
          {rendering ? 'Rendering…' : 'Preview'}
        </Button>
        <Button onClick={download} disabled={rendering} variant="outline" className="min-h-11 flex-1">
          Download WAV
        </Button>
      </div>

      <audio ref={audioRef} className="hidden" controls />

      {previewUrl && renderedBlob && (
        <DownloadAllButton
          files={[{ name: 'asmr-ambient-mix.wav', blob: renderedBlob }]}
          archiveName="asmr-mix.zip"
        />
      )}
    </div>
  )
}