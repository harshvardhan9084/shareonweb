'use client'

// Audio Reverb Simulator — loads a WAV/MP3 file, applies a convolution
// reverb with a synthetic impulse response, previews in real time, and
// exports the result as WAV. All processing happens in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  roomSize: 60,
  damping: 40,
  wet: 30,
  preDelay: 20,
  impulseType: 'hall',
}

const IMPULSE_TYPES = ['hall', 'room', 'plate', 'cathedral']

export function AudioReverbSimulatorTool() {
  const [settings, set] = useToolSettings('audio-reverb-simulator', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const convolverRef = useRef<ConvolverNode | null>(null)
  const wetGainRef = useRef<GainNode | null>(null)
  const dryGainRef = useRef<GainNode | null>(null)

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    return audioContextRef.current
  }, [])

  const createImpulseResponse = useCallback((context: BaseAudioContext, type: string, roomSize: number, damping: number) => {
    const duration = type === 'cathedral' ? 3.5 : type === 'hall' ? 2.5 : type === 'room' ? 1.2 : 1.8
    const length = Math.floor(context.sampleRate * duration)
    const impulse = context.createBuffer(2, length, context.sampleRate)
    const decayFactor = type === 'cathedral' ? 2.8 : type === 'hall' ? 2.0 : type === 'room' ? 1.2 : 1.6
    const scale = (roomSize / 100) * decayFactor + 0.3
    const dampFactor = 1 - damping / 100
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) {
        const t = i / context.sampleRate
        const envelope = Math.pow(Math.E, -t * scale) * (1 - Math.random() * 0.3)
        data[i] = (Math.random() * 2 - 1) * envelope * dampFactor
      }
    }
    return impulse
  }, [])

  const buildGraph = useCallback(() => {
    const context = getAudioContext()
    if (!audioBuffer || !context) return

    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
    }
    if (convolverRef.current) convolverRef.current.disconnect()
    if (wetGainRef.current) wetGainRef.current.disconnect()
    if (dryGainRef.current) dryGainRef.current.disconnect()

    const source = context.createBufferSource()
    source.buffer = audioBuffer

    const convolver = context.createConvolver()
    convolver.buffer = createImpulseResponse(context, settings.impulseType, settings.roomSize, settings.damping)

    const wetGain = context.createGain()
    const dryGain = context.createGain()
    const wetLevel = settings.wet / 100
    wetGain.gain.value = wetLevel
    dryGain.gain.value = 1 - wetLevel * 0.7

    const preDelay = context.createDelay(1.0)
    preDelay.delayTime.value = settings.preDelay / 1000

    source.connect(dryGain)
    dryGain.connect(context.destination)
    source.connect(preDelay)
    preDelay.connect(convolver)
    convolver.connect(wetGain)
    wetGain.connect(context.destination)

    sourceRef.current = source
    convolverRef.current = convolver
    wetGainRef.current = wetGain
    dryGainRef.current = dryGain
  }, [audioBuffer, getAudioContext, createImpulseResponse, settings])

  useEffect(() => {
    if (audioBuffer && isPlaying) {
      buildGraph()
      sourceRef.current?.start()
    }
  }, [audioBuffer, isPlaying, buildGraph])

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const context = getAudioContext()
          const buffer = await context.decodeAudioData(reader.result as ArrayBuffer)
          setAudioBuffer(buffer)
          setFileName(file.name)
          setIsPlaying(true)
          toast.success('Audio loaded — reverb preview active')
        } catch {
          toast.error('Could not decode that audio file.')
        }
      }
      reader.readAsArrayBuffer(file)
    },
    [getAudioContext]
  )

  const handleExport = useCallback(async () => {
    if (!audioBuffer) {
      toast.error('Load an audio file first.')
      return
    }
    const audioBufferToWav = (buffer: AudioBuffer): Promise<Blob> => {
      return new Promise((resolve) => {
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
        for (let c = 0; c < numChannels; c++) {
          channels.push(buffer.getChannelData(c))
        }
        let offset = 44
        for (let i = 0; i < numFrames; i++) {
          for (let c = 0; c < numChannels; c++) {
            const sample = Math.max(-1, Math.min(1, channels[c][i]))
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
            offset += 2
          }
        }
        resolve(new Blob([arrayBuffer], { type: 'audio/wav' }))
      })
    }
    setIsProcessing(true)
    try {
      const context = getAudioContext()
      const offline = new OfflineAudioContext(2, audioBuffer.length + Math.floor(context.sampleRate * 3), context.sampleRate)
      const source = offline.createBufferSource()
      source.buffer = audioBuffer
      const convolver = offline.createConvolver()
      convolver.buffer = createImpulseResponse(offline, settings.impulseType, settings.roomSize, settings.damping)
      const wetGain = offline.createGain()
      const dryGain = offline.createGain()
      const wetLevel = settings.wet / 100
      wetGain.gain.value = wetLevel
      dryGain.gain.value = 1 - wetLevel * 0.7
      const preDelay = offline.createDelay(1.0)
      preDelay.delayTime.value = settings.preDelay / 1000
      source.connect(dryGain)
      dryGain.connect(offline.destination)
      source.connect(preDelay)
      preDelay.connect(convolver)
      convolver.connect(wetGain)
      wetGain.connect(offline.destination)
      source.start()
      const rendered = await offline.startRendering()
      const wavBlob = await audioBufferToWav(rendered)
      const baseName = fileName.replace(/\.(wav|mp3)$/i, '') || 'audio'
      downloadBlob(wavBlob, `${baseName}-reverb.wav`)
      toast.success('Reverb audio exported as WAV')
    } catch {
      toast.error('Export failed — try again.')
    } finally {
      setIsProcessing(false)
    }
  }, [audioBuffer, fileName, getAudioContext, createImpulseResponse, settings])

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    setIsPlaying(false)
  }, [])

  useEffect(() => {
    return () => {
      stopPlayback()
      audioContextRef.current?.close()
    }
  }, [stopPlayback])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio is processed in this tab with the Web Audio API. Nothing is uploaded." />
      {!audioBuffer ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop your audio here"
          hint="WAV or MP3"
          accept="audio/wav,audio/mpeg"
          multiple={false}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">{fileName}</p>
              <p className="text-sm text-muted-foreground">
                {isPlaying ? 'Preview playing…' : 'Preview stopped'}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => (isPlaying ? stopPlayback() : setIsPlaying(true))}
              >
                {isPlaying ? 'Stop' : 'Play'}
              </Button>
              <Button onClick={handleExport} disabled={isProcessing} className="min-h-11">
                {isProcessing ? 'Exporting…' : 'Export WAV'}
              </Button>
            </div>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="room-size">Room size: {settings.roomSize}%</Label>
              <Slider
                id="room-size"
                min={0}
                max={100}
                step={1}
                value={[settings.roomSize]}
                onValueChange={(v) => set({ roomSize: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="damping">Damping: {settings.damping}%</Label>
              <Slider
                id="damping"
                min={0}
                max={100}
                step={1}
                value={[settings.damping]}
                onValueChange={(v) => set({ damping: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wet-mix">Wet/dry mix: {settings.wet}% wet</Label>
              <Slider
                id="wet-mix"
                min={0}
                max={100}
                step={1}
                value={[settings.wet]}
                onValueChange={(v) => set({ wet: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pre-delay">Pre-delay: {settings.preDelay} ms</Label>
              <Slider
                id="pre-delay"
                min={0}
                max={200}
                step={5}
                value={[settings.preDelay]}
                onValueChange={(v) => set({ preDelay: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="impulse-type">Impulse response</Label>
              <Select
                value={settings.impulseType}
                onValueChange={(v: string) => set({ impulseType: v })}
              >
                <SelectTrigger id="impulse-type" className="min-h-11 w-full sm:w-56">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {IMPULSE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
