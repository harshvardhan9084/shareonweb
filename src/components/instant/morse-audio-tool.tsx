'use client'

// Morse Audio Player — converts text to Morse code and plays it as audio
// using the Web Audio API. Everything runs in this browser tab; no audio
// is ever sent to a server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { wpm: 20 }

const MORSE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.',
  g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..',
  m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.',
  s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
  y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---',
  3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...',
  8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..',
  "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.+.',
  '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
}

function textToMorse(text: string): { morse: string; tokens: string[] } {
  const cleaned = text.toLowerCase().trim()
  if (!cleaned) return { morse: '', tokens: [] }
  const tokens: string[] = []
  let morse = ''
  for (const char of cleaned) {
    if (char === ' ') {
      tokens.push(' ')
      morse += ' / '
    } else if (MORSE[char]) {
      tokens.push(MORSE[char])
      morse += MORSE[char] + ' '
    } else if (char === '\n') {
      tokens.push(' ')
      morse += ' / '
    }
  }
  return { morse: morse.trim(), tokens }
}

export function MorseAudioTool() {
  const [text, setText] = useState('')
  const [morse, setMorse] = useState('')
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [settings, set] = useToolSettings('morse-audio', DEFAULTS)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stopPlayback = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setPlaying(false)
    setProgress(0)
  }, [])

  const playMorse = useCallback(() => {
    const { morse: morseStr, tokens } = textToMorse(text)
    if (!morseStr) {
      toast.error('Type some text first.')
      return
    }
    setMorse(morseStr)
    stopPlayback()

    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    const unit = 1.2 / settings.wpm // seconds per dot
    const freq = 700
    const sequence = tokens.flatMap((token) => {
      if (token === ' ') return [{ type: 'space' as const, dur: unit * 7 }]
      const symbols: { type: 'dot' | 'dash' | 'space'; dur: number }[] = []
      for (let i = 0; i < token.length; i++) {
        if (i > 0) symbols.push({ type: 'space', dur: unit })
        symbols.push({ type: token[i] === '.' ? 'dot' : 'dash', dur: token[i] === '.' ? unit : unit * 3 })
      }
      return symbols
    })

    let t = ctx.currentTime + 0.1
    let idx = 0
    for (const sym of sequence) {
      if (sym.type === 'space') {
        t += sym.dur
        continue
      }
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.01)
      gain.gain.setValueAtTime(0.4, t + sym.dur - 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, t + sym.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + sym.dur)
      const startIdx = idx
      const endIdx = idx + Math.max(1, Math.round(sym.dur / unit))
      const startT = t
      const endT = t + sym.dur
      timerRef.current = setTimeout(() => {
        if (startT <= ctx.currentTime && ctx.currentTime <= endT) {
          setProgress(endIdx / sequence.length)
        }
      }, (startT - ctx.currentTime) * 1000)
      idx = endIdx
      t += sym.dur
    }

    timerRef.current = setTimeout(() => {
      setPlaying(false)
      setProgress(1)
      if (audioCtxRef.current) {
        audioCtxRef.current.close()
        audioCtxRef.current = null
      }
    }, (t - ctx.currentTime) * 1000 + 200)

    setPlaying(true)
    setProgress(0)
  }, [text, settings.wpm, stopPlayback])

  const handleDownload = useCallback(() => {
    if (!morse) {
      toast.error('Generate Morse code first.')
      return
    }
    const blob = new Blob([morse], { type: 'text/plain' })
    downloadBlob(blob, 'morse-code.txt')
  }, [morse])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is synthesized in this tab using the Web Audio API. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="morse-input">Text to convert</Label>
        <Input
          id="morse-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type something, e.g. hello world"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="wpm-slider">Speed</Label>
          <span className="text-sm text-muted-foreground">{settings.wpm} WPM</span>
        </div>
        <Slider
          id="wpm-slider"
          min={5}
          max={40}
          step={1}
          value={[settings.wpm]}
          onValueChange={(v: number[]) => set({ wpm: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={playMorse} className="min-h-11">
          {playing ? 'Playing…' : 'Play Morse'}
        </Button>
        {playing && (
          <Button variant="outline" onClick={stopPlayback} className="min-h-11">
            Stop
          </Button>
        )}
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download .txt
        </Button>
        <Button
          variant="outline"
          onClick={() => copyWithFeedback(morse)}
          disabled={!morse}
          className="min-h-11"
        >
          Copy Morse
        </Button>
      </div>
      {morse && (
        <div className="rounded-md border bg-background p-3">
          <div className="mb-2 text-sm font-medium">Live Morse output</div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <code className="mt-3 block break-all font-mono text-sm leading-relaxed">
            {morse}
          </code>
        </div>
      )}
    </div>
  )
}
