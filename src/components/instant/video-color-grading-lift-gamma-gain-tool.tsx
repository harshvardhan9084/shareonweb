'use client'

// Lift Gamma Gain Grader — three-way color grading with live split preview,
// video export, and CUBE LUT generation, all on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { DropZone, DownloadAllButton, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  liftR: 0, liftG: 0, liftB: 0,
  gammaR: 1, gammaG: 1, gammaB: 1,
  gainR: 1, gainG: 1, gainB: 1,
}

const CHANNELS = [
  { key: 'R', label: 'Red', color: 'text-red-500' },
  { key: 'G', label: 'Green', color: 'text-green-500' },
  { key: 'B', label: 'Blue', color: 'text-blue-500' },
] as const

export function VideoColorGradingLiftGammaGainTool() {
  const [settings, set] = useToolSettings('video-color-grading-lift-gamma-gain', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [ready, setReady] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [lut, setLut] = useState<Blob | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const frameCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.startsWith('video/')) {
      toast.error('Please pick a video file.')
      return
    }
    setFile(f)
    setVideoUrl(URL.createObjectURL(f))
    setReady(false)
    setLut(null)
    toast.success(`Loaded ${f.name} (${formatBytes(f.size)})`)
  }, [])

  const applyGrade = useCallback((src: CanvasImageSource, canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const w = canvas.width, h = canvas.height
    ctx.drawImage(src, 0, 0, w, h)
    const img = ctx.getImageData(0, 0, w, h)
    const d = img.data
    const { liftR, liftG, liftB, gammaR, gammaG, gammaB, gainR, gainG, gainB } = settings
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        let v = d[i + c] / 255
        const lift = c === 0 ? liftR : c === 1 ? liftG : liftB
        const gamma = c === 0 ? gammaR : c === 1 ? gammaG : gammaB
        const gain = c === 0 ? gainR : c === 1 ? gainG : gainB
        v = Math.max(0, v + lift)
        v = Math.pow(Math.max(0, v), 1 / Math.max(0.01, gamma))
        v = v * Math.max(0, gain)
        d[i + c] = Math.round(Math.min(255, Math.max(0, v * 255)))
      }
    }
    ctx.putImageData(img, 0, 0)
  }, [settings])

  const renderPreview = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return
    const w = canvas.width, h = canvas.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // Left half: original frame
    ctx.drawImage(video, 0, 0, w / 2, h)
    // Right half: graded frame
    const rightCanvas = frameCanvasRef.current
    if (rightCanvas) {
      rightCanvas.width = Math.floor(w / 2)
      rightCanvas.height = h
      applyGrade(video, rightCanvas)
      ctx.drawImage(rightCanvas, w / 2, 0)
    }
  }, [applyGrade])

  const loop = useCallback(() => {
    const frame = () => {
      renderPreview()
      rafRef.current = requestAnimationFrame(frame)
    }
    frame()
  }, [renderPreview])

  useEffect(() => {
    if (!videoUrl) return
    const v = document.createElement('video')
    v.src = videoUrl
    v.crossOrigin = 'anonymous'
    v.muted = true
    v.playsInline = true
    v.onloadedmetadata = () => {
      setDuration(v.duration)
      setReady(true)
      videoRef.current = v
      const canvas = canvasRef.current
      if (canvas) {
        canvas.width = 640
        canvas.height = 360
      }
      v.currentTime = 0
    }
    v.onseeked = () => {
      setCurrentTime(v.currentTime)
      renderPreview()
    }
    v.play().catch(() => {})
    return () => {
      cancelAnimationFrame(rafRef.current)
      v.pause()
      URL.revokeObjectURL(videoUrl)
    }
  }, [videoUrl, renderPreview])

  useEffect(() => {
    if (ready) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(loop)
    }
    return () => cancelAnimationFrame(rafRef.current)
  }, [ready, loop])

  const handleScrub = useCallback((value: number[]) => {
    const v = videoRef.current
    if (!v) return
    const t = value[0]
    v.currentTime = t
    setCurrentTime(t)
  }, [])

  const generateLUT = useCallback(() => {
    const size = 33
    const lines: string[] = []
    lines.push('TITLE "Lift Gamma Gain"')
    lines.push('LUT_3D_SIZE ' + size)
    for (let b = 0; b < size; b++) {
      for (let g = 0; g < size; g++) {
        for (let r = 0; r < size; r++) {
          const rn = r / (size - 1)
          const gn = g / (size - 1)
          const bn = b / (size - 1)
          const { liftR, liftG, liftB, gammaR, gammaG, gammaB, gainR, gainG, gainB } = settings
          const rOut = Math.pow(Math.max(0, rn + liftR), 1 / Math.max(0.01, gammaR)) * Math.max(0, gainR)
          const gOut = Math.pow(Math.max(0, gn + liftG), 1 / Math.max(0.01, gammaG)) * Math.max(0, gainG)
          const bOut = Math.pow(Math.max(0, bn + liftB), 1 / Math.max(0.01, gammaB)) * Math.max(0, gainB)
          lines.push(`${rOut.toFixed(6)} ${gOut.toFixed(6)} ${bOut.toFixed(6)}`)
        }
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    setLut(blob)
    return blob
  }, [settings])

  const exportVideo = useCallback(async () => {
    const v = videoRef.current
    const canvas = canvasRef.current
    if (!v || !canvas) return
    setExporting(true)
    try {
      const stream = canvas.captureStream(30)
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm' })
      const chunks: BlobPart[] = []
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' })
        const base = file ? file.name.replace(/\.[^.]+$/, '') : 'graded'
        downloadBlob(blob, `${base}-graded.webm`)
        toast.success('Graded video downloaded.')
        setExporting(false)
      }
      rec.start()
      const originalTime = v.currentTime
      v.currentTime = 0
      await new Promise<void>((resolve) => {
        v.onseeked = () => resolve()
      })
      v.play()
      await new Promise<void>((resolve) => {
        v.onended = () => resolve()
      })
      rec.stop()
      v.currentTime = originalTime
    } catch {
      toast.error('Export failed. Try a shorter clip.')
      setExporting(false)
    }
  }, [file])

  const resetAll = useCallback(() => {
    set(DEFAULTS)
    toast.success('Grades reset to neutral.')
  }, [set])

  const slider = (label: string, key: 'liftR' | 'liftG' | 'liftB' | 'gammaR' | 'gammaG' | 'gammaB' | 'gainR' | 'gainG' | 'gainB', min: number, max: number, step: number) => (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <Label className="text-muted-foreground">{label}</Label>
        <span className="tabular-nums">{settings[key].toFixed(2)}</span>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[settings[key]]}
        onValueChange={(val) => set({ [key]: val[0] } as Partial<typeof DEFAULTS>)}
        className="py-1"
      />
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your video is never uploaded." />
      {!file ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a video to grade"
          hint="WebM, MP4, or any browser-supported video"
          accept="video/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <canvas ref={canvasRef} className="w-full rounded-md border border-border bg-black" />
            {ready && duration > 0 && (
              <div className="space-y-1">
                <Label htmlFor="scrub">Frame</Label>
                <Slider
                  id="scrub"
                  min={0}
                  max={Math.floor(duration)}
                  step={0.01}
                  value={[currentTime]}
                  onValueChange={handleScrub}
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {CHANNELS.map((ch) => (
              <div key={ch.key} className="space-y-3 rounded-md border border-border p-3">
                <div className={`text-sm font-medium ${ch.color}`}>{ch.label} channel</div>
                {slider('Lift', `lift${ch.key}` as const, -0.5, 0.5, 0.01)}
                {slider('Gamma', `gamma${ch.key}` as const, 0.1, 3, 0.01)}
                {slider('Gain', `gain${ch.key}` as const, 0, 3, 0.01)}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportVideo} disabled={exporting || !ready} className="min-h-11">
              {exporting ? 'Exporting…' : 'Download graded video'}
            </Button>
            <Button variant="outline" onClick={generateLUT} className="min-h-11">Generate CUBE LUT</Button>
            <Button variant="ghost" onClick={resetAll} className="min-h-11">Reset</Button>
          </div>
          {lut && (
            <DownloadAllButton
              files={[{ name: file ? file.name.replace(/\.[^.]+$/, '') + '.cube' : 'grade.cube', blob: lut }]}
              archiveName="lut-export.zip"
            />
          )}
        </>
      )}
    </div>
  )
}
