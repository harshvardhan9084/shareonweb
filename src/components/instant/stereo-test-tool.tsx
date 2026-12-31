'use client'

// Stereo Test — left/right channel verification tones and a pan sweep.
// Uses the Web Audio API entirely on-device; nothing leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'left' as 'left' | 'right' | 'pan',
  frequency: 440,
  volume: 0.5
}

export function StereoTestTool() {
  const [settings, set] = useToolSettings('stereo-test', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const [position, setPosition] = useState(50)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const pannerRef = useRef<StereoPannerNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const startTimeRef = useRef(0)
  const durationRef = useRef(3)

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    if (oscRef.current) {
      try { oscRef.current.stop() } catch { /* already stopped */ }
      oscRef.current.disconnect()
      oscRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (pannerRef.current) {
      pannerRef.current.disconnect()
      pannerRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    setIsPlaying(false)
    setPosition(50)
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const play = useCallback(() => {
    stop()
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    audioCtxRef.current = ctx

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = settings.frequency
    oscRef.current = osc

    const gain = ctx.createGain()
    gain.gain.value = settings.volume
    gainRef.current = gain

    const panner = ctx.createStereoPanner()
    pannerRef.current = panner

    osc.connect(gain).connect(panner).connect(ctx.destination)
    osc.start()

    const duration = settings.mode === 'pan' ? 4 : 2.5
    durationRef.current = duration
    startTimeRef.current = ctx.currentTime
    setIsPlaying(true)

    const tick = () => {
      const elapsed = ctx.currentTime - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)

      if (settings.mode === 'pan') {
        const pan = Math.sin(progress * Math.PI - Math.PI / 2)
        panner.pan.value = pan
        setPosition(Math.round((pan + 1) * 50))
      } else {
        panner.pan.value = settings.mode === 'left' ? -1 : 1
        setPosition(settings.mode === 'left' ? 0 : 100)
      }

      if (progress >= 1) {
        stop()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [settings.frequency, settings.mode, settings.volume, stop])

  const handleModeChange = (value: string) => {
    const mode = value as 'left' | 'right' | 'pan'
    set({ mode })
    if (isPlaying) {
      toast.info('Stopped playback to change mode.')
      stop()
    }
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All audio is generated locally with the Web Audio API — nothing is recorded or uploaded." />

      <div className="space-y-2">
        <Label htmlFor="mode-select">Test mode</Label>
        <Select value={settings.mode} onValueChange={handleModeChange}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="left">Left channel only</SelectItem>
            <SelectItem value="right">Right channel only</SelectItem>
            <SelectItem value="pan">Pan sweep</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="freq-slider">Frequency: {settings.frequency} Hz</Label>
        <Slider
          id="freq-slider"
          min={100}
          max={2000}
          step={10}
          value={[settings.frequency]}
          onValueChange={(v) => set({ frequency: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="vol-slider">Volume: {Math.round(settings.volume * 100)}%</Label>
        <Slider
          id="vol-slider"
          min={0}
          max={1}
          step={0.05}
          value={[settings.volume]}
          onValueChange={(v) => set({ volume: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={play} className="min-h-11 flex-1" disabled={isPlaying}>
          {isPlaying ? 'Playing…' : 'Play test'}
        </Button>
        <Button variant="outline" onClick={stop} className="min-h-11 flex-1" disabled={!isPlaying}>
          Stop
        </Button>
      </div>

      {isPlaying && (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">{settings.mode === 'pan' ? 'Sweep' : settings.mode === 'left' ? 'Left' : 'Right'}</Badge>
            <span className="text-sm text-muted-foreground">Position: {position}%</span>
          </div>
          <Separator />
          <div className="relative h-2 rounded-full bg-muted">
            <div
              className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-primary transition-all duration-75"
              style={{ left: `calc(${position}% - 8px)` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Left</span>
            <span>Center</span>
            <span>Right</span>
          </div>
        </div>
      )}
    </div>
  )
}
