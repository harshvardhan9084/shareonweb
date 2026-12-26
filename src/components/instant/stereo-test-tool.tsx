'use client'

// Stereo Test — left/right channel verification tones and an animated pan sweep.
// Uses the Web Audio API entirely in this tab; nothing leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Pause, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type TestMode = 'left' | 'right' | 'pan'

export function StereoTestTool() {
  const [mode, setMode] = useState<TestMode>('left')
  const [playing, setPlaying] = useState(false)
  const [statusText, setStatusText] = useState('Ready')
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const panRef = useRef<StereoPannerNode | null>(null)
  const panTimerRef = useRef<number | null>(null)
  const panPosRef = useRef(-1)

  const settings = useToolSettings('sow-stereo-test-settings-v1', { volume: 50 })

  const stop = useCallback(() => {
    if (panTimerRef.current !== null) {
      window.clearInterval(panTimerRef.current)
      panTimerRef.current = null
    }
    if (oscRef.current) {
      try { oscRef.current.stop() } catch { /* already stopped */ }
      oscRef.current.disconnect()
      oscRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (panRef.current) {
      panRef.current.disconnect()
      panRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setPlaying(false)
    setStatusText('Stopped')
  }, [])

  const play = useCallback(() => {
    stop()
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    audioCtxRef.current = ctx
    const gain = ctx.createGain()
    gain.gain.value = Math.max(0, Math.min(1, settings.volume / 100))
    gain.connect(ctx.destination)
    gainRef.current = gain

    if (mode === 'pan') {
      const pan = ctx.createStereoPanner()
      pan.pan.value = -1
      pan.connect(gain)
      panRef.current = pan
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 440
      osc.connect(pan)
      osc.start()
      oscRef.current = osc
      panPosRef.current = -1
      panTimerRef.current = window.setInterval(() => {
        const next = panPosRef.current + 0.1
        if (next > 1) {
          panPosRef.current = -1
          pan.pan.value = -1
          setStatusText('Pan: Left → Right (looping)')
        } else {
          panPosRef.current = next
          pan.pan.value = next
          setStatusText(`Pan: ${next < 0 ? 'Left' : next > 0 ? 'Right' : 'Center'} (${Math.round(Math.abs(next) * 100)}%)`)
        }
      }, 100)
      setStatusText('Pan: Left → Right (looping)')
    } else {
      const pan = ctx.createStereoPanner()
      pan.pan.value = mode === 'left' ? -1 : 1
      pan.connect(gain)
      panRef.current = pan
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 440
      osc.connect(pan)
      osc.start()
      oscRef.current = osc
      setStatusText(mode === 'left' ? 'Tone playing: LEFT channel only' : 'Tone playing: RIGHT channel only')
    }
    setPlaying(true)
  }, [mode, settings.volume, stop])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const modeButton = (m: TestMode, label: string, desc: string) => (
    <Button
      variant={mode === m ? 'default' : 'outline'}
      className="min-h-11 flex-1"
      onClick={() => { stop(); setMode(m) }}
      aria-pressed={mode === m}
    >
      {label}
      <span className="sr-only">{desc}</span>
    </Button>
  )

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All audio is synthesized in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Test mode</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          {modeButton('left', 'Left', 'Play a tone in the left channel only')}
          {modeButton('right', 'Right', 'Play a tone in the right channel only')}
          {modeButton('pan', 'Pan Sweep', 'Sweep a tone from left to right')}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="volume">Volume</Label>
          <span className="text-sm text-muted-foreground">{settings.volume}%</span>
        </div>
        <Slider
          id="volume"
          min={0}
          max={100}
          step={1}
          value={[settings.volume]}
          onValueChange={(v) => settings.setVolume(v[0])}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button
          onClick={playing ? stop : play}
          className="min-h-11 flex-1 sm:flex-none sm:min-w-36"
        >
          {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {playing ? 'Stop' : 'Play'}
        </Button>
        <Badge variant="secondary" className="min-h-8 px-3">
          <Volume2 className="mr-1 h-3.5 w-3.5" />
          {statusText}
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">
        Use headphones for the clearest result. If you hear the tone only on one side during the pan sweep,
        your channels may be swapped or one side may be silent.
      </p>
    </div>
  )
}
