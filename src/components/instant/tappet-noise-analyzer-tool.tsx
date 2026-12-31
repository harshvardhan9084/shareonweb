'use client'

// Tappet Noise Analyzer — measures rhythmic clicking in engine audio (2–6 kHz band)
// and infers RPM + lifter condition. All processing is on-device via Web Audio API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { cylinders: '8' }

interface ClickInfo {
  count: number
  rateHz: number
  rpm: number
}

async function analyzeAudio(file: File): Promise<ClickInfo | null> {
  const arrayBuffer = await file.arrayBuffer()
  const audioCtx = new AudioContext()
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
  await audioCtx.close()

  if (audioBuffer.duration < 1) {
    toast.warning('Clip is under 1 second — results may be unreliable.')
  }

  const channel = audioBuffer.getChannelData(0)
  const sampleRate = audioBuffer.sampleRate
  const hop = Math.floor(sampleRate * 0.01) // 10ms hop
  const fftSize = 2048

  const clickTimes: number[] = []
  let prevEnergy = 0

  for (let start = 0; start + fftSize < channel.length; start += hop) {
    const slice = channel.subarray(start, start + fftSize)
    const timeData = new Float32Array(slice)

    // Band-pass energy for 2–6 kHz using Goertzel-like bin summation
    let bandEnergy = 0
    const binLow = Math.floor((2000 / sampleRate) * fftSize)
    const binHigh = Math.floor((6000 / sampleRate) * fftSize)

    for (let i = binLow; i <= binHigh; i++) {
      const w = 2 * Math.PI * (i / fftSize)
      let real = 0
      let imag = 0
      for (let j = 0; j < timeData.length; j++) {
        const angle = w * j
        real += timeData[j] * Math.cos(angle)
        imag -= timeData[j] * Math.sin(angle)
      }
      bandEnergy += Math.sqrt(real * real + imag * imag)
    }

    bandEnergy /= (binHigh - binLow + 1)

    if (bandEnergy > prevEnergy * 1.5 && bandEnergy > 0.05) {
      clickTimes.push(start / sampleRate)
    }
    prevEnergy = bandEnergy
  }

  if (clickTimes.length < 3) {
    return null
  }

  const intervals: number[] = []
  for (let i = 1; i < clickTimes.length; i++) {
    intervals.push(clickTimes[i] - clickTimes[i - 1])
  }
  intervals.sort((a, b) => a - b)
  const medianInterval = intervals[Math.floor(intervals.length / 2)]
  const rateHz = 1 / medianInterval
  const rpm = rateHz * 60
  const count = clickTimes.length

  return { count, rateHz, rpm }
}

function diagnose(rpm: number, cylinders: number): string {
  // For a 4-stroke engine, firing events per revolution = cylinders / 2
  const expectedHz = (rpm / 60) * (cylinders / 2)
  const ratio = rpm / expectedHz

  if (ratio > 1.3) return 'mechanical too loose'
  if (ratio < 0.7) return 'worn lifter'
  return 'normal hydraulic'
}

export function TappetNoiseAnalyzerTool() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ rpm: number; diagnosis: string; count: number } | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [settings, set] = useToolSettings('tappet-noise-analyzer', DEFAULTS)

  const { pick, input } = useFilePick('audio/*', false, false, (files) => {
    if (files[0]) {
      setAudioFile(files[0])
      setResult(null)
    }
  })

  const run = useCallback(async () => {
    if (!audioFile) {
      toast.error('Upload an audio clip first.')
      return
    }
    setAnalyzing(true)
    try {
      const info = await analyzeAudio(audioFile)
      if (!info) {
        setResult(null)
        toast('Quiet — likely not tappet noise.')
        return
      }
      const diagnosis = diagnose(info.rpm, parseInt(settings.cylinders))
      setResult({ rpm: Math.round(info.rpm), diagnosis, count: info.count })
    } catch {
      toast.error('Could not decode audio. Try an MP3 or WAV.')
    } finally {
      setAnalyzing(false)
    }
  }, [audioFile, settings.cylinders])

  const download = useCallback(() => {
    if (!result || !audioFile) return
    const text = `Tappet Noise Analysis\nClip: ${audioFile.name}\nCylinders: ${settings.cylinders}\nClicks detected: ${result.count}\nInferred RPM: ${result.rpm}\nDiagnosis: ${result.diagnosis}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, `tappet-analysis-${Date.now()}.txt`)
  }, [result, audioFile, settings.cylinders])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed locally with the Web Audio API — nothing is uploaded." />

      <div className="space-y-2">
        <Label>Engine audio clip</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={pick} variant="outline" className="min-h-11 flex-1">
            Choose file
          </Button>
          {input}
          <Button
            onClick={() => fileInputRef.current?.click()}
            variant="outline"
            className="min-h-11 flex-1"
          >
            Record
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) {
                setAudioFile(f)
                setResult(null)
              }
            }}
          />
        </div>
        {audioFile && <p className="text-sm text-muted-foreground">{audioFile.name}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="cylinders">Cylinder count</Label>
        <Select value={settings.cylinders} onValueChange={(v) => set({ cylinders: v })}>
          <SelectTrigger id="cylinders" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select cylinders" />
          </SelectTrigger>
          <SelectContent>
            {['4', '6', '8', '10', '12'].map((c) => (
              <SelectItem key={c} value={c}>{c} cylinders</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} disabled={analyzing} className="min-h-11 w-full sm:w-auto">
        {analyzing ? 'Analyzing…' : 'Analyze'}
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Inferred RPM</p>
              <p className="text-2xl font-semibold">{result.rpm}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Clicks detected</p>
              <p className="text-2xl font-semibold">{result.count}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Diagnosis</p>
              <p className="text-lg font-medium">{result.diagnosis}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={download} className="min-h-11">Download Analysis</Button>
          </div>
        </div>
      )}
    </div>
  )
}
