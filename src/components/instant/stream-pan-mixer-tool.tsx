'use client'

// Stream Pan Mixer — mixes two audio sources with independent pan/gain
// and renders a normalized stereo WAV. All audio stays on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, formatBytes, downloadBlob, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Mic, Play, Square, Trash2 } from 'lucide-react'

const DEFAULTS = { track1Pan: 0, track2Pan: 0, track1Gain: 0, track2Gain: 0, master: 80 }

interface TrackState {
  name: string
  blob: Blob | null
  error?: string
}

function decodeAudio(ctx: AudioContext, blob: Blob): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      ctx.decodeAudioData(reader.result as ArrayBuffer, resolve, reject)
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsArrayBuffer(blob)
  })
}

export function StreamPanMixerTool() {
  const [settings, set] = useToolSettings('stream-pan-mixer', DEFAULTS)
  const [track1, setTrack1] = useState<TrackState>({ name: 'Track 1', blob: null })
  const [track2, setTrack2] = useState<TrackState>({ name: 'Track 2', blob: null })
  const [recording, setRecording] = useState<0 | 1 | 2>(0)
  const [rendering, setRendering] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const handleFiles = useCallback((track: 1 | 2) => (files: File[]) => {
    const file = files[0]
    if (!file) return
    const setter = track === 1 ? setTrack1 : setTrack2
    setter({ name: file.name, blob: file })
  }, [])

  const startRecording = useCallback(async (track: 1 | 2) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const setter = track === 1 ? setTrack1 : setTrack2
        setter({ name: `Mic ${track}`, blob })
        stream.getTracks().forEach((t) => t.stop())
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(track)
    } catch {
      toast.error('Microphone access denied.')
    }
  }, [])

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    setRecording(0)
  }, [])

  const clearTrack = useCallback((track: 1 | 2) => {
    const setter = track === 1 ? setTrack1 : setTrack2
    setter({ name: track === 1 ? 'Track 1' : 'Track 2', blob: null })
  }, [])

  const render = useCallback(async () => {
    if (!track1.blob && !track2.blob) {
      toast.error('Add at least one audio source.')
      return
    }
    setRendering(true)
    try {
      const ctx = new AudioContext()
      const buffers: (AudioBuffer | null)[] = [null, null]
      const sources = [track1, track2]

      for (let i = 0; i < 2; i++) {
        if (!sources[i].blob) continue
        try {
          buffers[i] = await decodeAudio(ctx, sources[i].blob!)
        } catch {
          const setter = i === 0 ? setTrack1 : setTrack2
          setter((prev) => ({ ...prev, error: 'Could not decode this file.' }))
        }
      }

      if (!buffers[0] && !buffers[1]) {
        toast.error('No track could be decoded.')
        return
      }

      const maxLen = Math.max(buffers[0]?.length ?? 0, buffers[1]?.length ?? 0)
      const sampleRate = buffers[0]?.sampleRate ?? buffers[1]?.sampleRate ?? 44100
      const out = ctx.createBuffer(2, maxLen, sampleRate)
      const outL = out.getChannelData(0)
      const outR = out.getChannelData(1)

      const pans = [settings.track1Pan / 100, settings.track2Pan / 100]
      const gains = [Math.pow(10, settings.track1Gain / 20), Math.pow(10, settings.track2Gain / 20)]
      const masterGain = Math.pow(10, (settings.master - 80) / 20)

      for (let i = 0; i < 2; i++) {
        if (!buffers[i]) continue
        const buf = buffers[i]!
        const chL = buf.getChannelData(0)
        const chR = buf.numberOfChannels > 1 ? buf.getChannelData(1) : chL
        const pan = Math.max(-1, Math.min(1, pans[i]))
        const leftGain = Math.cos((pan + 1) * Math.PI / 4)
        const rightGain = Math.sin((pan + 1) * Math.PI / 4)
        const g = gains[i] * masterGain
        for (let j = 0; j < buf.length; j++) {
          outL[j] += chL[j] * leftGain * g
          outR[j] += chR[j] * rightGain * g
        }
      }

      // Normalize
      let peak = 0
      for (let i = 0; i < maxLen; i++) {
        peak = Math.max(peak, Math.abs(outL[i]), Math.abs(outR[i]))
      }
      if (peak > 0) {
        const norm = 0.95 / peak
        for (let i = 0; i < maxLen; i++) {
          outL[i] *= norm
          outR[i] *= norm
        }
      }

      // WAV encode
      const wavBytes = 44 + maxLen * 4
      const wav = new ArrayBuffer(wavBytes)
      const view = new DataView(wav)
      const writeStr = (offset: number, s: string) => {
        for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
      }
      writeStr(0, 'RIFF')
      view.setUint32(4, 36 + maxLen * 4, true)
      writeStr(8, 'WAVE')
      writeStr(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 2, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 4, true)
      view.setUint16(32, 4, true)
      view.setUint16(34, 16, true)
      writeStr(36, 'data')
      view.setUint32(40, maxLen * 4, true)
      let offset = 44
      for (let i = 0; i < maxLen; i++) {
        view.setInt16(offset, Math.max(-32768, Math.min(32767, outL[i] * 32767)), true)
        view.setInt16(offset + 2, Math.max(-32768, Math.min(32767, outR[i] * 32767)), true)
        offset += 4
      }
      const blob = new Blob([wav], { type: 'audio/wav' })
      downloadBlob(blob, 'stream-pan-mix.wav')
      toast.success('Stereo mix rendered.')
    } catch {
      toast.error('Rendering failed.')
    } finally {
      setRendering(false)
    }
  }, [track1, track2, settings])

  useRunShortcut(render)

  const renderTrack = (track: 1 | 2) => {
    const t = track === 1 ? track1 : track2
    const panKey = track === 1 ? 'track1Pan' : 'track2Pan'
    const gainKey = track === 1 ? 'track1Gain' : 'track2Gain'
    return (
      <div className="rounded-lg border border-border p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium truncate">{t.name}</span>
            {t.blob && <span className="text-xs text-muted-foreground shrink-0">{formatBytes(t.blob.size)}</span>}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {recording === track ? (
              <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={stopRecording} aria-label="Stop recording">
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => startRecording(track)} aria-label="Record from microphone">
                <Mic className="h-4 w-4" />
              </Button>
            )}
            {t.blob && (
              <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => clearTrack(track)} aria-label="Clear track">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        {t.error && <p className="text-sm text-destructive">{t.error}</p>}
        {t.blob ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Pan ({settings[panKey] > 0 ? 'R' : settings[panKey] < 0 ? 'L' : 'C'} {Math.abs(settings[panKey])}%)</Label>
              <Slider value={[settings[panKey]]} min={-100} max={100} step={1} onValueChange={(v) => set({ [panKey]: v[0] })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Gain ({settings[gainKey] > 0 ? '+' : ''}{settings[gainKey]} dB)</Label>
              <Slider value={[settings[gainKey]]} min={-20} max={20} step={1} onValueChange={(v) => set({ [gainKey]: v[0] })} />
            </div>
          </div>
        ) : (
          <DropZone
            onFiles={handleFiles(track)}
            title={`Drop audio for ${track === 1 ? 'Track 1' : 'Track 2'}`}
            hint="WAV or MP3 — or use the mic button"
            accept="audio/*"
            multiple={false}
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All audio stays on this device and is mixed right here in your browser." />
      <div className="grid gap-4 md:grid-cols-2">
        {renderTrack(1)}
        {renderTrack(2)}
      </div>
      <div className="space-y-1 rounded-lg border border-border p-3">
        <Label className="text-xs text-muted-foreground">Master volume ({settings.master}%)</Label>
        <Slider value={[settings.master]} min={0} max={100} step={1} onValueChange={(v) => set({ master: v[0] })} />
      </div>
      <Button onClick={render} disabled={rendering} className="min-h-11 w-full sm:w-auto">
        <Play className="h-4 w-4" />
        {rendering ? 'Rendering…' : 'Render Stereo Mix'}
      </Button>
    </div>
  )
}
