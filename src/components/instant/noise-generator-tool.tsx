'use client'

// Noise Generator: white, pink and brown noise synthesized sample by sample
// into a five-second buffer and looped through WebAudio. No audio files, no
// streams, no network code — the provenance of the sound is the code below.
// The sleep timer stops on a performance.now() timestamp, the same
// throttle-proof discipline the site's timers run. No localStorage key.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Color = 'white' | 'pink' | 'brown'

const COLORS: { id: Color; label: string; note: string }[] = [
  { id: 'white', label: 'White', note: 'uniform random samples — the flat, hissy spectrum' },
  { id: 'pink', label: 'Pink', note: 'Paul Kellet\u2019s filter — tilted down 3 dB per octave, the steady one' },
  { id: 'brown', label: 'Brown', note: 'leaky integration of white — the random-walk rumble people sleep to' },
]

const SAMPLE_RATE = 44100
const LOOP_SECONDS = 5
const SLEEP_CHOICES = [0, 15, 30, 45, 60]

/** Fill a 5-second buffer with the chosen color, sample by sample. */
function synthBuffer(ctx: AudioContext, color: Color): AudioBuffer {
  const length = SAMPLE_RATE * LOOP_SECONDS
  const buffer = ctx.createBuffer(1, length, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  if (color === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  } else if (color === 'pink') {
    // Paul Kellet's economical filter: cascaded integrators tilting the
    // spectrum by roughly 3 dB per octave.
    let b0 = 0
    let b1 = 0
    let b2 = 0
    let b3 = 0
    let b4 = 0
    let b5 = 0
    let b6 = 0
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856
      b4 = 0.55 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
      b6 = w * 0.115926
    }
  } else {
    // Brown: integrate white with a leak, normalized back into range.
    let last = 0
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1
      last = (last + 0.02 * w) / 1.02
      data[i] = last * 3.5
    }
  }
  return buffer
}

export function NoiseGeneratorTool() {
  const [color, setColor] = useState<Color>('brown')
  const [volume, setVolume] = useState(40)
  const [playing, setPlaying] = useState(false)
  const [sleepMinutes, setSleepMinutes] = useState(0)
  const [remaining, setRemaining] = useState<string | null>(null)

  const ctxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const stopAtRef = useRef<number | null>(null)

  const colorNote = useMemo(() => COLORS.find((c) => c.id === color)?.note ?? '', [color])

  // The gain node follows the dial live while the source keeps looping.
  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume / 100
    }
  }, [volume])

  // One shared rAF/interval tick drives the sleep-timer countdown text.
  useEffect(() => {
    if (!playing || stopAtRef.current === null) {
      setRemaining(null)
      return
    }
    const update = () => {
      if (stopAtRef.current === null) return
      const left = Math.max(0, stopAtRef.current - performance.now())
      if (left <= 0) {
        stopPlayback()
        return
      }
      const totalSeconds = Math.ceil(left / 1000)
      const m = Math.floor(totalSeconds / 60)
      const s = totalSeconds % 60
      setRemaining(`${m}:${String(s).padStart(2, '0')}`)
    }
    update()
    const id = setInterval(update, 500)
    return () => clearInterval(id)
  }, [playing, sleepMinutes])

  const stopPlayback = () => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop()
      } catch {
        // already stopped
      }
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    stopAtRef.current = null
    setPlaying(false)
    setRemaining(null)
  }

  const startPlayback = (which: Color) => {
    try {
      ctxRef.current ??= new AudioContext()
      const ctx = ctxRef.current
      void ctx.resume().catch(() => {})
      const buffer = synthBuffer(ctx, which)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const gain = ctx.createGain()
      gain.gain.value = volume / 100
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start()
      sourceRef.current = source
      gainRef.current = gain
      setPlaying(true)
    } catch {
      // AudioContext can refuse (autoplay policies, missing hardware); the
      // panel simply stays stopped.
    }
  }

  const toggle = () => {
    if (playing) {
      stopPlayback()
    } else {
      stopAtRef.current = sleepMinutes > 0 ? performance.now() + sleepMinutes * 60000 : null
      startPlayback(color)
    }
  }

  const pick = (which: Color) => {
    setColor(which)
    if (playing) {
      // Swap the looped buffer in place; the timer keeps counting.
      if (sourceRef.current) {
        try {
          sourceRef.current.stop()
        } catch {
          // already stopped
        }
        sourceRef.current.disconnect()
        sourceRef.current = null
      }
      startPlayback(which)
    }
  }

  // Leaving the page (or unmounting) stops the sound with it.
  useEffect(() => {
    return () => {
      if (sourceRef.current) {
        try {
          sourceRef.current.stop()
        } catch {
          // already stopped
        }
        sourceRef.current.disconnect()
        sourceRef.current = null
      }
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {})
        ctxRef.current = null
      }
    }
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Noise color">
        {COLORS.map((c) => (
          <Button
            key={c.id}
            type="button"
            variant={color === c.id ? 'default' : 'outline'}
            size="sm"
            aria-pressed={color === c.id}
            onClick={() => pick(c.id)}
          >
            {c.label}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{colorNote}</p>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" onClick={toggle}>
          {playing ? (
            <Pause className="size-3.5" aria-hidden="true" />
          ) : (
            <Play className="size-3.5" aria-hidden="true" />
          )}
          {playing ? 'Stop' : 'Play'}
        </Button>
        {playing && (
          <span className="rounded-full border border-primary/40 bg-primary/5 px-3 py-1 text-xs font-medium text-primary" data-testid="noise-status">
            {color} noise playing{remaining ? ` · stops in ${remaining}` : ''}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="noise-volume">Volume ({volume}%)</Label>
        <Slider
          id="noise-volume"
          value={[volume]}
          min={0}
          max={100}
          step={1}
          onValueChange={(v) => setVolume(v[0] ?? 40)}
        />
        <p className="text-xs text-muted-foreground">keep it moderate — masking works at low volume better than you expect</p>
      </div>

      <div className="space-y-1.5">
        <Label>Sleep timer</Label>
        <div className="flex flex-wrap gap-2">
          {SLEEP_CHOICES.map((m) => (
            <Button
              key={m}
              type="button"
              variant={sleepMinutes === m ? 'default' : 'outline'}
              size="sm"
              aria-pressed={sleepMinutes === m}
              onClick={() => {
                setSleepMinutes(m)
                stopAtRef.current = playing && m > 0 ? performance.now() + m * 60000 : null
              }}
            >
              {m === 0 ? 'Off' : `${m} min`}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          the stop runs on a performance.now() timestamp, so a locked phone still stops on time
        </p>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The scope, stated where it belongs: this page synthesizes the three colored noises and nothing else — no rain, no
        waves, no recorded soundboards. The five-second loop is where the seam lives, and the page names it instead of
        pretending a loop has none. A masking aid is not medical advice; tinnitus and sleep questions belong with a
        clinician.
      </p>

      <PrivacyStrip detail="The noise is synthesized sample by sample in this tab into a five-second buffer looped by WebAudio — no audio files download, nothing streams from a server, nothing is recorded. There is no localStorage key, and the sound stops when the tab closes." />
    </div>
  )
}
