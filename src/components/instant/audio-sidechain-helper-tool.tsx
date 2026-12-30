'use client'

// Sidechain Helper — ducks background music when the voice track is loud.
// Fully client-side using the Web Audio API; nothing leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  threshold: 0.3,
  ratio: 4,
  attack: 0.05,
  release: 0.2,
  dryWet: 1,
  sampleRate: 44100,
}

const DEFAULTS_SAMPLE_RATES = [22050, 32000, 44100, 48000]

function Waveform({ peaks, label, color, sizeBytes }: { peaks: number[]; label: string; color: string; sizeBytes: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground">{formatBytes(sizeBytes)}</span>
      </div>
      <div className="flex h-16 items-end gap-px overflow-hidden rounded-md border border-border bg-background p-1">
        {peaks.map((peak, i) => (
          <div
            key={i}
            className="w-full rounded-sm"
            style={{ height: `${Math.max(4, peak * 100)}%`, backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  )
}

export function AudioSidechainHelperTool() {
  const [settings, set] = useToolSettings('audio-sidechain-helper', DEFAULTS)
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [musicUrl, setMusicUrl] = useState<string | null>(null)
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null)
  const [progress, setProgress] = useState(0)
  const [musicPeaks, setMusicPeaks] = useState<number[]>([])
  const [voicePeaks, setVoicePeaks] = useState<number[]>([])
  const audioContextRef = useRef<AudioContext | null>(null)

  const { pick: pickMusic, input: musicInput } = useFilePick('audio/*', false, false, (files) => {
    if (files[0]) {
      setMusicFile(files[0])
      setMusicUrl(URL.createObjectURL(files[0]))
      setProcessedBlob(null)
    }
  })

  const { pick: pickVoice, input: voiceInput } = useFilePick('audio/*', false, false, (files) => {
    if (files[0]) {
      setVoiceFile(files[0])
      setVoiceUrl(URL.createObjectURL(files[0]))
    }
  })

  const decodeAndPeaks = useCallback(async (file: File, targetPeaks: number): Promise<number[]> => {
    const arrayBuffer = await file.arrayBuffer()
    const ctx = audioContextRef.current ?? new AudioContext()
    audioContextRef.current = ctx
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
    const channelData = audioBuffer.getChannelData(0)
    const peaks: number[] = []
    const blockSize = Math.floor(channelData.length / targetPeaks)
    for (let i = 0; i < targetPeaks; i++) {
      let max = 0
      for (let j = i * blockSize; j < (i + 1) * blockSize && j < channelData.length; j++) {
        const abs = Math.abs(channelData[j])
        if (abs > max) max = abs
      }
      peaks.push(max)
    }
    return peaks
  }, [])

  useEffect(() => {
    if (musicFile) {
      decodeAndPeaks(musicFile, 100).then(setMusicPeaks).catch(() => toast.error('Could not read music file.'))
    }
  }, [musicFile, decodeAndPeaks])

  useEffect(() => {
    if (voiceFile) {
      decodeAndPeaks(voiceFile, 100).then(setVoicePeaks).catch(() => toast.error('Could not read voice file.'))
    }
  }, [voiceFile, decodeAndPeaks])

  const runProcess = useCallback(async () => {
    if (!musicFile || !voiceFile) {
      toast.error('Please upload both a music track and a voice track.')
      return
    }
    setProcessing(true)
    setProgress(0)
    try {
      const ctx = audioContextRef.current ?? new AudioContext({ sampleRate: settings.sampleRate })
      audioContextRef.current = ctx
      const musicBuffer = await ctx.decodeAudioData(await musicFile.arrayBuffer())
      const voiceBuffer = await ctx.decodeAudioData(await voiceFile.arrayBuffer())

      const musicSource = ctx.createBufferSource()
      const voiceSource = ctx.createBufferSource()
      musicSource.buffer = musicBuffer
      voiceSource.buffer = voiceBuffer

      const musicGain = ctx.createGain()
      const voiceGain = ctx.createGain()
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = settings.threshold * -40
      compressor.ratio.value = settings.ratio
      compressor.attack.value = settings.attack
      compressor.release.value = settings.release

      voiceSource.connect(voiceGain)
      voiceGain.connect(compressor)
      compressor.connect(musicGain.gain)
      musicSource.connect(musicGain)

      const destination = ctx.createMediaStreamDestination()
      const wetGain = ctx.createGain()
      const dryGain = ctx.createGain()
      wetGain.gain.value = settings.dryWet
      dryGain.gain.value = 1 - settings.dryWet

      musicGain.connect(wetGain)
      musicSource.connect(dryGain)
      wetGain.connect(destination)
      dryGain.connect(destination)

      const recording = new MediaRecorder(destination.stream)
      const chunks: BlobPart[] = []
      recording.ondataavailable = (e) => chunks.push(e.data)
      recording.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' })
        setProcessedBlob(blob)
        setProcessing(false)
        setProgress(100)
      }

      recording.start()
      voiceSource.start()
      musicSource.start()

      const duration = Math.max(musicBuffer.duration, voiceBuffer.duration)
      const interval = setInterval(() => {
        setProgress((prev) => {
          const next = prev + (100 / (duration * 10))
          if (next >= 100) {
            clearInterval(interval)
          }
          return Math.min(next, 100)
        })
      }, 100)

      setTimeout(() => {
        clearInterval(interval)
        recording.stop()
        voiceSource.stop()
        musicSource.stop()
      }, duration * 1000 + 200)
    } catch {
      toast.error('Processing failed. Try different audio files.')
      setProcessing(false)
    }
  }, [musicFile, voiceFile, settings])

  const handleDownload = useCallback(() => {
    if (processedBlob) {
      downloadBlob(processedBlob, 'sidechain-processed-music.wav')
    }
  }, [processedBlob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All audio processing happens right here in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <DropZone
            onFiles={(files) => {
              if (files[0]) {
                setMusicFile(files[0])
                setMusicUrl(URL.createObjectURL(files[0]))
                setProcessedBlob(null)
              }
            }}
            title="Background music"
            hint="Drop an audio file or click to browse"
            accept="audio/*"
            multiple={false}
          />
          {musicUrl && <audio src={musicUrl} controls className="w-full" />}
        </div>
        <div className="space-y-2">
          <DropZone
            onFiles={(files) => {
              if (files[0]) {
                setVoiceFile(files[0])
                setVoiceUrl(URL.createObjectURL(files[0]))
              }
            }}
            title="Voice / speech"
            hint="Drop an audio file or click to browse"
            accept="audio/*"
            multiple={false}
          />
          {voiceUrl && <audio src={voiceUrl} controls className="w-full" />}
        </div>
      </div>

      {musicPeaks.length > 0 && <Waveform peaks={musicPeaks} label="Music waveform" color="#3b82f6" sizeBytes={musicFile?.size ?? 0} />}
      {voicePeaks.length > 0 && <Waveform peaks={voicePeaks} label="Voice waveform" color="#10b981" sizeBytes={musicFile?.size ?? 0} />}

      <div className="space-y-3 rounded-lg border border-border p-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="threshold">Threshold</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.threshold * 100)}%</span>
          </div>
          <Slider
            id="threshold"
            min={0.05}
            max={0.9}
            step={0.01}
            value={[settings.threshold]}
            onValueChange={([v]) => set({ threshold: v })}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="ratio">Ratio</Label>
            <span className="text-sm text-muted-foreground">{settings.ratio}:1</span>
          </div>
          <Slider
            id="ratio"
            min={1}
            max={20}
            step={1}
            value={[settings.ratio]}
            onValueChange={([v]) => set({ ratio: v })}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="attack">Attack</Label>
            <span className="text-sm text-muted-foreground">{settings.attack.toFixed(2)}s</span>
          </div>
          <Slider
            id="attack"
            min={0.01}
            max={0.5}
            step={0.01}
            value={[settings.attack]}
            onValueChange={([v]) => set({ attack: v })}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="release">Release</Label>
            <span className="text-sm text-muted-foreground">{settings.release.toFixed(2)}s</span>
          </div>
          <Slider
            id="release"
            min={0.05}
            max={1}
            step={0.05}
            value={[settings.release]}
            onValueChange={([v]) => set({ release: v })}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="drywet">Dry / Wet</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.dryWet * 100)}% wet</span>
          </div>
          <Slider
            id="drywet"
            min={0}
            max={1}
            step={0.01}
            value={[settings.dryWet]}
            onValueChange={([v]) => set({ dryWet: v })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sample-rate">Export sample rate</Label>
          <Select value={String(settings.sampleRate)} onValueChange={(v) => set({ sampleRate: Number(v) })}>
            <SelectTrigger id="sample-rate" className="min-h-11 w-full">
              <SelectValue placeholder="Select sample rate" />
            </SelectTrigger>
            <SelectContent>
              {DEFAULTS_SAMPLE_RATES.map((rate) => (
                <SelectItem key={rate} value={String(rate)}>
                  {rate} Hz
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={runProcess} disabled={processing} className="min-h-11">
          {processing ? 'Processing…' : 'Process sidechain'}
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!processedBlob} className="min-h-11">
          Download WAV
        </Button>
      </div>

      {processing && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Processing audio</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {processedBlob && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3">
          <span className="flex-1 text-sm text-muted-foreground">Processed music ready — {formatBytes(processedBlob.size)}</span>
          <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">
            Save
          </Button>
        </div>
      )}

      {musicInput}
      {voiceInput}
    </div>
  )
}
