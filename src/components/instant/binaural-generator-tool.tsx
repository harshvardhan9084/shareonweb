'use client'
// Binaural Beat Generator — creates left/right frequency beats for focus sessions.
// Uses the Web Audio API entirely on-device; no audio leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Play, Square, Download } from 'lucide-react'

const DEFAULTS = { base: 200, beat: 10 }

type Preset = { name: string; beat: number; base: number }
const PRESETS: Preset[] = [
  { name: 'Delta', beat: 2, base: 140 },
  { name: 'Theta', beat: 5, base: 160 },
  { name: 'Alpha', beat: 10, base: 200 },
  { name: 'Beta', beat: 20, base: 240 },
]

export function BinauralGeneratorTool() {
  const [settings, set] = useToolSettings('binaural-generator', DEFAULTS)
  const [playing, setPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscLeftRef = useRef<OscillatorNode | null>(null)
  const oscRightRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const stop = useCallback(() => {
    oscLeftRef.current?.stop()
    oscRightRef.current?.stop()
    oscLeftRef.current?.disconnect()
    oscRightRef.current?.disconnect()
    gainRef.current?.disconnect()
    audioCtxRef.current?.close()
    oscLeftRef.current = null
    oscRightRef.current = null
    gainRef.current = null
    audioCtxRef.current = null
    setPlaying(false)
  }, [])

  const play = useCallback(() => {
    if (playing) {
      stop()
      return
    }
    if (!settings.base || !settings.beat) {
      toast.error('Set a base frequency and beat rate first.')
      return
    }
    try {
      const ctx = new AudioContext()
      const left = ctx.createOscillator()
      const right = ctx.createOscillator()
      const gain = ctx.createGain()
      left.type = 'sine'
      right.type = 'sine'
      left.frequency.value = settings.base
      right.frequency.value = settings.base + settings.beat
      gain.gain.value = 0.25
      left.connect(gain)
      right.connect(gain)
      gain.connect(ctx.destination)
      left.start()
      right.start()
      audioCtxRef.current = ctx
      oscLeftRef.current = left
      oscRightRef.current = right
      gainRef.current = gain
      setPlaying(true)
    } catch {
      toast.error('Could not start audio. Check your browser permissions.')
    }
  }, [playing, settings, stop])

  const download = useCallback(() => {
    const duration = 30
    const sampleRate = 44100
    const totalSamples = sampleRate * duration
    const buffer = new ArrayBuffer(totalSamples * 4)
    const view = new DataView(buffer)
    let index = 0
    const twoPi = Math.PI * 2
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate
      const left = Math.sin(twoPi * settings.base * t) * 0.5
      const right = Math.sin(twoPi * (settings.base + settings.beat) * t) * 0.5
      const sample = (left + right) / 2
      view.setFloat32(index, sample, true)
      index += 4
    }
    const header = new ArrayBuffer(44)
    const headerView = new DataView(header)
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) headerView.setUint8(offset + i, str.charCodeAt(i))
    }
    writeString(0, 'RIFF')
    headerView.setUint32(4, 36 + buffer.byteLength, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    headerView.setUint32(16, 16, true)
    headerView.setUint16(20, 1, true)
    headerView.setUint16(22, 1, true)
    headerView.setUint32(24, sampleRate, true)
    headerView.setUint32(28, sampleRate * 2, true)
    headerView.setUint16(32, 2, true)
    headerView.setUint16(34, 32, true)
    writeString(36, 'data')
    headerView.setUint32(40, buffer.byteLength, true)
    const wav = new Blob([header, buffer], { type: 'audio/wav' })
    downloadBlob(wav, `binaural-${settings.base}-${settings.beat}hz.wav`)
    toast.success('WAV file downloaded.')
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Audio is generated in this tab with the Web Audio API — nothing is recorded or uploaded." />

      <div className="space-y-4">
        <div>
          <Label htmlFor="base-freq">Base frequency: {settings.base} Hz</Label>
          <Slider
            id="base-freq"
            value={[settings.base]}
            min={80}
            max={500}
            step={1}
            className="min-h-11"
            onValueChange={(v) => set({ base: v[0] })}
          />
        </div>
        <div>
          <Label htmlFor="beat-rate">Beat rate: {settings.beat} Hz</Label>
          <Slider
            id="beat-rate"
            value={[settings.beat]}
            min={0.5}
            max={30}
            step={0.5}
            className="min-h-11"
            onValueChange={(v) => set({ beat: v[0] })}
          />
        </div>
        <div>
          <Label htmlFor="preset">Preset</Label>
          <Select value="" onValueChange={(v) => {
            const p = PRESETS.find((x) => x.name === v)
            if (p) set({ base: p.base, beat: p.beat })
          }}>
            <SelectTrigger id="preset" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={play} className="min-h-11">
          {playing ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {playing ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download WAV
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Use headphones to hear the beat effect. The download is a 30-second stereo WAV file.
      </p>
    </div>
  )
}
