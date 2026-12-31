'use client'

// Audio Fader — applies fade-in and fade-out curves to a WAV file.
// Uses the Web Audio API to decode and re-encode the audio entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fadeIn: 1, fadeOut: 2 }

function encodeWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels
  const sampleRate = audioBuffer.sampleRate
  const numFrames = audioBuffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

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
    channels.push(audioBuffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function FadeInOutTool() {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [processed, setProcessed] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [settings, set] = useToolSettings('fade-in-out', DEFAULTS)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const arrayBuffer = await file.arrayBuffer()
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new AudioCtx()
      const decoded = await ctx.decodeAudioData(arrayBuffer)
      setAudioBuffer(decoded)
      setProcessed(null)
      setAudioUrl(null)
      toast.success('Audio loaded — set your fades.')
    } catch {
      toast.error('Could not read that file. Please use a WAV file.')
    }
  }, [])

  const applyFades = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Pick a WAV file first.')
      return
    }

    const numChannels = audioBuffer.numberOfChannels
    const sampleRate = audioBuffer.sampleRate
    const fadeInSamples = Math.floor(settings.fadeIn * sampleRate)
    const fadeOutSamples = Math.floor(settings.fadeOut * sampleRate)
    const totalSamples = audioBuffer.length

    const newBuffer = new AudioBuffer({ numberOfChannels: numChannels, length: totalSamples, sampleRate })

    for (let ch = 0; ch < numChannels; ch++) {
      const data = audioBuffer.getChannelData(ch)
      const newData = newBuffer.getChannelData(ch)
      for (let i = 0; i < totalSamples; i++) {
        let gain = 1
        if (i < fadeInSamples && fadeInSamples > 0) {
          gain = i / fadeInSamples
        }
        if (i >= totalSamples - fadeOutSamples && fadeOutSamples > 0) {
          gain = Math.min(gain, (totalSamples - 1 - i) / fadeOutSamples)
        }
        newData[i] = data[i] * gain
      }
    }

    const blob = encodeWav(newBuffer)
    setProcessed(blob)
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    const url = URL.createObjectURL(blob)
    setAudioUrl(url)
    toast.success('Fades applied.')
  }, [audioBuffer, settings.fadeIn, settings.fadeOut, audioUrl])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio is processed in this tab with the Web Audio API — nothing leaves your device." />

      <DropZone
        onFiles={handleFiles}
        title={audioBuffer ? 'WAV loaded — adjust fades below' : 'Drop a WAV file here'}
        hint="16-bit PCM WAV files work best"
        accept="audio/wav,.wav"
        multiple={false}
      />

      <div className="space-y-4 rounded-lg border bg-background p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="fade-in">Fade-in</Label>
            <span className="text-sm text-muted-foreground">{settings.fadeIn}s</span>
          </div>
          <Slider
            id="fade-in"
            min={0}
            max={10}
            step={0.5}
            value={[settings.fadeIn]}
            onValueChange={(value) => set({ fadeIn: value[0] })}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="fade-out">Fade-out</Label>
            <span className="text-sm text-muted-foreground">{settings.fadeOut}s</span>
          </div>
          <Slider
            id="fade-out"
            min={0}
            max={10}
            step={0.5}
            value={[settings.fadeOut]}
            onValueChange={(value) => set({ fadeOut: value[0] })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={applyFades} className="min-h-11 flex-1" disabled={!audioBuffer}>
          Apply Fades
        </Button>
        {processed && (
          <DownloadAllButton files={[{ name: 'faded.wav', blob: processed }]} archiveName="faded-audio.zip" />
        )}
      </div>

      {audioUrl && processed && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <audio controls src={audioUrl} className="w-full" />
        </div>
      )}
    </div>
  )
}
