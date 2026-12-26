'use client'

// Morse Audio Player — synthesizes Morse code from text using the Web Audio API,
// entirely on-device. No audio is recorded or uploaded; the beeps are generated
// live in the browser.

import { useCallback, useRef, useState } from 'react'
import { Play, Square, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
  H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
  O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
}

export function MorseAudioTool() {
  const [text, setText] = useState('')
  const [playing, setPlaying] = useState(false)
  const [settings, setSettings] = useToolSettings('morse-audio', { wpm: 20 })
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)

  const getCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const playTone = useCallback((ctx: AudioContext, startTime: number, dur: number) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 700
    osc.type = 'sine'
    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.exponentialRampToValueAtTime(0.3, startTime + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(startTime)
    osc.stop(startTime + dur + 0.02)
  }, [])

  const buildSequence = useCallback((input: string): { type: 'dot' | 'dash' | 'gap'; dur: number }[] => {
    const unit = 1.2 / settings.wpm
    const seq: { type: 'dot' | 'dash' | 'gap'; dur: number }[] = []
    for (const ch of input.toUpperCase()) {
      if (ch === ' ') {
        seq.push({ type: 'gap', dur: unit * 7 })
        continue
      }
      const code = MORSE[ch]
      if (!code) continue
      for (let i = 0; i < code.length; i++) {
        const sym = code[i]
        if (sym === '.') seq.push({ type: 'dot', dur: unit })
        else seq.push({ type: 'dash', dur: unit * 3 })
        if (i < code.length - 1) seq.push({ type: 'gap', dur: unit })
      }
      seq.push({ type: 'gap', dur: unit * 3 })
    }
    return seq
  }, [settings.wpm])

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setPlaying(false)
  }, [])

  const play = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Enter some text to play first.')
      return
    }
    const ctx = getCtx()
    void ctx.resume()
    const seq = buildSequence(trimmed)
    if (seq.length === 0) {
      toast.error('No supported characters found. Use A–Z and 0–9.')
      return
    }
    let t = ctx.currentTime + 0.1
    for (const item of seq) {
      if (item.type === 'gap') {
        t += item.dur
      } else {
        playTone(ctx, t, item.dur)
        t += item.dur + 0.02
      }
    }
    setPlaying(true)
    const totalMs = (t - ctx.currentTime) * 1000
    timerRef.current = window.setTimeout(() => setPlaying(false), totalMs)
  }, [text, getCtx, playTone, buildSequence])

  const downloadWav = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Enter some text to download first.')
      return
    }
    const seq = buildSequence(trimmed)
    if (seq.length === 0) {
      toast.error('No supported characters found. Use A–Z and 0–9.')
      return
    }
    const ctx = getCtx()
    const totalDur = seq.reduce((acc, item) => acc + item.dur + (item.type === 'gap' ? 0 : 0.02), 0) + 0.2
    const sampleRate = 44100
    const numSamples = Math.ceil(totalDur * sampleRate)
    const buffer = new ArrayBuffer(numSamples * 2)
    const view = new DataView(buffer)
    let pos = 0
    for (const item of seq) {
      if (item.type === 'gap') {
        pos += item.dur * sampleRate
      } else {
        const n = Math.floor(item.dur * sampleRate)
        for (let i = 0; i < n; i++) {
          const t = i / sampleRate
          const env = Math.min(1, t / 0.005) * Math.min(1, (item.dur - t) / 0.005)
          const sample = Math.sin(2 * Math.PI * 700 * t) * 0.3 * Math.max(0, env)
          view.setInt16(pos * 2, sample * 32767, true)
          pos++
        }
        pos += 0.02 * sampleRate
      }
    }
    const wavHeader = new ArrayBuffer(44)
    const headerView = new DataView(wavHeader)
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        headerView.setUint8(offset + i, str.charCodeAt(i))
      }
    }
    writeStr(0, 'RIFF')
    headerView.setUint32(4, 36 + numSamples * 2, true)
    writeStr(8, 'WAVE')
    writeStr(12, 'fmt ')
    headerView.setUint32(16, 16, true)
    headerView.setUint16(20, 1, true)
    headerView.setUint16(22, 1, true)
    headerView.setUint32(24, sampleRate, true)
    headerView.setUint32(28, sampleRate * 2, true)
    headerView.setUint16(32, 2, true)
    headerView.setUint16(34, 16, true)
    writeStr(36, 'data')
    headerView.setUint32(40, numSamples * 2, true)
    const wav = new Blob([wavHeader, buffer], { type: 'audio/wav' })
    downloadBlob(wav, safeFilename('morse-' + trimmed.slice(0, 20) + '.wav'))
  }, [text, getCtx, buildSequence])

  const clear = useCallback(() => {
    stop()
    setText('')
  }, [stop])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Sound is synthesized in this tab. Nothing is recorded or uploaded." />
      <div className="space-y-2">
        <Label htmlFor="morse-input">Your text</Label>
        <Input
          id="morse-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type something, e.g. SOS"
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
          onValueChange={(v) => settings.setWpm(v[0] ?? 20)}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={playing ? stop : play} className="min-h-11">
          {playing ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {playing ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={downloadWav} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download WAV
        </Button>
        <Button variant="ghost" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Letters are separated by a short gap, words by a longer one. Only A–Z and 0–9 are supported.
      </p>
    </div>
  )
}
