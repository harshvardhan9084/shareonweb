'use client'

// Webcam Mirror Overlay — live webcam preview with mirror flip, grid overlays,
// and reference image comparison. Captures a PNG snapshot.
// Runs 100% on-device with the Camera and Canvas APIs.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { flip: false, grid: 'none' }

type GridMode = 'none' | 'thirds' | 'cross' | 'golden'

export function VideoWebcamFlipPreviewTool() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState('')
  const [refImage, setRefImage] = useState<string | null>(null)
  const [refName, setRefName] = useState('')
  const [settings, set] = useToolSettings('video-webcam-flip-preview', DEFAULTS)

  useEffect(() => {
    let active = true
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (!active) { s.getTracks().forEach((t) => t.stop()); return }
        setStream(s)
        setError('')
      })
      .catch(() => setError('Camera access was denied or unavailable.'))
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream
      videoRef.current.play().catch(() => {})
    }
    return () => { stream?.getTracks().forEach((t) => t.stop()) }
  }, [stream])

  const drawGrid = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
    ctx.lineWidth = 1
    if (settings.grid === 'thirds') {
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo((w / 3) * i, 0); ctx.lineTo((w / 3) * i, h); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, (h / 3) * i); ctx.lineTo(w, (h / 3) * i); ctx.stroke()
      }
    } else if (settings.grid === 'cross') {
      ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke()
    } else if (settings.grid === 'golden') {
      const a = w / 1.618
      const b = h / 1.618
      ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(w - a, 0); ctx.lineTo(w - a, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, b); ctx.lineTo(w, b); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, h - b); ctx.lineTo(w, h - b); ctx.stroke()
    }
  }, [settings.grid])

  const snapshot = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!video || !canvas || !wrap) return
    const rect = wrap.getBoundingClientRect()
    const w = Math.floor(rect.width)
    const h = Math.floor(rect.height)
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.save()
    if (settings.flip) { ctx.translate(w, 0); ctx.scale(-1, 1) }
    ctx.drawImage(video, 0, 0, w, h)
    ctx.restore()
    if (settings.grid !== 'none') drawGrid(ctx, w, h)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'webcam-snapshot.png')
    }, 'image/png')
  }, [settings.flip, settings.grid, drawGrid])

  const loadRef = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setRefImage(String(reader.result))
      setRefName(file.name)
    }
    reader.readAsDataURL(file)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your camera feed is processed locally in this tab. Nothing is uploaded." />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="flip" checked={settings.flip} onCheckedChange={(v) => set({ flip: v })} />
              <Label htmlFor="flip">Mirror flip</Label>
            </div>
            <div className="w-40">
              <Select value={settings.grid} onValueChange={(v) => set({ grid: v as GridMode })}>
                <SelectTrigger id="grid" className="min-h-11">
                  <SelectValue placeholder="Grid" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No grid</SelectItem>
                  <SelectItem value="thirds">Rule of thirds</SelectItem>
                  <SelectItem value="cross">Center cross</SelectItem>
                  <SelectItem value="golden">Golden ratio</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div ref={wrapRef} className="relative aspect-video overflow-hidden rounded-lg border border-border bg-black">
            <video ref={videoRef} autoPlay playsInline muted className={`h-full w-full object-cover ${settings.flip ? '-scale-x-100' : ''}`} />
            {settings.grid === 'thirds' && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="border border-white/60" />
                ))}
              </div>
            )}
            {settings.grid === 'cross' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-px w-full bg-white/60" />
                <div className="absolute h-full w-px bg-white/60" />
              </div>
            )}
            {settings.grid === 'golden' && (
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute left-[38.2%] top-0 h-full w-px bg-white/60" />
                <div className="absolute right-[38.2%] top-0 h-full w-px bg-white/60" />
                <div className="absolute top-[38.2%] left-0 h-px w-full bg-white/60" />
                <div className="absolute bottom-[38.2%] left-0 h-px w-full bg-white/60" />
              </div>
            )}
          </div>
          <Button onClick={snapshot} className="min-h-11 w-full">Snapshot PNG</Button>
          <canvas ref={canvasRef} className="hidden" />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Reference image</Label>
            {refName && (
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => { setRefImage(null); setRefName('') }}>
                Clear
              </Button>
            )}
          </div>
          {refImage ? (
            <div className="aspect-video overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={refImage} alt="Reference" className="h-full w-full object-cover" />
            </div>
          ) : (
            <DropZone onFiles={loadRef} title="Drop a reference image" hint="PNG or JPG" accept="image/*" multiple={false} />
          )}
        </div>
      </div>
    </div>
  )
}
