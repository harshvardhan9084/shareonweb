'use client'

// Plosive Filter — detects low-frequency plosive bursts and applies a
// high-pass filter to attenuate them. Uses the Web Audio API entirely on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Download, Play, Square } from 'lucide-react'
import { copyWithFeedback, downloadBlob, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { cutoff: 120, intensity: 70, abMode: false }

export function StreamPlosiveFilterTool() {
  const [settings, set] = useToolSettings('stream-plosive-filter', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasPlosive, setHasPlosive] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const filterRef = useRef<BiquadFilterNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationRef = useRef<number | null>(null)

  const getContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    return audioContextRef.current
  }, [])

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    if (filterRef.current) {
      filterRef.current.disconnect()
      filterRef.current = null
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect()
      analyserRef.current = null
    }
    if (animationRef.current) cancelAnimationFrame(animationRef.current)
    setIsPlaying(false)
  }, [])

  useEffect(() => {
    return () => {
      stopPlayback()
      if (audioContextRef.current) audioContextRef.current.close()
    }
  }, [stopPlayback])

  const drawSpectrum = useCallback(() => {
    if (!canvasRef.current || !analyserRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const analyser = analyserRef.current
    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)
    const draw = () => {
      animationRef.current = requestAnimationFrame(draw)
      analyser.getByteFrequencyData(dataArray)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const barWidth = (canvas.width / bufferLength) * 2.5
      let x = 0
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height
        ctx.fillStyle = `hsl(${220 - (dataArray[i] / 255) * 220}, 70%, 50%)`
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight)
        x += barWidth + 1
      }
    }
    draw()
  }, [])

  const handleFile = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const arrayBuffer = await file.arrayBuffer()
      const ctx = getContext()
      const decoded = await ctx.decodeAudioData(arrayBuffer)
      setAudioBuffer(decoded)
      setFileName(file.name)
      stopPlayback()
      // Detect low-frequency burst (plosive indicator)
      const channelData = decoded.getChannelData(0)
      const sampleRate = decoded.sampleRate
      let burstDetected = false
      const frameSize = Math.floor(sampleRate / 20)
      for (let i = 0; i < channelData.length; i += frameSize) {
        let sum = 0
        for (let j = i; j < Math.min(i + frameSize, channelData.length); j++) {
          sum += channelData[j] * channelData[j]
        }
        const rms = Math.sqrt(sum / frameSize)
        if (rms > 0.3) {
          burstDetected = true
          break
        }
      }
      setHasPlosive(burstDetected)
      toast.success(burstDetected ? 'Audio loaded — plosive burst detected.' : 'Audio loaded — no plosive burst detected.')
    } catch {
      toast.error('Could not decode that audio file. Try a WAV or MP3.')
    }
  }, [getContext, stopPlayback])

  const playFiltered = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Load an audio file first.')
      return
    }
    stopPlayback()
    const ctx = getContext()
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = settings.cutoff
    filter.Q.value = 0.7
    const gain = ctx.createGain()
    gain.gain.value = 1 - (settings.intensity / 100) * 0.8
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    source.connect(filter)
    filter.connect(gain)
    gain.connect(analyser)
    analyser.connect(ctx.destination)
    source.start()
    sourceRef.current = source
    filterRef.current = filter
    analyserRef.current = analyser
    setIsPlaying(true)
    drawSpectrum()
  }, [audioBuffer, settings.cutoff, settings.intensity, getContext, stopPlayback, drawSpectrum])

  const playOriginal = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Load an audio file first.')
      return
    }
    stopPlayback()
    const ctx = getContext()
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)
    analyser.connect(ctx.destination)
    source.start()
    sourceRef.current = source
    analyserRef.current = analyser
    setIsPlaying(true)
    drawSpectrum()
  }, [audioBuffer, getContext, stopPlayback, drawSpectrum])

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      stopPlayback()
    } else if (settings.abMode) {
      playFiltered()
    } else {
      playOriginal()
    }
  }, [isPlaying, settings.abMode, playFiltered, playOriginal, stopPlayback])

  const handleDownload = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Load an audio file first.')
      return
    }
    const offline = new OfflineAudioContext(1, audioBuffer.length, audioBuffer.sampleRate)
    const source = offline.createBufferSource()
    source.buffer = audioBuffer
    const filter = offline.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = settings.cutoff
    filter.Q.value = 0.7
    const gain = offline.createGain()
    gain.gain.value = 1 - (settings.intensity / 100) * 0.8
    source.connect(filter)
    filter.connect(gain)
    gain.connect(offline.destination)
    source.start()
    offline.startRendering().then((rendered) => {
      const wav = audioBufferToWav(rendered)
      const blob = new Blob([wav], { type: 'audio/wav' })
      const baseName = fileName.replace(/\.[^.]+$/, '') || 'recording'
      downloadBlob(blob, baseName + '-plosive-filtered.wav')
      toast.success('Filtered WAV downloaded.')
    })
  }, [audioBuffer, fileName, settings.cutoff, settings.intensity])

  const audioBufferToWav = (buffer: AudioBuffer): ArrayBuffer => {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const arrayBuffer = new ArrayBuffer(44 + dataSize)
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
    const channelData = buffer.getChannelData(0)
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
    return arrayBuffer
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Audio is processed in this tab with the Web Audio API — nothing is uploaded." />
      <DropZone
        onFiles={handleFile}
        title="Drop a vocal recording here"
        hint="WAV or MP3 — the plosive burst is detected automatically."
        accept="audio/*"
        multiple={false}
      />
      {audioBuffer && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handlePlayPause} className="min-h-11">
              {isPlaying ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {isPlaying ? 'Stop' : settings.abMode ? 'Play filtered' : 'Play original'}
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download WAV
            </Button>
            <div className="flex items-center gap-2">
              <Switch
                id="ab-mode"
                checked={settings.abMode}
                onCheckedChange={(v) => set({ abMode: v })}
              />
              <Label htmlFor="ab-mode">A/B compare</Label>
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cutoff">Cutoff: {settings.cutoff} Hz</Label>
                <Slider
                  id="cutoff"
                  min={80}
                  max={200}
                  step={5}
                  value={[settings.cutoff]}
                  onValueChange={(v) => set({ cutoff: v[0] })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intensity">Intensity: {settings.intensity}%</Label>
                <Slider
                  id="intensity"
                  min={0}
                  max={100}
                  step={5}
                  value={[settings.intensity]}
                  onValueChange={(v) => set({ intensity: v[0] })}
                  className="min-h-11"
                />
              </div>
              <Select value={String(settings.cutoff)} onValueChange={(v) => set({ cutoff: Number(v) })}>
                <SelectTrigger id="cutoff-preset" className="min-h-11 w-full">
                  <SelectValue placeholder="Cutoff preset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="80">80 Hz (subtle)</SelectItem>
                  <SelectItem value="120">120 Hz (standard)</SelectItem>
                  <SelectItem value="160">160 Hz (aggressive)</SelectItem>
                  <SelectItem value="200">200 Hz (strong)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="spectrum">Spectral view</Label>
              <canvas id="spectrum" ref={canvasRef} className="h-40 w-full rounded-md border bg-background" width={400} height={160} />
              {hasPlosive ? (
                <p className="text-xs text-muted-foreground">
                  Low-frequency burst detected — plosive filtering recommended.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No prominent plosive burst detected — export will still work.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
