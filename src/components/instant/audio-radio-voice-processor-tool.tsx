'use client'

// Radio Voice Processor — simulates a radio broadcast chain (highpass, compressor,
// limiter, AM bandpass, waveshaper, gain) on a local voice recording. All audio
// processing happens in this tab via the Web Audio API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  preset: 'DJ',
  ratio: 8,
  limiterThreshold: -6,
  makeupGain: 4,
}

const PRESETS: Record<string, { ratio: number; limiterThreshold: number; makeupGain: number }> = {
  'DJ': { ratio: 8, limiterThreshold: -6, makeupGain: 4 },
  'Cheap Walkie': { ratio: 14, limiterThreshold: -12, makeupGain: 8 },
  'Tight Studio': { ratio: 4, limiterThreshold: -3, makeupGain: 2 },
}

export function AudioRadioVoiceProcessorTool() {
  const [settings, set] = useToolSettings('audio-radio-voice-processor', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [inputLevel, setInputLevel] = useState(-Infinity)
  const [outputLevel, setOutputLevel] = useState(-Infinity)
  const [isQuiet, setIsQuiet] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const analyserInRef = useRef<AnalyserNode | null>(null)
  const analyserOutRef = useRef<AnalyserNode | null>(null)
  const meterRafRef = useRef<number>(0)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    const arrayBuffer = await file.arrayBuffer()
    const ctx = audioCtxRef.current ?? new AudioContext()
    audioCtxRef.current = ctx
    try {
      const buffer = await ctx.decodeAudioData(arrayBuffer)
      setAudioBuffer(buffer)
      setFileName(file.name)
      setProcessedBlob(null)
      // Quick silence check: peak level of the raw buffer
      const data = buffer.getChannelData(0)
      let peak = 0
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i])
        if (abs > peak) peak = abs
      }
      const db = peak > 0 ? 20 * Math.log10(peak) : -Infinity
      setIsQuiet(db < -50)
      if (db < -50) toast.warning('Input is below -50 dB — might be too quiet.')
    } catch {
      toast.error('Could not decode that audio file.')
    }
  }, [])

  const processAudio = useCallback(async () => {
    if (!audioBuffer || !audioCtxRef.current) return
    const ctx = audioCtxRef.current
    setIsProcessing(true)
    setProcessedBlob(null)

    try {
      // Build offline context for processing
      const offlineCtx = new OfflineAudioContext(1, audioBuffer.length, audioBuffer.sampleRate)
      const source = offlineCtx.createBufferSource()
      source.buffer = audioBuffer

      // Highpass at 120 Hz
      const highpass = offlineCtx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.value = 120

      // Compressor with adjustable ratio
      const compressor = offlineCtx.createDynamicsCompressor()
      compressor.threshold.value = -24
      compressor.knee.value = 12
      compressor.ratio.value = settings.ratio
      compressor.attack.value = 0.003
      compressor.release.value = 0.25

      // Limiter (compressor with high ratio, low threshold)
      const limiter = offlineCtx.createDynamicsCompressor()
      limiter.threshold.value = settings.limiterThreshold
      limiter.knee.value = 0
      limiter.ratio.value = 20
      limiter.attack.value = 0.001
      limiter.release.value = 0.05

      // AM bandpass 300 Hz – 3 kHz
      const bandpass = offlineCtx.createBiquadFilter()
      bandpass.type = 'bandpass'
      bandpass.frequency.value = 1000
      bandpass.Q.value = 0.7

      // Waveshaper for subtle distortion
      const shaper = offlineCtx.createWaveShaper()
      const curve = new Float32Array(256)
      for (let i = 0; i < 256; i++) {
        const x = (i / 128) - 1
        curve[i] = Math.tanh(2.5 * x)
      }
      shaper.curve = curve
      shaper.oversample = '2x'

      // Final gain
      const gain = offlineCtx.createGain()
      gain.gain.value = Math.pow(10, settings.makeupGain / 20)

      source.connect(highpass)
      highpass.connect(compressor)
      compressor.connect(limiter)
      limiter.connect(bandpass)
      bandpass.connect(shaper)
      shaper.connect(gain)
      gain.connect(offlineCtx.destination)

      source.start()
      const rendered = await offlineCtx.startRendering()

      // Encode to WAV
      const numChannels = 1
      const sampleRate = rendered.sampleRate
      const numFrames = rendered.length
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
      view.setUint16(20, 1, true) // PCM
      view.setUint16(22, numChannels, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * blockAlign, true)
      view.setUint16(32, blockAlign, true)
      view.setUint16(34, bytesPerSample * 8, true)
      writeString(36, 'data')
      view.setUint32(40, dataSize, true)

      const channelData = rendered.getChannelData(0)
      let offset = 44
      for (let i = 0; i < numFrames; i++) {
        let sample = Math.max(-1, Math.min(1, channelData[i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }

      const blob = new Blob([arrayBuffer], { type: 'audio/wav' })
      setProcessedBlob(blob)
      toast.success('Processing complete.')
    } catch {
      toast.error('Processing failed.')
    } finally {
      setIsProcessing(false)
    }
  }, [audioBuffer, settings])

  // Live meters
  useEffect(() => {
    if (!audioBuffer || !audioCtxRef.current) return
    const ctx = audioCtxRef.current
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer

    const analyserIn = ctx.createAnalyser()
    analyserIn.fftSize = 2048
    const analyserOut = ctx.createAnalyser()
    analyserOut.fftSize = 2048

    // Build the same chain for monitoring
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 120
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -24
    compressor.knee.value = 12
    compressor.ratio.value = settings.ratio
    compressor.attack.value = 0.003
    compressor.release.value = 0.25
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = settings.limiterThreshold
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.001
    limiter.release.value = 0.05
    const bandpass = ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.value = 1000
    bandpass.Q.value = 0.7
    const shaper = ctx.createWaveShaper()
    const curve = new Float32Array(256)
    for (let i = 0; i < 256; i++) {
      const x = (i / 128) - 1
      curve[i] = Math.tanh(2.5 * x)
    }
    shaper.curve = curve
    shaper.oversample = '2x'
    const gain = ctx.createGain()
    gain.gain.value = Math.pow(10, settings.makeupGain / 20)

    source.connect(highpass)
    highpass.connect(compressor)
    compressor.connect(limiter)
    limiter.connect(bandpass)
    bandpass.connect(shaper)
    shaper.connect(gain)
    gain.connect(analyserOut)
    highpass.connect(analyserIn)
    analyserOut.connect(ctx.destination)

    sourceRef.current = source
    analyserInRef.current = analyserIn
    analyserOutRef.current = analyserOut
    source.start()

    const dataIn = new Uint8Array(analyserIn.frequencyBinCount)
    const dataOut = new Uint8Array(analyserOut.frequencyBinCount)

    const updateMeters = () => {
      if (!analyserInRef.current || !analyserOutRef.current) return
      analyserInRef.current.getByteTimeDomainData(dataIn)
      analyserOutRef.current.getByteTimeDomainData(dataOut)
      let peakIn = 0
      let peakOut = 0
      for (let i = 0; i < dataIn.length; i++) {
        const v = Math.abs((dataIn[i] - 128) / 128)
        if (v > peakIn) peakIn = v
      }
      for (let i = 0; i < dataOut.length; i++) {
        const v = Math.abs((dataOut[i] - 128) / 128)
        if (v > peakOut) peakOut = v
      }
      const dbIn = peakIn > 0 ? 20 * Math.log10(peakIn) : -Infinity
      const dbOut = peakOut > 0 ? 20 * Math.log10(peakOut) : -Infinity
      setInputLevel(dbIn)
      setOutputLevel(dbOut)
      meterRafRef.current = requestAnimationFrame(updateMeters)
    }

    meterRafRef.current = requestAnimationFrame(updateMeters)

    return () => {
      cancelAnimationFrame(meterRafRef.current)
      try {
        source.stop()
      } catch { /* already stopped */ }
      source.disconnect()
    }
  }, [audioBuffer, settings])

  const applyPreset = (preset: string) => {
    const p = PRESETS[preset]
    if (p) set({ preset, ...p })
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Audio is processed in this tab with the Web Audio API — nothing is uploaded." />

      {!audioBuffer ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a voice recording"
          hint="WAV, MP3, or any browser-decodable audio"
          accept="audio/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">Source: {fileName}</p>
            {isQuiet && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                Quiet input (below -50 dB)
              </span>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="preset-select">Preset</Label>
              <Select value={settings.preset} onValueChange={applyPreset}>
                <SelectTrigger id="preset-select" className="min-h-11">
                  <SelectValue placeholder="Choose a preset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DJ">DJ</SelectItem>
                  <SelectItem value="Cheap Walkie">Cheap Walkie</SelectItem>
                  <SelectItem value="Tight Studio">Tight Studio</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ratio-slider">Compressor Ratio: {settings.ratio}:1</Label>
              <Slider
                id="ratio-slider"
                min={1}
                max={20}
                step={1}
                value={[settings.ratio]}
                onValueChange={(v) => set({ ratio: v[0], preset: 'Custom' })}
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="limiter-slider">Limiter Threshold: {settings.limiterThreshold} dB</Label>
              <Slider
                id="limiter-slider"
                min={-24}
                max={0}
                step={1}
                value={[settings.limiterThreshold]}
                onValueChange={(v) => set({ limiterThreshold: v[0], preset: 'Custom' })}
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="makeup-slider">Makeup Gain: {settings.makeupGain} dB</Label>
              <Slider
                id="makeup-slider"
                min={0}
                max={12}
                step={1}
                value={[settings.makeupGain]}
                onValueChange={(v) => set({ makeupGain: v[0], preset: 'Custom' })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border bg-background p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Input Level</p>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, ((inputLevel + 60) / 60) * 100))}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{inputLevel === -Infinity ? '-∞' : inputLevel.toFixed(1)} dB</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Output Level</p>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, ((outputLevel + 60) / 60) * 100))}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{outputLevel === -Infinity ? '-∞' : outputLevel.toFixed(1)} dB</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={processAudio} disabled={isProcessing} className="min-h-11">
              {isProcessing ? 'Processing…' : 'Process to WAV'}
            </Button>
            {processedBlob && (
              <DownloadAllButton files={[{ name: `${fileName.replace(/\.[^/.]+$/, '')}-radio.wav`, blob: processedBlob }]} archiveName="radio-voice.wav" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
