'use client'

// Video Pattern Loop Detect — finds the exact loop point in a GIF-style video
// by hashing keyframes and detecting repeating patterns. All processing uses
// the HTMLVideoElement and Canvas APIs in this tab, so nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { sampleEvery: 0.5 }

interface FrameHash {
  time: number
  hash: string
}

function hashFrame(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number): string {
  const data = ctx.getImageData(0, 0, w, h).data
  let h1 = 0, h2 = 0, h3 = 0, h4 = 0
  for (let i = 0; i < data.length; i += 4) {
    h1 = (h1 * 31 + data[i]) >>> 0
    h2 = (h2 * 31 + data[i + 1]) >>> 0
    h3 = (h3 * 31 + data[i + 2]) >>> 0
    h4 = (h4 * 31 + data[i + 3]) >>> 0
  }
  return h1.toString(16) + h2.toString(16) + h3.toString(16) + h4.toString(16)
}

function findLoop(frames: FrameHash[]): { start: number; end: number; repeated: number; seam: boolean } | null {
  if (frames.length < 4) return null
  for (let len = 2; len <= Math.floor(frames.length / 2); len++) {
    const first = frames.slice(0, len).map(f => f.hash).join('|')
    const second = frames.slice(len, len * 2).map(f => f.hash).join('|')
    if (first === second) {
      const repeated = (frames.length - len) / frames.length
      const seam = frames[len - 1].hash !== frames[len].hash
      return { start: 0, end: len - 1, repeated, seam }
    }
  }
  return null
}

export function VideoPatternLoopDetectTool() {
  const [settings, set] = useToolSettings('video-pattern-loop-detect', DEFAULTS)
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<{ loop: { start: number; end: number; repeated: number; seam: boolean } | null; totalFrames: number; duration: number; firstFrame: string; lastFrame: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const { pick, input } = useFilePick('video/*', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    await analyzeVideo(objectUrl)
    URL.revokeObjectURL(objectUrl)
  })

  const analyzeVideo = useCallback(async (src: string) => {
    setBusy(true)
    setResult(null)
    try {
      const video = document.createElement('video')
      video.src = src
      video.muted = true
      video.playsInline = true
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve
        video.onerror = () => reject(new Error('Could not load video'))
      })
      const duration = video.duration
      if (!duration || duration <= 0) throw new Error('Invalid video duration')

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')

      const w = 32, h = 18
      canvas.width = w
      canvas.height = h

      const frames: FrameHash[] = []
      const step = settings.sampleEvery
      for (let t = 0; t < duration; t += step) {
        video.currentTime = t
        await new Promise((resolve) => {
          video.onseeked = resolve
          video.onseeked = null
          setTimeout(resolve, 50)
        })
        ctx.drawImage(video, 0, 0, w, h)
        frames.push({ time: t, hash: hashFrame(canvas, ctx, w, h) })
      }

      const loop = findLoop(frames)
      const firstFrame = frames[0]?.time.toFixed(2) ?? '0.00'
      const lastFrame = frames[frames.length - 1]?.time.toFixed(2) ?? '0.00'
      setResult({ loop, totalFrames: frames.length, duration, firstFrame, lastFrame })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Analysis failed')
    } finally {
      setBusy(false)
    }
  }, [settings.sampleEvery])

  const runFromUrl = useCallback(async () => {
    const trimmed = url.trim()
    if (!trimmed) {
      toast.error('Paste a video link first.')
      return
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error('That does not look like a video URL.')
      return
    }
    await analyzeVideo(trimmed)
  }, [url, analyzeVideo])

  const downloadComparison = useCallback(() => {
    if (!result) return
    const blob = new Blob(
      [`Loop: ${result.loop ? `frame ${result.loop.start}–${result.loop.end}` : 'none'}\nRepeated: ${result.loop ? Math.round(result.loop.repeated * 100) + '%' : '0%'}\nSeam: ${result.loop ? (result.loop.seam ? 'visible' : 'not visible') : 'n/a'}\nTotal frames: ${result.totalFrames}\nFirst frame: ${result.firstFrame}s\nLast frame: ${result.lastFrame}s`],
      { type: 'text/plain' }
    )
    return [{ name: safeFilename('loop-report', 'txt'), blob }]
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Video frames are analyzed in this tab with the canvas API — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="video-url">Video link</Label>
        <Input
          id="video-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/clip.mp4"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={runFromUrl} disabled={busy} className="min-h-11 flex-1">
          {busy ? 'Analyzing…' : 'Detect Loop'}
        </Button>
        <Button variant="outline" onClick={pick} disabled={busy} className="min-h-11 flex-1">
          Upload Clip
        </Button>
      </div>
      {input}
      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          {result.loop ? (
            <>
              <div className="flex flex-wrap gap-2">
                <Badge>Loop: frame {result.loop.start}–{result.loop.end}</Badge>
                <Badge variant="secondary">Repeated: {Math.round(result.loop.repeated * 100)}%</Badge>
                <Badge variant={result.loop.seam ? 'destructive' : 'default'}>
                  {result.loop.seam ? 'Seam visible' : 'Seamless'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {result.loop.seam
                  ? 'A periodic seam appears at the loop junction — consider trimming a frame or two.'
                  : 'No visible seam at the loop junction — the loop should play cleanly.'}
              </p>
            </>
          ) : (
            <div className="space-y-2">
              <Badge variant="secondary">No loop found</Badge>
              <p className="text-sm text-muted-foreground">
                This video does not appear to repeat. Best guess: trim at frame 0–{Math.max(0, result.totalFrames - 2)} for a shorter clip.
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-background p-2">
              <span className="text-muted-foreground">First frame:</span> {result.firstFrame}s
            </div>
            <div className="rounded-md bg-background p-2">
              <span className="text-muted-foreground">Last frame:</span> {result.lastFrame}s
            </div>
          </div>
          <DownloadAllButton files={downloadComparison() ?? []} archiveName="loop-report.zip" />
        </div>
      )}
    </div>
  )
}
