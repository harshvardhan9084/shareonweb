'use client'

// Karaoke Volume Mixer — removes center-panned vocals via phase inversion.
// All processing happens in this tab with the Web Audio API; no uploads.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  strength: 70,
  lowpass: 0,
  highpass: 0,
  leftVol: 100,
  rightVol: 100,
  bleed: 0,
  format: 'wav' as 'wav' | 'mp3'
}

export function AudioKaraokeVolumeMixerTool() {
  const [settings, set] = useToolSettings('audio-karaoke-volume-mixer', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<AudioBufferSourceNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const ctx = new AudioContext()
      const arrayBuf = await file.arrayBuffer()
      const decoded = await ctx.decodeAudioData(arrayBuf)
      ctxRef.current = ctx
      setAudioBuffer(decoded)
      setFileName(file.name)
      toast.success('Song loaded — ready to mix.')
    } catch {
      toast.error('Could not decode that audio file. Try WAV or MP3.')
    }
  }, [])

  const stopPlayback = useCallback(() => {
    audioRef.current?.stop()
    audioRef.current = null
    setIsPlaying(false)
  }, [])

  const togglePreview = useCallback(() => {
    if (!audioBuffer || !ctxRef.current) return
    if (isPlaying) { stopPlayback(); return }
    const ctx = ctxRef.current
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer

    const splitter = ctx.createChannelSplitter(2)
    const merger = ctx.createChannelMerger(2)
    const leftGain = ctx.createGain()
    const rightGain = ctx.createGain()
    const cancelGain = ctx.createGain()
    const bleedGain = ctx.createGain()
    const outputGain = ctx.createGain()

    leftGain.gain.value = settings.leftVol / 100
    rightGain.gain.value = settings.rightVol / 100
    cancelGain.gain.value = settings.strength / 100
    bleedGain.gain.value = settings.bleed / 100
    outputGain.gain.value = 0.9

    source.connect(splitter)
    splitter.connect(leftGain, 0)
    splitter.connect(rightGain, 1)

    // Phase-invert the right channel to cancel center-panned content
    const inverter = ctx.createGain()
    inverter.gain.value = -1
    rightGain.connect(inverter)
    inverter.connect(cancelGain)
    cancelGain.connect(merger, 0, 0)
    leftGain.connect(merger, 0, 0)
    leftGain.connect(merger, 0, 1)

    // Safety filter
    if (settings.lowpass > 0) {
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = settings.lowpass
      merger.connect(lp)
      lp.connect(outputGain)
    } else if (settings.highpass > 0) {
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = settings.highpass
      merger.connect(hp)
      hp.connect(outputGain)
    } else {
      merger.connect(outputGain)
    }

    // Vocal bleed (original mix)
    if (settings.bleed > 0) {
      source.connect(bleedGain)
      bleedGain.connect(outputGain)
    }

    outputGain.connect(ctx.destination)
    source.start()
    audioRef.current = source
    setIsPlaying(true)
    source.onended = () => { setIsPlaying(false); audioRef.current = null }
  }, [audioBuffer, settings, isPlaying, stopPlayback])

  const renderOffline = useCallback(async () => {
    if (!audioBuffer) { toast.error('Upload a song first.'); return }
    const ctx = new OfflineAudioContext(2, audioBuffer.length, audioBuffer.sampleRate)
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer

    const splitter = ctx.createChannelSplitter(2)
    const merger = ctx.createChannelMerger(2)
    const leftGain = ctx.createGain()
    const rightGain = ctx.createGain()
    const cancelGain = ctx.createGain()
    const bleedGain = ctx.createGain()
    const outputGain = ctx.createGain()

    leftGain.gain.value = settings.leftVol / 100
    rightGain.gain.value = settings.rightVol / 100
    cancelGain.gain.value = settings.strength / 100
    bleedGain.gain.value = settings.bleed / 100
    outputGain.gain.value = 0.9

    source.connect(splitter)
    splitter.connect(leftGain, 0)
    splitter.connect(rightGain, 1)

    const inverter = ctx.createGain()
    inverter.gain.value = -1
    rightGain.connect(inverter)
    inverter.connect(cancelGain)
    cancelGain.connect(merger, 0, 0)
    leftGain.connect(merger, 0, 0)
    leftGain.connect(merger, 0, 1)

    if (settings.lowpass > 0) {
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = settings.lowpass
      merger.connect(lp)
      lp.connect(outputGain)
    } else if (settings.highpass > 0) {
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = settings.highpass
      merger.connect(hp)
      hp.connect(outputGain)
    } else {
      merger.connect(outputGain)
    }

    if (settings.bleed > 0) {
      source.connect(bleedGain)
      bleedGain.connect(outputGain)
    }

    outputGain.connect(ctx.destination)
    source.start()
    const rendered = await ctx.startRendering()

    const wavBlob = await new Promise<Blob>((resolve) => {
      const channels = [rendered.getChannelData(0), rendered.getChannelData(1)]
      const sampleRate = rendered.sampleRate
      const buffer = new ArrayBuffer(44 + channels[0].length * 4)
      const view = new DataView(buffer)
      const writeString = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
      }
      writeString(0, 'RIFF')
      view.setUint32(4, 36 + channels[0].length * 4, true)
      writeString(8, 'WAVE')
      writeString(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 2, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 4, true)
      view.setUint16(32, 4, true)
      view.setUint16(34, 16, true)
      writeString(36, 'data')
      view.setUint32(40, channels[0].length * 4, true)
      let offset = 44
      for (let i = 0; i < channels[0].length; i++) {
        view.setInt16(offset, channels[0][i] * 32767, true)
        view.setInt16(offset + 2, channels[1][i] * 32767, true)
        offset += 4
      }
      resolve(new Blob([buffer], { type: 'audio/wav' }))
    })

    const baseName = fileName.replace(/\.[^.]+$/, '') || 'karaoke'
    if (settings.format === 'wav') {
      downloadBlob(wavBlob, `${baseName}-karaoke.wav`)
    } else {
      // MP3 via MediaRecorder on a live context
      const liveCtx = new AudioContext()
      const src = liveCtx.createBufferSource()
      src.buffer = rendered
      const dest = liveCtx.createMediaStreamDestination()
      src.connect(dest)
      const recorder = new MediaRecorder(dest.stream, { mimeType: 'audio/mp4' })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = () => {
        const mp3Blob = new Blob(chunks, { type: 'audio/mp4' })
        downloadBlob(mp3Blob, `${baseName}-karaoke.mp3`)
        liveCtx.close()
      }
      recorder.start()
      src.start()
      setTimeout(() => { recorder.stop(); src.stop() }, (rendered.duration * 1000) + 100)
    }
  }, [audioBuffer, fileName, settings])

  const processedName = useMemo(() => {
    if (!fileName) return ''
    return fileName.replace(/\.[^.]+$/, '') + '-karaoke.' + settings.format
  }, [fileName, settings.format])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your audio is processed entirely in this browser tab with the Web Audio API. Nothing is uploaded." />

      {!audioBuffer ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a song here"
          hint="WAV or MP3, processed locally"
          accept="audio/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-medium text-muted-foreground">{fileName}</p>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setAudioBuffer(null); stopPlayback() }}>
              Change song
            </Button>
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Vocal cancellation strength: {settings.strength}%</Label>
              <Slider
                value={[settings.strength]}
                onValueChange={(v) => set({ strength: v[0] })}
                min={0}
                max={100}
                step={1}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Lowpass filter (Hz)</Label>
                <Slider
                  value={[settings.lowpass]}
                  onValueChange={(v) => set({ lowpass: v[0] })}
                  min={0}
                  max={20000}
                  step={100}
                />
              </div>
              <div className="space-y-2">
                <Label>Highpass filter (Hz)</Label>
                <Slider
                  value={[settings.highpass]}
                  onValueChange={(v) => set({ highpass: v[0] })}
                  min={0}
                  max={20000}
                  step={100}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Left volume: {settings.leftVol}%</Label>
                <Slider
                  value={[settings.leftVol]}
                  onValueChange={(v) => set({ leftVol: v[0] })}
                  min={0}
                  max={100}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Right volume: {settings.rightVol}%</Label>
                <Slider
                  value={[settings.rightVol]}
                  onValueChange={(v) => set({ rightVol: v[0] })}
                  min={0}
                  max={100}
                  step={1}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Vocal bleed: {settings.bleed}%</Label>
              <Slider
                value={[settings.bleed]}
                onValueChange={(v) => set({ bleed: v[0] })}
                min={0}
                max={100}
                step={1}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Label htmlFor="fmt">Download format</Label>
              <Select value={settings.format} onValueChange={(v) => set({ format: v as 'wav' | 'mp3' })}>
                <SelectTrigger id="fmt" className="min-h-11 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wav">WAV</SelectItem>
                  <SelectItem value="mp3">MP3</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={togglePreview}>
                {isPlaying ? 'Stop' : 'Preview'}
              </Button>
              <Button className="min-h-11 flex-1 sm:flex-none" onClick={renderOffline}>
                Download {processedName}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
