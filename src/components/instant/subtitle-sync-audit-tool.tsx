'use client'

// Subtitle Sync Audit — loads SRT/VTT + video, renders cue blocks on a canvas
// timeline, flags short/overlapping cues, and lets you shift the whole track
// before downloading a corrected SRT. All processing happens in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { shiftMs: 0 }

interface Cue {
  index: number
  start: number
  end: number
  text: string
  short: boolean
  overlap: boolean
}

function parseTimecode(tc: string): number {
  const parts = tc.trim().split(/[:.,]/).map(Number)
  return parts[0] * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0) + (parts[3] || 0) / 1000
}

function formatTimecode(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const ms = Math.round((sec % 1) * 1000)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

function parseSRT(text: string): Cue[] {
  const blocks = text.split(/\r?\n\r?\n/).filter((b) => b.trim().length > 0)
  const cues: Cue[] = []
  for (const block of blocks) {
    const lines = block.split(/\r?\n/)
    const timeMatch = lines.find((l) => l.includes('-->'))
    if (!timeMatch) continue
    const m = timeMatch.match(/([\d:.]+)\s*-->\s*([\d:.]+)/)
    if (!m) continue
    const start = parseTimecode(m[1])
    const end = parseTimecode(m[2])
    const textStart = lines.indexOf(timeMatch) + 1
    const text = lines.slice(textStart).join(' ').trim()
    cues.push({ index: cues.length + 1, start, end, text, short: end - start < 0.5, overlap: false })
  }
  for (let i = 1; i < cues.length; i++) {
    if (cues[i].start < cues[i - 1].end) {
      cues[i].overlap = true
      cues[i - 1].overlap = true
    }
  }
  return cues
}

export function SubtitleSyncAuditTool() {
  const [cues, setCues] = useState<Cue[]>([])
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoDur, setVideoDur] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [fileName, setFileName] = useState('')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)
  const { pick: pickSub, input: subInput } = useFilePick('.srt,.vtt', false, false, (files) => {
    const f = files[0]
    setFileName(f.name)
    const reader = new FileReader()
    reader.onload = () => {
      const cues = parseSRT(String(reader.result))
      if (cues.length === 0) {
        toast.error('No cues found in that file.')
        return
      }
      setCues(cues)
      toast.success(`Loaded ${cues.length} cues.`)
    }
    reader.readAsText(f)
  })
  const { pick: pickVideo, input: videoInput } = useFilePick('video/*', false, false, (files) => {
    const f = files[0]
    const url = URL.createObjectURL(f)
    setVideoUrl(url)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.src = url
    v.onloadedmetadata = () => setVideoDur(v.duration)
  })
  const [settings, set] = useToolSettings('subtitle-sync-audit', DEFAULTS)

  const drawTimeline = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    if (cues.length === 0 || videoDur <= 0) return
    const shift = settings.shiftMs / 1000
    ctx.fillStyle = 'hsl(var(--muted))'
    ctx.fillRect(0, 0, w, h)
    const trackH = h - 24
    cues.forEach((cue) => {
      const s = Math.max(0, cue.start + shift)
      const e = Math.min(videoDur, cue.end + shift)
      const x = (s / videoDur) * w
      const w2 = Math.max(2, ((e - s) / videoDur) * w)
      ctx.fillStyle = cue.overlap ? '#ef4444' : cue.short ? '#f59e0b' : 'hsl(var(--primary))'
      ctx.fillRect(x, 8, w2, trackH - 16)
    })
    const playX = (currentTime / videoDur) * w
    ctx.fillStyle = 'hsl(var(--foreground))'
    ctx.fillRect(playX - 1, 0, 2, h)
  }, [cues, videoDur, currentTime, settings.shiftMs])

  useEffect(() => {
    const loop = () => {
      const v = videoRef.current
      if (v) setCurrentTime(v.currentTime)
      drawTimeline()
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [drawTimeline])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const v = videoRef.current
    if (!v || videoDur <= 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    v.currentTime = ratio * videoDur
  }, [videoDur])

  const downloadCorrected = useCallback(() => {
    if (cues.length === 0) {
      toast.error('Load a subtitle file first.')
      return
    }
    const shift = settings.shiftMs / 1000
    const lines: string[] = []
    cues.forEach((cue) => {
      lines.push(String(cue.index), `${formatTimecode(Math.max(0, cue.start + shift))} --> ${formatTimecode(Math.max(0, cue.end + shift))}`, cue.text, '')
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/srt' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.(srt|vtt)$/i, ''), 'subtitles') + '.srt')
    toast.success('SRT downloaded.')
  }, [cues, fileName, settings.shiftMs])

  const clearAll = useCallback(() => {
    setCues([])
    setVideoUrl(null)
    setVideoDur(0)
    setCurrentTime(0)
    setFileName('')
    set({ shiftMs: 0 })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your video and subtitle file are processed locally in this tab — nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Video file</Label>
          <Button variant="outline" className="min-h-11 w-full" onClick={pickVideo}>Choose video</Button>
          {videoInput}
        </div>
        <div className="space-y-2">
          <Label>Subtitle file (SRT or VTT)</Label>
          <Button variant="outline" className="min-h-11 w-full" onClick={pickSub}>Choose subtitles</Button>
          {subInput}
        </div>
      </div>
      {videoUrl && (
        <video ref={videoRef} src={videoUrl} className="hidden" controls />
      )}
      {cues.length > 0 && videoDur > 0 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shift-slider">Shift all cues: {settings.shiftMs} ms</Label>
            <Slider id="shift-slider" min={-5000} max={5000} step={50} value={[settings.shiftMs]} onValueChange={(v) => set({ shiftMs: v[0] })} />
          </div>
          <canvas ref={canvasRef} onClick={handleCanvasClick} className="h-24 w-full cursor-pointer rounded-lg border" />
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={downloadCorrected}>Download corrected SRT</Button>
            <TwoStepClear question="Clear everything?" onErase={clearAll} confirmLabel="Clear" />
          </div>
        </div>
      )}
      {cues.length === 0 && (
        <p className="text-sm text-muted-foreground">Load a video and a subtitle file to start the audit.</p>
      )}
    </div>
  )
}