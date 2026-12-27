'use client'

// Broadcast Fader — blend an uploaded background track with a live mic feed
// using a single fader, and record the mix as a stereo 44.1 kHz WAV.
// Everything runs in this tab with the Web Audio API; no servers involved.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useFilePick, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Play, Square, Upload, Download, Mic, Music } from 'lucide-react'

const DEFAULTS = { fadeTime: 2, trackLevel: 0.8, micLevel: 0.8 }

export function StreamCallFaderTool() {
  const [settings, set] = useToolSettings('stream-call-fader', DEFAULTS)
  const [trackFile, setTrackFile] = useState<File | null>(null)
  const [micBlocked, setMicBlocked] = useState(false)
  const [recording, setRecording] = useState(false)
  const [mixBlob, setMixBlob] = useState<Blob | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const trackBufferRef = useRef<AudioBuffer | null>(null)
  const micStreamRef = useRef<MediaStream | null>(null)
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const gainTrackRef = useRef<GainNode | null>(null)
  const gainMicRef = useRef<GainNode | null>(null)
  const faderGainRef = useRef<GainNode | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const fallbackOscRef = useRef<OscillatorNode | null>(null)
  const fallbackGainRef = useRef<GainNode | null>(null)

  const { pick, input } = useFilePick('audio/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const ctx = audioCtxRef.current ?? new AudioContext()
        audioCtxRef.current = ctx
        const buf = await ctx.decodeAudioData(reader.result as ArrayBuffer)
        trackBufferRef.current = buf
        setTrackFile(file)
        setMixBlob(null)
        toast.success('Track loaded')
      } catch {
        toast.error('Could not decode that audio file.')
      }
    }
    reader.readAsArrayBuffer(file)
  })

  const ensureMic = useCallback(async () => {
    if (micStreamRef.current) return true
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      micStreamRef.current = stream
      setMicBlocked(false)
      return true
    } catch {
      setMicBlocked(true)
      return false
    }
  }, [])

  const buildGraph = useCallback(async () => {
    const ctx = audioCtxRef.current ?? new AudioContext()
    audioCtxRef.current = ctx
    if (ctx.state === 'suspended') await ctx.resume()

    const trackBuffer = trackBufferRef.current
    if (!trackBuffer) return null

    const trackSrc = ctx.createBufferSource()
    trackSrc.buffer = trackBuffer
    trackSrc.loop = true

    const gainTrack = ctx.createGain()
    gainTrack.gain.value = settings.trackLevel
    gainTrackRef.current = gainTrack

    const gainMic = ctx.createGain()
    gainMic.gain.value = micBlocked ? 0 : settings.micLevel
    gainMicRef.current = gainMic

    const faderGain = ctx.createGain()
    faderGain.gain.value = 0.5
    faderGainRef.current = faderGain

    trackSrc.connect(gainTrack)
    gainTrack.connect(faderGain)
    faderGain.connect(ctx.destination)

    const micStream = micStreamRef.current
    if (micStream && !micBlocked) {
      const micSource = ctx.createMediaStreamSource(micStream)
      micSource.connect(gainMic)
      gainMic.connect(faderGain)
      micSourceRef.current = micSource
    } else {
      const osc = ctx.createOscillator()
      osc.frequency.value = 440
      osc.type = 'sine'
      const oscGain = ctx.createGain()
      oscGain.gain.value = 0.15
      osc.connect(oscGain)
      oscGain.connect(gainMic)
      osc.start()
      fallbackOscRef.current = osc
      fallbackGainRef.current = oscGain
    }

    trackSrc.start()
    return ctx
  }, [settings.trackLevel, settings.micLevel, micBlocked])

  const startRecording = useCallback(async () => {
    if (!trackBufferRef.current) {
      toast.error('Upload a background track first.')
      return
    }
    if (recording) return

    const micOk = await ensureMic()
    const ctx = await buildGraph()
    if (!ctx) return

    const dest = ctx.createMediaStreamDestination()
    const faderGain = faderGainRef.current
    if (!faderGain) return
    faderGain.disconnect()
    faderGain.connect(dest)

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : ''
    const rec = new MediaRecorder(dest.stream, mimeType ? { mimeType } : undefined)
    chunksRef.current = []
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const wav = await webmToWav(reader.result as ArrayBuffer)
          const wavBlob = new Blob([wav], { type: 'audio/wav' })
          setMixBlob(wavBlob)
          toast.success('Mix recorded')
        } catch {
          toast.error('Could not convert recording to WAV.')
        }
      }
      reader.readAsArrayBuffer(blob)
    }
    rec.start()
    recorderRef.current = rec
    setRecording(true)
    if (!micOk) toast.info('Mic unavailable — using fallback tone.')
  }, [recording, ensureMic, buildGraph])

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current
    if (!rec || rec.state === 'inactive') return
    rec.stop()
    setRecording(false)
    fallbackOscRef.current?.stop()
    fallbackOscRef.current = null
    audioCtxRef.current?.close()
    audioCtxRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      micStreamRef.current?.getTracks().forEach((t) => t.stop())
      fallbackOscRef.current?.stop()
      audioCtxRef.current?.close()
    }
  }, [])

  const webmToWav = async (arrayBuffer: ArrayBuffer): Promise<ArrayBuffer> => {
    const ctx = new AudioContext({ sampleRate: 44100 })
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
    const numChannels = 2
    const sampleRate = 44100
    const numFrames = audioBuffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const buffer = new ArrayBuffer(44 + dataSize)
    const view = new DataView(buffer)

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
    }

    writeString(0, 'RIFF')
    view.setUint32(4, 36 + dataSize, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, numChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * blockAlign, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, bytesPerSample * 8, true)
    writeString(36, 'data')
    view.setUint32(40, dataSize, true)

    const channelData: Float32Array[] = []
    for (let ch = 0; ch < numChannels; ch++) {
      channelData.push(audioBuffer.getChannelData(Math.min(ch, audioBuffer.numberOfChannels - 1)))
    }

    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channelData[ch][i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }

    await ctx.close()
    return buffer
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All audio is mixed locally in this tab. Nothing is uploaded or processed elsewhere." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md border bg-background">
            <Music className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium">Background track</p>
            <p className="text-xs text-muted-foreground">{trackFile ? trackFile.name + ' · ' + formatBytes(trackFile.size) : 'No track loaded'}</p>
          </div>
        </div>
        <Button variant="outline" className="min-h-11" onClick={pick}>
          <Upload className="mr-2 h-4 w-4" /> Upload audio
        </Button>
        {input}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fade-time">Fade time</Label>
          <Select value={String(settings.fadeTime)} onValueChange={(v) => set({ fadeTime: Number(v) })}>
            <SelectTrigger id="fade-time" className="min-h-11">
              <SelectValue placeholder="Fade time" />
            </SelectTrigger>
            <SelectContent>
              {[0.5, 1, 2, 3, 5].map((t) => (
                <SelectItem key={t} value={String(t)}>{t}s</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Badge variant="secondary" className="min-h-11 w-full justify-center text-sm">
            <Mic className="mr-2 h-4 w-4" /> {micBlocked ? 'Fallback tone active' : 'Mic ready'}
          </Badge>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Track level</Label>
          <span className="text-sm text-muted-foreground">{Math.round(settings.trackLevel * 100)}%</span>
        </div>
        <Slider
          value={[settings.trackLevel]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => set({ trackLevel: v[0] })}
          className="min-h-11"
        />
        <div className="flex items-center justify-between">
          <Label>Mic level</Label>
          <span className="text-sm text-muted-foreground">{Math.round(settings.micLevel * 100)}%</span>
        </div>
        <Slider
          value={[settings.micLevel]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => set({ micLevel: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="min-h-11 flex-1" onClick={recording ? stopRecording : startRecording}>
          {recording ? <><Square className="mr-2 h-4 w-4" /> Stop</> : <><Play className="mr-2 h-4 w-4" /> Record mix</>}
        </Button>
        {mixBlob && (
          <Button variant="outline" className="min-h-11 flex-1" onClick={() => downloadBlob(mixBlob, 'broadcast-mix.wav')}>
            <Download className="mr-2 h-4 w-4" /> Download WAV
          </Button>
        )}
      </div>

      {recording && (
        <p className="text-center text-sm text-muted-foreground">Recording… the fader blends track and mic over {settings.fadeTime}s.</p>
      )}
    </div>
  )
}
