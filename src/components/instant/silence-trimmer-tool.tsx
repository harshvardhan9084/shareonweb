'use client'

// Silence Trimmer — trims leading, trailing, and long internal silences from WAV files.
// Everything runs on the device: the file is decoded with AudioContext and processed in memory.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { formatBytes, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  threshold: 0.02,
  minSilence: 0.5,
}

export function SilenceTrimmerTool() {
  const [settings, set] = useToolSettings('silence-trimmer', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [originalDuration, setOriginalDuration] = useState(0)
  const [trimmedDuration, setTrimmedDuration] = useState(0)
  const [trimmedBlob, setTrimmedBlob] = useState<Blob | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    return audioContextRef.current
  }, [])

  const encodeWav = useCallback((buffer: AudioBuffer) => {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const bufferSize = 44 + dataSize
    const wav = new ArrayBuffer(bufferSize)
    const view = new DataView(wav)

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

    const floatTo16BitPCM = (offset: number, float32Array: Float32Array) => {
      for (let i = 0; i < float32Array.length; i++, offset += 2) {
        const s = Math.max(-1, Math.min(1, float32Array[i]))
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true)
      }
    }

    floatTo16BitPCM(44, buffer.getChannelData(0))
    return new Blob([wav], { type: 'audio/wav' })
  }, [])

  const processFile = useCallback(async (file: File) => {
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please select a WAV file.')
      return
    }

    setIsProcessing(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const audioContext = getAudioContext()
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
      const channelData = audioBuffer.getChannelData(0)
      const sampleRate = audioBuffer.sampleRate
      const duration = audioBuffer.duration
      const threshold = settings.threshold
      const minSilenceSamples = Math.max(1, Math.floor(settings.minSilence * sampleRate))

      // Find trim boundaries
      let start = 0
      while (start < channelData.length - 1 && Math.abs(channelData[start]) <= threshold) {
        start++
      }

      let end = channelData.length - 1
      while (end > start && Math.abs(channelData[end]) <= threshold) {
        end--
      }

      if (end <= start) {
        toast.error('The file appears to be entirely silent.')
        setIsProcessing(false)
        return
      }

      // Build trimmed samples, collapsing long silences
      const kept: number[] = []
      let i = start
      while (i <= end) {
        if (Math.abs(channelData[i]) > threshold) {
          kept.push(channelData[i])
          i++
        } else {
          const silenceStart = i
          while (i <= end && Math.abs(channelData[i]) <= threshold) {
            i++
          }
          const silenceLength = i - silenceStart
          if (silenceLength < minSilenceSamples) {
            for (let j = silenceStart; j < i; j++) {
              kept.push(channelData[j])
            }
          } else {
            const gapSamples = Math.max(1, Math.floor(0.05 * sampleRate))
            for (let j = 0; j < gapSamples; j++) {
              kept.push(0)
            }
          }
        }
      }

      if (kept.length === 0) {
        toast.error('No audio remained after trimming.')
        setIsProcessing(false)
        return
      }

      const trimmedBuffer = audioContext.createBuffer(1, kept.length, sampleRate)
      const trimmedData = trimmedBuffer.getChannelData(0)
      for (let j = 0; j < kept.length; j++) {
        trimmedData[j] = kept[j]
      }

      const wavBlob = encodeWav(trimmedBuffer)
      setFileName(file.name)
      setFileSize(file.size)
      setOriginalDuration(duration)
      setTrimmedDuration(trimmedBuffer.duration)
      setTrimmedBlob(wavBlob)
      toast.success('Silence trimmed successfully.')
    } catch {
      toast.error('Could not read that WAV file.')
    } finally {
      setIsProcessing(false)
    }
  }, [settings, getAudioContext, encodeWav])

  const handleFile = useCallback((files: File[]) => {
    if (files.length > 0) {
      processFile(files[0])
    }
  }, [processFile])

  const handleDownload = useCallback(() => {
    if (trimmedBlob) {
      const base = fileName.replace(/\.wav$/i, '') || 'audio'
      downloadBlob(trimmedBlob, `${base}-trimmed.wav`)
    }
  }, [trimmedBlob, fileName])

  const handleCopy = useCallback(() => {
    if (trimmedBlob) {
      copyWithFeedback(`Trimmed ${fileName} from ${originalDuration.toFixed(1)}s to ${trimmedDuration.toFixed(1)}s`)
    }
  }, [trimmedBlob, fileName, originalDuration, trimmedDuration])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio file is processed entirely on this device — nothing is ever uploaded." />

      <div className="space-y-2">
        <Label htmlFor="wav-input" className="text-sm font-medium">WAV file</Label>
        <input
          id="wav-input"
          type="file"
          accept=".wav,audio/wav"
          onChange={(e) => {
            const files = e.target.files
            if (files && files.length > 0) {
              handleFile(Array.from(files))
            }
          }}
          className="min-h-11 w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground hover:file:bg-primary/90"
        />
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="threshold" className="text-sm font-medium">Silence threshold</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.threshold * 100)}%</span>
          </div>
          <Slider
            id="threshold"
            min={0.005}
            max={0.1}
            step={0.005}
            value={[settings.threshold]}
            onValueChange={(v) => set({ threshold: v[0] })}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">Higher values treat more audio as silence.</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="min-silence" className="text-sm font-medium">Minimum silence</Label>
            <span className="text-sm text-muted-foreground">{settings.minSilence.toFixed(1)}s</span>
          </div>
          <Select
            value={settings.minSilence.toString()}
            onValueChange={(v) => set({ minSilence: parseFloat(v) })}
          >
            <SelectTrigger id="min-silence" className="min-h-11 w-full">
              <span>{settings.minSilence.toFixed(1)}s</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.25">0.25s</SelectItem>
              <SelectItem value="0.5">0.5s</SelectItem>
              <SelectItem value="1">1s</SelectItem>
              <SelectItem value="2">2s</SelectItem>
              <SelectItem value="3">3s</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Silences longer than this are removed.</p>
        </div>
      </div>

      {isProcessing && (
        <div className="rounded-md border border-border bg-muted p-4 text-center text-sm text-muted-foreground">
          Processing audio…
        </div>
      )}

      {trimmedBlob && !isProcessing && (
        <div className="space-y-4 rounded-md border border-border bg-background p-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Original</p>
              <p className="font-medium">{originalDuration.toFixed(1)}s</p>
              <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Trimmed</p>
              <p className="font-medium">{trimmedDuration.toFixed(1)}s</p>
              <p className="text-xs text-muted-foreground">{formatBytes(trimmedBlob.size)}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleDownload} className="min-h-11 flex-1">Download WAV</Button>
            <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">Copy summary</Button>
          </div>
        </div>
      )}
    </div>
  )
}
