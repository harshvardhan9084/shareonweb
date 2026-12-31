'use client'

// Morse Code Converter — translates text to Morse code and back, with audio
// playback, all on-device using the Web Audio API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { direction: 'encode' as 'encode' | 'decode', wpm: 20 }

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', '$': '...-..-', '@': '.--.-.'
}

const REVERSE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k])
)

function textToMorse(text: string): string {
  return text
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .map(word =>
      word
        .split('')
        .map(ch => MORSE_MAP[ch] ?? '')
        .filter(Boolean)
        .join(' ')
    )
    .filter(Boolean)
    .join(' / ')
}

function morseToText(morse: string): string {
  return morse
    .trim()
    .split(/\s+\/\s+|\s+/)
    .map(token => {
      if (token === '/') return ' '
      return REVERSE_MAP[token] ?? ''
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

function playMorse(morse: string, wpm: number) {
  const ctx = new AudioContext()
  const dot = 1.2 / wpm
  const dash = dot * 3
  const gap = dot
  const letterGap = dot * 3
  const wordGap = dot * 7
  let time = ctx.currentTime + 0.1

  for (const ch of morse) {
    if (ch === '.') {
      playTone(ctx, time, dot)
      time += dot + gap
    } else if (ch === '-') {
      playTone(ctx, time, dash)
      time += dash + gap
    } else if (ch === ' ') {
      time += letterGap
    } else if (ch === '/') {
      time += wordGap
    }
  }

  setTimeout(() => ctx.close(), (time - ctx.currentTime + 1) * 1000)
}

function playTone(ctx: AudioContext, start: number, dur: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.value = 650
  osc.type = 'sine'
  gain.gain.setValueAtTime(0.001, start)
  gain.gain.exponentialRampToValueAtTime(0.3, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

export function MorseCodeTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('morse-code', DEFAULTS)
  const audioRef = useRef<AudioContext | null>(null)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some text or Morse code first.')
      return
    }
    const out = settings.direction === 'encode' ? textToMorse(input) : morseToText(input)
    if (!out) {
      toast.error('Could not convert — check your input.')
      return
    }
    setResult(out)
  }, [input, settings.direction])

  const handlePlay = useCallback(() => {
    if (!result) return
    if (audioRef.current) {
      audioRef.current.close()
    }
    const ctx = new AudioContext()
    audioRef.current = ctx
    playMorse(result, settings.wpm)
  }, [result, settings.wpm])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'morse-code.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="morse-input">Input</Label>
        <Textarea
          id="morse-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={settings.direction === 'encode' ? 'Hello world' : '.... . .-.. .-.. --- / .-- --- .-. .-.. -'}
          className="min-h-24"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="morse-direction">Direction</Label>
          <Select
            value={settings.direction}
            onValueChange={v => set({ direction: v as 'encode' | 'decode' })}
          >
            <SelectTrigger id="morse-direction" className="min-h-11 w-full sm:w-44">
              {settings.direction === 'encode' ? 'Text to Morse' : 'Morse to Text'}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="encode">Text to Morse</SelectItem>
              <SelectItem value="decode">Morse to Text</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="morse-wpm">Speed (WPM)</Label>
          <Select
            value={String(settings.wpm)}
            onValueChange={v => set({ wpm: Number(v) })}
          >
            <SelectTrigger id="morse-wpm" className="min-h-11 w-full sm:w-32">
              {settings.wpm}
            </SelectTrigger>
            <SelectContent>
              {[10, 15, 20, 25, 30].map(w => (
                <SelectItem key={w} value={String(w)}>{w}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            {settings.direction === 'encode' && (
              <Button variant="outline" size="sm" className="min-h-11" onClick={handlePlay}>
                Play audio
              </Button>
            )}
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
