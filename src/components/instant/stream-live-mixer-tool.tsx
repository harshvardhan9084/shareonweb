'use client'

// Live Mic Mixer — captures the microphone and mixes it with an uploaded
// background track using the Web Audio API, then records the combined output
// to a WAV file. All processing stays in this tab; no audio is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, formatBytes, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Mic, Square, Play, Upload } from 'lucide-react'

const DEFAULTS = { micGain: 100, bgVolume: 80, balance: 50 }
const MAX_RECORD_MS = 60000

// Minimal WAV encoder for 16-bit PCM mono/stereo.
function encodeWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels
  const sampleRate = audioBuffer.sampleRate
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
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let c = 0; c < numChannels; c++) channels.push(audioBuffer.getChannelData(c))

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function StreamLiveMixerTool() {
  const [settings, set] = useToolSettings('stream-live-mixer', DEFAULTS)
  const [micActive, setMicActive] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [bgFile, setBgFile] = useState<File | null>(null)
  const [bgName, setBgName] = useState('')
  const [bgSize, setBgSize] = useState(0)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const bgSourceRef = useRef<AudioBufferSourceNode | null>(null)
  const bgBufferRef = useRef<AudioBuffer | null>(null)
  const micGainRef = useRef<GainNode | null>(null)
  const bgGainRef = useRef<GainNode | null>(null)
  const micBalanceRef = useRef<GainNode | null>(null)
  const bgBalanceRef = useRef<GainNode | null>(null)
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)

  const stopMic = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    micSourceRef.current?.disconnect()
    micSourceRef.current = null
    micGainRef.current?.disconnect()
    micGainRef.current = null
    micBalanceRef.current?.disconnect()
    micBalanceRef.current = null
    setMicActive(false)
  }, [])

  const cleanup = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    recorderRef.current?.stop()
    recorderRef.current = null
    bgSourceRef.current?.stop()
    bgSourceRef.current?.disconnect()
    bgSourceRef.current = null
    bgGainRef.current?.disconnect()
    bgGainRef.current = null
    bgBalanceRef.current?.disconnect()
    bgBalanceRef.current = null
    destinationRef.current?.disconnect()
    destinationRef.current = null
    if (audioCtxRef.current?.state !== 'closed') audioCtxRef.current?.close()
    audioCtxRef.current = null
    stopMic()
    setRecording(false)
    setRecordSeconds(0)
  }, [stopMic])

  useEffect(() => cleanup, [cleanup])

  const startMic = useCallback(async () => {
    if (micActive) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      setMicActive(true)
      toast.success('Microphone connected.')
    } catch {
      toast.error('Microphone access denied. Allow mic permission and try again.')
    }
  }, [micActive])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const ctx = new AudioContext()
        const buf = await ctx.decodeAudioData(reader.result as ArrayBuffer)
        bgBufferRef.current = buf
        setBgFile(file)
        setBgName(file.name)
        setBgSize(file.size)
        ctx.close()
        toast.success('Background audio loaded.')
      } catch {
        toast.error('Could not decode that audio file.')
      }
    }
    reader.readAsArrayBuffer(file)
  }, [])

  const buildGraph = useCallback(() => {
    const ctx = new AudioContext()
    audioCtxRef.current = ctx

    const dest = ctx.createMediaStreamDestination()
    destinationRef.current = dest

    const micGain = ctx.createGain()
    micGain.gain.value = settings.micGain / 100
    micGainRef.current = micGain

    const bgGain = ctx.createGain()
    bgGain.gain.value = settings.bgVolume / 100
    bgGainRef.current = bgGain

    const micBalance = ctx.createGain()
    const bgBalance = ctx.createGain()
    const bal = settings.balance / 100 // 0 = all mic, 1 = all bg
    micBalance.gain.value = 1 - bal
    bgBalance.gain.value = bal
    micBalanceRef.current = micBalance
    bgBalanceRef.current = bgBalance

    if (streamRef.current) {
      const micSrc = ctx.createMediaStreamSource(streamRef.current)
      micSrc.connect(micGain).connect(micBalance).connect(dest)
      micSourceRef.current = micSrc
    }

    if (bgBufferRef.current) {
      const bgSrc = ctx.createBufferSource()
      bgSrc.buffer = bgBufferRef.current
      bgSrc.loop = true
      bgSrc.connect(bgGain).connect(bgBalance).connect(dest)
      bgSrc.start()
      bgSourceRef.current = bgSrc
    }

    const recorder = new MediaRecorder(dest.stream)
    chunksRef.current = []
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const ctx = new AudioContext()
          const buf = await ctx.decodeAudioData(reader.result as ArrayBuffer)
          const wav = encodeWav(buf)
          downloadBlob(wav, `live-mix-${Date.now()}.wav`)
          ctx.close()
          toast.success('Recording saved as WAV.')
        } catch {
          toast.error('Could not encode recording.')
        }
      }
      reader.readAsArrayBuffer(blob)
    }
    recorderRef.current = recorder
  }, [settings.micGain, settings.bgVolume, settings.balance])

  const applySettings = useCallback(() => {
    if (micGainRef.current) micGainRef.current.gain.value = settings.micGain / 100
    if (bgGainRef.current) bgGainRef.current.gain.value = settings.bgVolume / 100
    const bal = settings.balance / 100
    if (micBalanceRef.current) micBalanceRef.current.gain.value = 1 - bal
    if (bgBalanceRef.current) bgBalanceRef.current.gain.value = bal
  }, [settings.micGain, settings.bgVolume, settings.balance])

  useEffect(() => {
    if (recording) applySettings()
  }, [applySettings, recording])

  const stopRecording = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    recorderRef.current?.stop()
    bgSourceRef.current?.stop()
    setRecording(false)
    setRecordSeconds(0)
  }, [])

  const startRecording = useCallback(() => {
    if (!micActive && !streamRef.current) {
      toast.error('Start the microphone first.')
      return
    }
    if (!bgBufferRef.current) {
      toast.error('Upload a background audio file first.')
      return
    }

    buildGraph()
    recorderRef.current?.start()
    setRecording(true)
    setRecordSeconds(0)
    startTimeRef.current = Date.now()

    timerRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
      setRecordSeconds(elapsed)
      if (elapsed >= 60) {
        toast.info('60 seconds reached — stopping automatically.')
        stopRecording()
      }
    }, 1000)
  }, [micActive, bgBufferRef, buildGraph, stopRecording])

  const { pick, input } = useFilePick('audio/*', false, false, handleFiles)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Mic audio and your uploaded file are processed only in this tab with the Web Audio API." />
      {input}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Microphone</Label>
          <Button
            onClick={micActive ? stopMic : startMic}
            variant={micActive ? 'outline' : 'default'}
            className="min-h-11 w-full"
          >
            {micActive ? <><Square className="h-4 w-4" /> Stop Mic</> : <><Mic className="h-4 w-4" /> Start Mic</>}
          </Button>
          {micActive && <p className="text-sm text-muted-foreground">Mic is live.</p>}
        </div>

        <div className="space-y-2">
          <Label>Background audio</Label>
          <Button onClick={pick} variant="outline" className="min-h-11 w-full">
            <Upload className="h-4 w-4" /> {bgFile ? 'Replace file' : 'Upload audio'}
          </Button>
          {bgFile && (
            <p className="text-sm text-muted-foreground break-all">
              {bgName} · {formatBytes(bgSize)}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Mic gain — {settings.micGain}%</Label>
          <Slider
            min={0}
            max={200}
            step={5}
            value={[settings.micGain]}
            onValueChange={(v) => set({ micGain: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Background volume — {settings.bgVolume}%</Label>
          <Slider
            min={0}
            max={200}
            step={5}
            value={[settings.bgVolume]}
            onValueChange={(v) => set({ bgVolume: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Balance — {settings.balance}% to background</Label>
          <Slider
            min={0}
            max={100}
            step={5}
            value={[settings.balance]}
            onValueChange={(v) => set({ balance: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          onClick={recording ? stopRecording : startRecording}
          variant={recording ? 'destructive' : 'default'}
          className="min-h-11 flex-1 sm:flex-none"
        >
          {recording ? <><Square className="h-4 w-4" /> Stop</> : <><Play className="h-4 w-4" /> Record</>}
        </Button>
        {recording && (
          <p className="text-sm font-medium text-muted-foreground" role="timer" aria-live="polite">
            {recordSeconds}s / 60s
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Recording stops automatically at 60 seconds. The WAV file downloads straight to your device.
      </p>
    </div>
  )
}