'use client'

// Auto-Ducking Mixer — mixes a voice track over background music with
// sidechain compression. All audio processing happens with the Web Audio
// API in this tab, so no files leave the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  depth: 12,
  threshold: 0.5,
  attack: 50,
  release: 200
}

function decodeAudio(buffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const ctx = new AudioContext()
    ctx.decodeAudioData(buffer, resolve, reject)
  })
}

function mixWithSidechain(
  voice: AudioBuffer,
  music: AudioBuffer,
  depthDb: number,
  threshold: number,
  attackMs: number,
  releaseMs: number
): AudioBuffer {
  const ctx = new AudioContext()
  const length = Math.max(voice.length, music.length)
  const mixed = ctx.createBuffer(2, length, ctx.sampleRate)

  const voiceData = [voice.getChannelData(0), voice.numberOfChannels > 1 ? voice.getChannelData(1) : voice.getChannelData(0)]
  const musicData = [music.getChannelData(0), music.numberOfChannels > 1 ? music.getChannelData(1) : music.getChannelData(0)]
  const outL = mixed.getChannelData(0)
  const outR = mixed.getChannelData(1)

  const attackSamples = Math.floor(attackMs / 1000 * ctx.sampleRate)
  const releaseSamples = Math.floor(releaseMs / 1000 * ctx.sampleRate)
  const gainReductionDb = -depthDb
  const gainReduction = Math.pow(10, gainReductionDb / 20)

  let envelope = 1
  const voiceLevel = (i: number) => {
    const l = Math.abs(voiceData[0][i] || 0)
    const r = Math.abs(voiceData[1][i] || 0)
    return Math.max(l, r)
  }

  for (let i = 0; i < length; i++) {
    const v = voiceLevel(i)
    const target = v > threshold ? gainReduction : 1

    if (target < envelope) {
      envelope -= (envelope - target) / Math.max(1, attackSamples)
    } else {
      envelope += (target - envelope) / Math.max(1, releaseSamples)
    }
    envelope = Math.min(1, Math.max(gainReduction, envelope))

    const mLeft = i < music.length ? musicData[0][i] : 0
    const mRight = i < music.length ? musicData[1][i] : 0
    const vLeft = i < voice.length ? voiceData[0][i] : 0
    const vRight = i < voice.length ? voiceData[1][i] : 0

    outL[i] = mLeft * envelope + vLeft
    outR[i] = mRight * envelope + vRight
  }

  return mixed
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

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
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
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export function StreamDuckingMixerTool() {
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [result, setResult] = useState<Blob | null>(null)
  const [resultName, setResultName] = useState('')
  const [processing, setProcessing] = useState(false)
  const [settings, set] = useToolSettings('stream-ducking-mixer', DEFAULTS)
  const voiceRef = useRef<AudioBuffer | null>(null)
  const musicRef = useRef<AudioBuffer | null>(null)

  const onVoice = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const audio = await decodeAudio(buf)
      voiceRef.current = audio
      setVoiceFile(file)
      setResult(null)
      toast.success('Voice loaded')
    } catch {
      toast.error('Could not read that audio file.')
    }
  }, [])

  const onMusic = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const audio = await decodeAudio(buf)
      musicRef.current = audio
      setMusicFile(file)
      setResult(null)
      toast.success('Music loaded')
    } catch {
      toast.error('Could not read that audio file.')
    }
  }, [])

  const voicePick = useFilePick('audio/*', false, false, onVoice)
  const musicPick = useFilePick('audio/*', false, false, onMusic)

  const render = useCallback(() => {
    if (!voiceRef.current || !musicRef.current) {
      toast.error('Upload both a voice and a music file first.')
      return
    }
    setProcessing(true)
    try {
      const mixed = mixWithSidechain(
        voiceRef.current,
        musicRef.current,
        settings.depth,
        settings.threshold,
        settings.attack,
        settings.release
      )
      const wav = audioBufferToWav(mixed)
      setResult(wav)
      setResultName(`ducked-mix-${Date.now()}.wav`)
      toast.success('Mix rendered')
    } catch {
      toast.error('Rendering failed.')
    } finally {
      setProcessing(false)
    }
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Audio stays in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Voice track</Label>
          {voicePick.input}
          <Button variant="outline" className="min-h-11 w-full" onClick={voicePick.pick}>
            {voiceFile ? `Voice: ${voiceFile.name} (${formatBytes(voiceFile.size)})` : 'Choose voice file'}
          </Button>
        </div>
        <div className="space-y-2">
          <Label>Background music</Label>
          {musicPick.input}
          <Button variant="outline" className="min-h-11 w-full" onClick={musicPick.pick}>
            {musicFile ? `Music: ${musicFile.name} (${formatBytes(musicFile.size)})` : 'Choose music file'}
          </Button>
        </div>
      </div>

      {(!voiceFile || !musicFile) && (
        <p className="text-sm text-muted-foreground">Upload both files to enable rendering.</p>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="depth">Ducking depth: −{settings.depth} dB</Label>
          </div>
          <Slider
            id="depth"
            min={0}
            max={20}
            step={1}
            value={[settings.depth]}
            onValueChange={(v) => set({ depth: v[0] })}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="threshold">Threshold: {Math.round(settings.threshold * 100)}%</Label>
          </div>
          <Slider
            id="threshold"
            min={0}
            max={1}
            step={0.05}
            value={[settings.threshold]}
            onValueChange={(v) => set({ threshold: v[0] })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="attack">Attack: {settings.attack} ms</Label>
            <Slider
              id="attack"
              min={10}
              max={500}
              step={10}
              value={[settings.attack]}
              onValueChange={(v) => set({ attack: v[0] })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="release">Release: {settings.release} ms</Label>
            <Slider
              id="release"
              min={10}
              max={500}
              step={10}
              value={[settings.release]}
              onValueChange={(v) => set({ release: v[0] })}
            />
          </div>
        </div>
      </div>

      <Button onClick={render} disabled={!voiceFile || !musicFile || processing} className="min-h-11 w-full sm:w-auto">
        {processing ? 'Rendering…' : 'Render mix'}
      </Button>

      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <audio controls src={URL.createObjectURL(result)} className="flex-1" />
          <Button variant="outline" className="min-h-11" onClick={() => downloadBlob(result, resultName)}>
            Download WAV
          </Button>
        </div>
      )}
    </div>
  )
}
