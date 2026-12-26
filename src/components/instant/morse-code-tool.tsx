'use client'

// Morse Code Converter — translates text to Morse code with audio playback,
// and decodes Morse back to text. Everything runs on-device using the Web
// Audio API; no network requests are made.

import { useCallback, useState } from 'react'
import { Play, Square, Copy, ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...',
  '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.',
  '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
  '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.',
  '$': '...-..-', '@': '.--.-.',
}

const REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE).map(([k, v]) => [v, k])
)

const DOT = 0.06
const DASH = DOT * 3
const GAP = DOT
const LETTER_GAP = DOT * 3
const WORD_GAP = DOT * 7

export function MorseCodeTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [playing, setPlaying] = useState(false)
  const settings = useToolSettings('sow-morse-code-settings-v1', { speed: 1 })

  const encode = useCallback((text: string) => {
    return text
      .toUpperCase()
      .split('')
      .map((ch) => {
        if (ch === ' ') return '/'
        return MORSE[ch] ?? ''
      })
      .filter((part, i, arr) => !(part === '' && arr[i - 1] === ''))
      .join(' ')
      .replace(/\s+\//g, ' /')
      .trim()
  }, [])

  const decode = useCallback((morse: string) => {
    return morse
      .trim()
      .split(/\s+/)
      .map((symbol) => {
        if (symbol === '/') return ' '
        return REVERSE[symbol] ?? ''
      })
      .join('')
  }, [])

  const result = mode === 'encode' ? encode(input) : decode(input)

  const play = useCallback(() => {
    if (!result || !result.trim()) {
      toast.error('Nothing to play — first convert some text.')
      return
    }

    const ctx = new AudioContext()
    const speed = settings.speed
    let t = ctx.currentTime + 0.1

    const beep = (duration: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 700
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.005)
      gain.gain.setValueAtTime(0.3, t + duration - 0.005)
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
      osc.start(t)
      osc.stop(t + duration + 0.05)
      t += duration + GAP / speed
    }

    const silence = (duration: number) => {
      t += duration / speed
    }

    for (const char of result) {
      if (char === '.') {
        beep(DOT)
      } else if (char === '-') {
        beep(DASH)
      } else if (char === ' ') {
        silence(LETTER_GAP - GAP)
      } else if (char === '/') {
        silence(WORD_GAP - GAP)
      }
    }

    setPlaying(true)
    ctx.onended = () => setPlaying(false)
    setTimeout(() => {
      ctx.close()
      setPlaying(false)
    }, (t - ctx.currentTime) * 1000 + 200)
  }, [result, settings.speed])

  const stop = useCallback(() => {
    setPlaying(false)
  }, [])

  const toggleMode = useCallback(() => {
    setMode((m) => (m === 'encode' ? 'decode' : 'encode'))
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="morse-input">
          {mode === 'encode' ? 'Text to convert' : 'Morse code to decode'}
        </Label>
        <button
          type="button"
          onClick={toggleMode}
          className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowRightLeft className="h-4 w-4" />
          {mode === 'encode' ? 'Switch to decode' : 'Switch to encode'}
        </button>
      </div>

      <div className="space-y-2">
        <Input
          id="morse-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'encode' ? 'Type text here…' : 'e.g. .... . .-.. .-.. ---'}
          className="min-h-11 font-mono"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="morse-output">
          {mode === 'encode' ? 'Morse code' : 'Decoded text'}
        </Label>
        <div className="flex items-center gap-2">
          <code
            id="morse-output"
            className="min-h-11 flex-1 break-all rounded-md border border-border bg-background p-3 text-sm font-mono"
          >
            {result || '—'}
          </code>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11"
            onClick={() => {
              if (!result) {
                toast.error('Nothing to copy yet.')
                return
              }
              copyWithFeedback(result)
            }}
            aria-label="Copy result"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="speed">Playback speed</Label>
          <span className="text-sm text-muted-foreground">{settings.speed}×</span>
        </div>
        <Slider
          id="speed"
          min={0.5}
          max={3}
          step={0.25}
          value={[settings.speed]}
          onValueChange={(v) => settings.set({ speed: v[0] })}
          className="py-2"
        />
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          onClick={playing ? stop : play}
          className="min-h-11 flex-1 sm:flex-none"
        >
          {playing ? (
            <Square className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {playing ? 'Stop' : 'Play'}
        </Button>
      </div>
    </div>
  )
}
