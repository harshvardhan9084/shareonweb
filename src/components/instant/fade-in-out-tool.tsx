'use client'

// Audio Fader — applies fade-in and fade-out curves to a WAV file.
// All processing happens on-device via Web Audio API; no file ever leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileAudio, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FadeInOutTool() {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-fade-in-out-settings-v1', { fadeIn: 1.0, fadeOut: 1.5 })

  const handleFile = useCallback(async (file: File) => {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const audioCtx = new AudioContext()
      const decoded = await audioCtx.decodeAudioData(arrayBuffer)
      setAudioBuffer(decoded)
      setFileName(file.name)
      toast.success('Audio loaded — ready to fade.')
    } catch {
      toast.error('Could not read that WAV file.')
      setAudioBuffer(null)
      setFileName('')
    }
  }, [])

  const fadeInSamples = useMemo(() => {
    if (!audioBuffer || !settings.fadeIn) return 0
    return Math.min(Math.floor(settings.fadeIn * audioBuffer.sampleRate), audioBuffer.length)
  }, [audioBuffer, settings.fadeIn])

  const fadeOutSamples = useMemo(() => {
    if (!audioBuffer || !settings.fadeOut) return 0
    return Math.min(Math.floor(settings.fadeOut * audioBuffer.sampleRate), audioBuffer.length)
  }, [audioBuffer, settings.fadeOut])

  const renderWaveform = useCallback(() => {
    if (!audioBuffer) return null
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 120
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const data = audioBuffer.getChannelData(0)
    const step = Math.max(1, Math.floor(data.length / 1000))
    const peaks: number[] = []
    for (let i = 0; i < data.length; i += step) {
      let max = 0
      for (let j = i; j < Math.min(i + step, data.length); j++) {
        max = Math.max(max, Math.abs(data[j]))
      }
      peaks.push(max)
    }
    ctx.fillStyle = '#18181b'
    ctx.fillRect(0, 0, 640, 120)
    const barW = 640 / peaks.length
    peaks.forEach((peak, i) => {
      const x = i * barW
      const h = peak * 100
      const isFadeZone = i < (fadeInSamples / step) || i > peaks.length - (fadeOutSamples / step)
      ctx.fillStyle = isFadeZone ? '#3b82f6' : '#71717a'
      ctx.fillRect(x, 60 - h / 2, barW - 1, h)
    })
    return canvas.toDataURL()
  }, [audioBuffer, fadeInSamples, fadeOutSamples])

  const waveformUrl = useMemo(() => renderWaveform(), [renderWaveform])

  const exportAudio = useCallback(async () => {
    if (!audioBuffer) {
      toast.error('Drop a WAV file first.')
      return
    }
    const ctx = new OfflineAudioContext(1, audioBuffer.length, audioBuffer.sampleRate)
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    const gain = ctx.createGain()
    if (fadeInSamples > 0) {
      gain.gain.setValueAtTime(0, 0)
      gain.gain.linearRampToValueAtTime(1, fadeInSamples / audioBuffer.sampleRate)
    }
    if (fadeOutSamples > 0) {
      const fadeOutStart = (audioBuffer.length - fadeOutSamples) / audioBuffer.sampleRate
      gain.gain.setValueAtTime(1, fadeOutStart)
      gain.gain.linearRampToValueAtTime(0, audioBuffer.duration)
    }
    source.connect(gain)
    gain.connect(ctx.destination)
    source.start()
    const rendered = await ctx.startRendering()
    const wav = encodeWav(rendered)
    const base = safeFilename(fileName.replace(/\.wav$/i, '') || 'audio')
    downloadBlob(new Blob([wav], { type: 'audio/wav' }), `${base}-faded.wav`)
    toast.success('Faded WAV downloaded.')
  }, [audioBuffer, fileName, fadeInSamples, fadeOutSamples])

  const encodeWav = (buffer: AudioBuffer) => {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const bufferSize = 44 + dataSize
    const arrayBuffer = new ArrayBuffer(bufferSize)
    const view = new DataView(arrayBuffer)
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
    const data = buffer.getChannelData(0)
    let offset = 44
    for (let i = 0; i < data.length; i++) {
      const s = Math.max(-1, Math.min(1, data[i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
    return new Uint8Array(arrayBuffer)
  }

  const clearAll = () => {
    setAudioBuffer(null)
    setFileName('')
    toast.info('Cleared.')
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio is processed entirely in this tab. Nothing is uploaded." />
      {!audioBuffer ? (
        <DropZone onFileAccepted={handleFile} accept="audio/wav,audio/x-wav,.wav" label="Drop a WAV file here" />
      ) : (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileAudio className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate text-sm font-medium">{fileName}</span>
            </div>
            <Badge variant="outline" className="shrink-0">
              {(audioBuffer.duration).toFixed(1)}s
            </Badge>
          </div>
          {waveformUrl && (
            <img src={waveformUrl} alt="Waveform preview with fade zones" className="w-full rounded-md border" />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="fade-in">Fade-in: {settings.fadeIn.toFixed(1)}s</Label>
              <Slider
                id="fade-in"
                min={0}
                max={5}
                step={0.1}
                value={[settings.fadeIn]}
                onValueChange={(v) => settings.set({ fadeIn: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fade-out">Fade-out: {settings.fadeOut.toFixed(1)}s</Label>
              <Slider
                id="fade-out"
                min={0}
                max={5}
                step={0.1}
                value={[settings.fadeOut]}
                onValueChange={(v) => settings.set({ fadeOut: v[0] })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={exportAudio} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Export Faded WAV
            </Button>
            <Button variant="outline" onClick={clearAll} className="min-h-11">
              <Trash2 className="mr-2 h-4 w-4" /> Clear
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}