'use client'

// Silence Trimmer — cuts leading/trailing and long internal silences from a WAV
// file entirely in the browser. Reads the WAV with the Web Audio API, computes
// per-window RMS, and rebuilds a trimmed WAV. Nothing leaves this device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Download, Trash2, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  formatBytes,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface TrimResult {
  blob: Blob
  originalDuration: number
  trimmedDuration: number
  originalSize: number
  trimmedSize: number
}

function readWav(file: File): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file.'))
    reader.onload = async () => {
      try {
        const ctx = new AudioContext()
        const buffer = await ctx.decodeAudioData(reader.result as ArrayBuffer)
        await ctx.close()
        resolve(buffer)
      } catch {
        reject(new Error('Not a valid WAV file.'))
      }
    }
    reader.readAsArrayBuffer(file)
  })
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferSize = 44 + dataSize
  const arrayBuffer = new ArrayBuffer(bufferSize)
  const view = new DataView(arrayBuffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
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

  const channels: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export function SilenceTrimmerTool() {
  const [file, setFile] = useState<File | null>(null)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [result, setResult] = useState<TrimResult | null>(null)
  const [processing, setProcessing] = useState(false)
  const filePickRef = useRef<() => void>(() => {})

  const [settings, setSettings] = useToolSettings('silence-trimmer', {
    threshold: 0.02,
    maxSilence: 0.5,
  })

  const handleFile = useCallback(async (f: File) => {
    if (!f.type.includes('wav') && !f.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please choose a WAV file.')
      return
    }
    try {
      const buf = await readWav(f)
      setFile(f)
      setAudioBuffer(buf)
      setResult(null)
      toast.success('WAV loaded — ready to trim.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not read that file.')
    }
  }, [])

  const pickFile = useCallback(() => filePickRef.current(), [])

  const trimmed = useMemo(() => {
    if (!audioBuffer || !file) return null
    const sampleRate = audioBuffer.sampleRate
    const windowSize = Math.floor(sampleRate * 0.02) // 20ms window
    const channel = audioBuffer.getChannelData(0)
    const threshold = settings.threshold
    const maxSilenceSamples = Math.floor(sampleRate * settings.maxSilence)

    // Compute RMS per window
    const rms: number[] = []
    for (let i = 0; i < channel.length; i += windowSize) {
      let sum = 0
      const end = Math.min(i + windowSize, channel.length)
      for (let j = i; j < end; j++) {
        sum += channel[j] * channel[j]
      }
      rms.push(Math.sqrt(sum / (end - i)))
    }

    const isSilent = (idx: number) => rms[idx] < threshold

    // Find first and last non-silent window
    let firstNonSilent = -1
    let lastNonSilent = -1
    for (let i = 0; i < rms.length; i++) {
      if (!isSilent(i)) {
        if (firstNonSilent === -1) firstNonSilent = i
        lastNonSilent = i
      }
    }

    if (firstNonSilent === -1) {
      return null
    }

    // Build indices of windows to keep
    const keepWindows: boolean[] = new Array(rms.length).fill(false)
    let currentSilence = 0
    let inSilence = false

    for (let i = firstNonSilent; i <= lastNonSilent; i++) {
      if (isSilent(i)) {
        if (!inSilence) {
          inSilence = true
          currentSilence = 1
        } else {
          currentSilence++
        }
        if (currentSilence <= Math.ceil(maxSilenceSamples / windowSize)) {
          keepWindows[i] = true
        }
      } else {
        inSilence = false
        currentSilence = 0
        keepWindows[i] = true
      }
    }

    // Build trimmed buffer
    const keptSamples: number[] = []
    for (let i = 0; i < rms.length; i++) {
      if (keepWindows[i]) {
        const start = i * windowSize
        const end = Math.min(start + windowSize, channel.length)
        for (let j = start; j < end; j++) {
          keptSamples.push(channel[j])
        }
      }
    }

    if (keptSamples.length === 0) {
      return null
    }

    const trimmedBuffer = new AudioBuffer({
      length: keptSamples.length,
      sampleRate,
      numberOfChannels: audioBuffer.numberOfChannels,
    })
    trimmedBuffer.copyToChannel(new Float32Array(keptSamples), 0)
    for (let ch = 1; ch < audioBuffer.numberOfChannels; ch++) {
      const original = audioBuffer.getChannelData(ch)
      const kept: number[] = []
      for (let i = 0; i < rms.length; i++) {
        if (keepWindows[i]) {
          const start = i * windowSize
          const end = Math.min(start + windowSize, original.length)
          for (let j = start; j < end; j++) {
            kept.push(original[j])
          }
        }
      }
      trimmedBuffer.copyToChannel(new Float32Array(kept), ch)
    }

    const blob = audioBufferToWav(trimmedBuffer)
    return {
      blob,
      originalDuration: audioBuffer.duration,
      trimmedDuration: trimmedBuffer.duration,
      originalSize: file.size,
      trimmedSize: blob.size,
    }
  }, [audioBuffer, file, settings.threshold, settings.maxSilence])

  const run = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Drop a WAV file first.')
      return
    }
    if (!trimmed) {
      toast.error('Could not trim this file — it may be entirely silent or too short.')
      return
    }
    setProcessing(true)
    setTimeout(() => {
      setResult(trimmed)
      setProcessing(false)
      toast.success('Trim complete — ready to download.')
    }, 50)
  }, [audioBuffer, trimmed])

  const download = useCallback(() => {
    if (!result || !file) return
    const base = safeFilename(file.name.replace(/\.wav$/i, ''))
    downloadBlob(result.blob, `${base}-trimmed.wav`)
  }, [result, file])

  const reset = useCallback(() => {
    setFile(null)
    setAudioBuffer(null)
    setResult(null)
    setProcessing(false)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your audio never leaves your device." />

      {!audioBuffer ? (
        <DropZone
          onFile={handleFile}
          pickRef={filePickRef}
          accept="audio/wav,.wav"
          label="Drop a WAV file here or click to browse"
        />
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Volume2 className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file?.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatBytes(file?.size || 0)} · {audioBuffer.duration.toFixed(1)}s
              </p>
            </div>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={reset} aria-label="Remove file">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="threshold">Silence sensitivity</Label>
                <span className="text-xs text-muted-foreground">{Math.round(settings.threshold * 100)}%</span>
              </div>
              <Slider
                id="threshold"
                min={1}
                max={15}
                step={1}
                value={[Math.round(settings.threshold * 100)]}
                onValueChange={(v) => setSettings({ threshold: v[0] / 100 })}
                className="py-2"
              />
              <p className="text-xs text-muted-foreground">Lower = only very quiet parts count as silence.</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="maxSilence">Max internal silence</Label>
                <span className="text-xs text-muted-foreground">{settings.maxSilence.toFixed(2)}s</span>
              </div>
              <Slider
                id="maxSilence"
                min={0.1}
                max={2}
                step={0.05}
                value={[settings.maxSilence]}
                onValueChange={(v) => setSettings({ maxSilence: v[0] })}
                className="py-2"
              />
              <p className="text-xs text-muted-foreground">Silences longer than this get shortened to this length.</p>
            </div>
          </div>

          <Button onClick={run} disabled={processing} className="min-h-11 w-full">
            {processing ? 'Trimming…' : 'Trim silence'}
          </Button>

          {result && (
            <div className="space-y-3 rounded-lg border p-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Original</p>
                  <p className="font-medium">{result.originalDuration.toFixed(1)}s · {formatBytes(result.originalSize)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Trimmed</p>
                  <p className="font-medium text-green-600">{result.trimmedDuration.toFixed(1)}s · {formatBytes(result.trimmedSize)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <audio controls src={URL.createObjectURL(result.blob)} className="h-11 w-full" />
                <Button variant="outline" className="min-h-11 shrink-0" onClick={download}>
                  <Download className="mr-2 h-4 w-4" />
                  Save
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
