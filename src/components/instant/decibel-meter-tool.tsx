'use client'

// Decibel Meter — live room loudness from your microphone with reference levels.
// Uses the Web Audio API entirely on-device; no audio ever leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Pause, Play } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DecibelMeterTool() {
  const [running, setRunning] = useState(false)
  const [level, setLevel] = useState(0)
  const [peak, setPeak] = useState(0)
  const [streamActive, setStreamActive] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const peakRef = useRef(-Infinity)
  const [settings, setSettings] = useToolSettings('decibel-meter', { smooth: true })

  const computeDb = useCallback(() => {
    if (!analyserRef.current) return -Infinity
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteTimeDomainData(data)
    let sum = 0
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128
      sum += v * v
    }
    const rms = Math.sqrt(sum / data.length)
    return rms > 0 ? 20 * Math.log10(rms) : -Infinity
  }, [])

  const updateLevel = useCallback(() => {
    const db = computeDb()
    const display = db === -Infinity ? 0 : Math.max(0, Math.min(100, (db + 60) / 1.2))
    setLevel(display)
    if (db > peakRef.current) {
      peakRef.current = db
      setPeak(display)
    }
    rafRef.current = requestAnimationFrame(updateLevel)
  }, [computeDb])

  const start = useCallback(async () => {
    if (running) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = settings.smooth ? 0.8 : 0
      source.connect(analyser)
      analyserRef.current = analyser
      setStreamActive(true)
      setRunning(true)
      peakRef.current = -Infinity
      setLevel(0)
      setPeak(0)
      updateLevel()
    } catch {
      toast.error('Microphone access was denied or unavailable.')
    }
  }, [running, settings.smooth, updateLevel])

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    analyserRef.current = null
    setStreamActive(false)
    setRunning(false)
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  const downloadSummary = useCallback(() => {
    const peakDb = peakRef.current
    const peakDisplay = peakDb === -Infinity ? '-' : peakDb.toFixed(1)
    const lines = [
      'Decibel Meter Summary',
      '---------------------',
      `Peak level: ${peakDisplay} dB`,
      `Final level: ${level.toFixed(1)} dB`,
      `Generated: ${new Date().toLocaleString()}`,
      'Runs entirely on-device',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('decibel-meter-summary.txt'))
  }, [level])

  const referenceLabel = useCallback((db: number) => {
    if (db < 10) return 'Silent room'
    if (db < 30) return 'Whisper'
    if (db < 50) return 'Quiet office'
    if (db < 70) return 'Normal conversation'
    if (db < 85) return 'Busy street'
    if (db < 100) return 'Loud concert'
    return 'Jet engine'
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed live in this tab. Nothing is recorded or sent anywhere." />
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Live Level</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold tabular-nums">{level.toFixed(0)}</span>
            <span className="text-muted-foreground">dB</span>
            <Badge variant="secondary" className="ml-auto">{referenceLabel(level)}</Badge>
          </div>
          <Progress value={level} className="h-3" />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Peak: {peak.toFixed(0)} dB</span>
            <span>{streamActive ? 'Listening' : 'Idle'}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {!running ? (
              <Button onClick={start} className="min-h-11">
                <Play className="mr-2 h-4 w-4" /> Start
              </Button>
            ) : (
              <Button onClick={stop} variant="destructive" className="min-h-11">
                <Pause className="mr-2 h-4 w-4" /> Stop
              </Button>
            )}
            <Button onClick={downloadSummary} variant="outline" className="min-h-11" disabled={!streamActive}>
              <Download className="mr-2 h-4 w-4" /> Summary
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reference Levels</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between"><span>Silent room</span><span className="font-medium">0–10 dB</span></div>
          <div className="flex justify-between"><span>Whisper</span><span className="font-medium">20–30 dB</span></div>
          <div className="flex justify-between"><span>Quiet office</span><span className="font-medium">30–50 dB</span></div>
          <div className="flex justify-between"><span>Conversation</span><span className="font-medium">50–70 dB</span></div>
          <div className="flex justify-between"><span>Busy street</span><span className="font-medium">70–85 dB</span></div>
          <div className="flex justify-between"><span>Concert</span><span className="font-medium">85–100 dB</span></div>
          <div className="flex justify-between"><span>Jet engine</span><span className="font-medium">100+ dB</span></div>
        </CardContent>
      </Card>
    </div>
  )
}
