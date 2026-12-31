'use client'

// Dwell Angle Audio Meter — synthesizes a click train that mimics the points
// opening/closing frequency for classic engines at a set RPM. All audio is
// generated in the browser with WebAudio; nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { cylinders: 8, rpm: 800, dwell: 60 }

function buildClickWav(cylinders: number, rpm: number, dwell: number, durationSec = 5): Blob {
  const sampleRate = 44100
  const totalSamples = Math.floor(sampleRate * durationSec)
  const buffer = new ArrayBuffer(totalSamples * 2)
  const view = new DataView(buffer)

  const pointsPerRev = cylinders / 2
  const revsPerSec = rpm / 60
  const clicksPerSec = pointsPerRev * revsPerSec
  const clickInterval = sampleRate / clicksPerSec
  const dwellSamples = Math.floor(clickInterval * (dwell / 100))

  for (let i = 0; i < totalSamples; i++) {
    const posInCycle = i % clickInterval
    let sample = 0
    if (posInCycle < dwellSamples) {
      // Simulate a sharp "tick" with quick decay.
      const env = Math.exp(-posInCycle / (sampleRate * 0.0004))
      sample = Math.sin((posInCycle / dwellSamples) * Math.PI) * env * 0.8
    }
    view.setInt16(i * 2, Math.max(-32768, Math.min(32767, sample * 32767)), true)
  }

  const wavHeader = new ArrayBuffer(44)
  const headerView = new DataView(wavHeader)
  headerView.setUint8(0, 0x52) // 'R'
  headerView.setUint8(1, 0x49) // 'I'
  headerView.setUint8(2, 0x46) // 'F'
  headerView.setUint8(3, 0x46) // 'F'
  headerView.setUint32(4, 36 + totalSamples * 2, true)
  headerView.setUint8(8, 0x57) // 'W'
  headerView.setUint8(9, 0x41) // 'A'
  headerView.setUint8(10, 0x56) // 'V'
  headerView.setUint8(11, 0x45) // 'E'
  headerView.setUint8(12, 0x66) // 'f'
  headerView.setUint8(13, 0x6d) // 'm'
  headerView.setUint8(14, 0x74) // 't'
  headerView.setUint8(15, 0x20) // ' '
  headerView.setUint32(16, 16, true)
  headerView.setUint16(20, 1, true)
  headerView.setUint16(22, 1, true)
  headerView.setUint32(24, sampleRate, true)
  headerView.setUint32(28, sampleRate * 2, true)
  headerView.setUint16(32, 2, true)
  headerView.setUint16(34, 16, true)
  headerView.setUint8(36, 0x64) // 'd'
  headerView.setUint8(37, 0x61) // 'a'
  headerView.setUint8(38, 0x74) // 't'
  headerView.setUint8(39, 0x61) // 'a'
  headerView.setUint32(40, totalSamples * 2, true)

  return new Blob([wavHeader, buffer], { type: 'audio/wav' })
}

export function DwellAngleAudioMeterTool() {
  const [settings, set] = useToolSettings('dwell-angle-audio-meter', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)

  const clampRpm = (v: number) => Math.max(100, Math.min(12000, v))

  const buildAudioBuffer = useCallback((cylinders: number, rpm: number, dwell: number): AudioBuffer => {
    const ctx = audioCtxRef.current ?? new AudioContext()
    audioCtxRef.current = ctx
    const sampleRate = ctx.sampleRate
    const durationSec = 5
    const totalSamples = Math.floor(sampleRate * durationSec)
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate)
    const data = buffer.getChannelData(0)

    const pointsPerRev = cylinders / 2
    const revsPerSec = rpm / 60
    const clicksPerSec = pointsPerRev * revsPerSec
    const clickInterval = sampleRate / clicksPerSec
    const dwellSamples = Math.floor(clickInterval * (dwell / 100))

    for (let i = 0; i < totalSamples; i++) {
      const posInCycle = i % clickInterval
      let sample = 0
      if (posInCycle < dwellSamples) {
        const env = Math.exp(-posInCycle / (sampleRate * 0.0004))
        sample = Math.sin((posInCycle / dwellSamples) * Math.PI) * env * 0.8
      }
      data[i] = sample
    }

    return buffer
  }, [])

  const stop = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const play = useCallback(() => {
    const rpm = clampRpm(Number(settings.rpm) || 0)
    const cylinders = Math.max(1, Math.min(16, Number(settings.cylinders) || 0))
    const dwell = Math.max(1, Math.min(100, Number(settings.dwell) || 0))

    if (!cylinders) {
      toast.error('Enter a valid cylinder count.')
      return
    }
    if (!rpm) {
      toast.error('Enter a valid RPM.')
      return
    }
    if (dwell > 80) {
      toast.warning('Dwell above 80% — this is unusually high for most engines.')
    }

    if (isPlaying) {
      stop()
      return
    }

    const ctx = audioCtxRef.current ?? new AudioContext()
    audioCtxRef.current = ctx
    const buffer = buildAudioBuffer(cylinders, rpm, dwell)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
    sourceRef.current = source
    setIsPlaying(true)

    source.onended = () => {
      setIsPlaying(false)
      sourceRef.current = null
    }
  }, [settings, isPlaying, buildAudioBuffer, stop])

  useEffect(() => {
    return () => {
      stop()
      audioCtxRef.current?.close()
    }
  }, [stop])

  const download = useCallback(() => {
    const rpm = clampRpm(Number(settings.rpm) || 0)
    const cylinders = Math.max(1, Math.min(16, Number(settings.cylinders) || 0))
    const dwell = Math.max(1, Math.min(100, Number(settings.dwell) || 0))

    if (!cylinders) {
      toast.error('Enter a valid cylinder count.')
      return
    }
    if (!rpm) {
      toast.error('Enter a valid RPM.')
      return
    }
    if (dwell > 80) {
      toast.warning('Dwell above 80% — this is unusually high for most engines.')
    }

    const blob = buildClickWav(cylinders, rpm, dwell)
    downloadBlob(blob, `dwell-angle-${cylinders}cyl-${rpm}rpm.wav`)
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No audio ever leaves your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="cylinders">Cylinders</Label>
          <Input
            id="cylinders"
            type="number"
            min={1}
            max={16}
            value={settings.cylinders}
            onChange={(e) => set({ cylinders: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rpm">RPM (100–12000)</Label>
          <Input
            id="rpm"
            type="number"
            min={100}
            max={12000}
            value={settings.rpm}
            onChange={(e) => set({ rpm: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dwell">Dwell %</Label>
          <Input
            id="dwell"
            type="number"
            min={1}
            max={100}
            value={settings.dwell}
            onChange={(e) => set({ dwell: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={play} className="min-h-11 flex-1 sm:flex-none">
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1 sm:flex-none">
          Download WAV
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Cylinders ÷ 2 × RPM ÷ 60 = clicks per second. Dwell % sets how long the
        points stay closed in each cycle.
      </p>
    </div>
  )
}
