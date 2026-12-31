'use client'

// Mic Check Card — records a 5-second clip, plots live waveform and RMS level,
// and tells you if your input is in a target dB range. All audio processing
// happens in this tab with the Web Audio API and Canvas — nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: -18 }

const TARGETS = [
  { value: '-12', label: '-12 dB (loud)' },
  { value: '-18', label: '-18 dB (standard)' },
  { value: '-24', label: '-24 dB (quiet)' },
]

export function PodcastMicCheckTool() {
  const [settings, set] = useToolSettings('podcast-mic-check', DEFAULTS)
  const [recording, setRecording] = useState(false)
  const [status, setStatus] = useState<'' | 'ok' | 'too-quiet'>('')
  const [waveUrl, setWaveUrl] = useState('')
  const [csvUrl, setCsvUrl] = useState('')
  const streamRef = useRef<MediaStream | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)
  const samplesRef = useRef<number[]>([])
  const startRef = useRef<number>(0)

  const stopRecording = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setRecording(false)

    const samples = samplesRef.current
    if (samples.length === 0) {
      toast.error('No audio captured — check your microphone.')
      return
    }

    // Compute average RMS in dB
    const rms = Math.sqrt(samples.reduce((a, b) => a + b * b, 0) / samples.length)
    const db = 20 * Math.log10(rms || 0.0001)
    setStatus(db >= settings.target ? 'ok' : 'too-quiet')

    // Draw waveform PNG
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        const w = canvas.width
        const h = canvas.height
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#111'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let i = 0; i < samples.length; i++) {
          const x = (i / samples.length) * w
          const y = h / 2 - (samples[i] / 2) * h
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
        canvas.toBlob((blob) => {
          if (blob) {
            setWaveUrl(URL.createObjectURL(blob))
            downloadBlob(blob, 'mic-check-waveform.png')
          }
        })
      }
    }

    // Build CSV
    const csvRows = ['time_ms,rms']
    const step = 5000 / samples.length
    samples.forEach((s, i) => {
      const t = Math.round(i * step)
      const dbAt = 20 * Math.log10(s || 0.0001)
      csvRows.push(`${t},${dbAt.toFixed(2)}`)
    })
    const csv = csvRows.join('\n')
    const csvBlob = new Blob([csv], { type: 'text/csv' })
    setCsvUrl(URL.createObjectURL(csvBlob))
    downloadBlob(csvBlob, 'mic-check-levels.csv')

    toast.success('Mic check complete — files downloaded.')
  }, [settings.target])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const audioCtx = new AudioContext()
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)
      streamRef.current = stream
      analyserRef.current = analyser
      samplesRef.current = []
      startRef.current = performance.now()
      setRecording(true)
      setStatus('')

      const data = new Uint8Array(analyser.frequencyBinCount)
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')

      const tick = () => {
        if (!analyserRef.current) return
        analyserRef.current.getByteTimeDomainData(data)
        let sum = 0
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / data.length)
        samplesRef.current.push(rms)

        if (ctx && canvas) {
          const w = canvas.width
          const h = canvas.height
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, w, h)
          ctx.strokeStyle = '#111'
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i < data.length; i++) {
            const x = (i / data.length) * w
            const y = h / 2 - ((data[i] - 128) / 128) * (h / 2)
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }

        if (performance.now() - startRef.current >= 5000) {
          stopRecording()
          return
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch {
      toast.error('Microphone access denied or unavailable.')
    }
  }, [stopRecording])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio never leaves this device — it is processed entirely in your browser." />
      <div className="space-y-2">
        <Label htmlFor="target-db">Target level</Label>
        <Select value={String(settings.target)} onValueChange={(v) => set({ target: Number(v) })}>
          <SelectTrigger id="target-db" className="min-h-11 w-full">
            <SelectValue placeholder="Choose target dB" />
          </SelectTrigger>
          <SelectContent>
            {TARGETS.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="waveform-canvas">Live waveform</Label>
        <canvas
          id="waveform-canvas"
          ref={canvasRef}
          width={600}
          height={200}
          className="w-full rounded-md border bg-background"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={recording ? stopRecording : startRecording} className="min-h-11">
          {recording ? 'Stop' : 'Record 5s'}
        </Button>
        {status === 'ok' && (
          <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">✓ OK</span>
        )}
        {status === 'too-quiet' && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">⚠ Too quiet</span>
        )}
      </div>
      {(waveUrl || csvUrl) && (
        <div className="flex flex-wrap gap-2">
          {waveUrl && (
            <a href={waveUrl} download="mic-check-waveform.png" className="min-h-11 inline-flex items-center rounded-md border px-4 text-sm font-medium">
              Waveform PNG
            </a>
          )}
          {csvUrl && (
            <a href={csvUrl} download="mic-check-levels.csv" className="min-h-11 inline-flex items-center rounded-md border px-4 text-sm font-medium">
              Levels CSV
            </a>
          )}
        </div>
      )}
    </div>
  )
}
