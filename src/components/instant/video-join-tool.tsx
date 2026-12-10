'use client'

// Join Videos — stitch 2–6 clips into one file, in the order listed, on this
// device via ffmpeg.wasm. Two honest strategies: Fast stream-copies through
// the concat demuxer (instant, but every clip must already share codec and
// resolution — when ffmpeg refuses, the page says exactly that and suggests
// the re-encode), and Re-encode scales and letterboxes every clip into the
// FIRST clip's dimensions (x264 CRF 20 veryfast, AAC 128k). Inputs go into
// MEMFS as clip0.<ext>… plus a concat list.txt. Per-clip first-frame
// thumbnails are grabbed live from each file. Total input cap 300 MB across
// all clips. The engine (~32 MB) self-hosts from /ffmpeg; files never leave
// the tab.

import { useEffect, useState } from 'react'
import { Layers, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  EngineStatusLine,
  FfmpegAlert,
  FfmpegProgress,
  SampleClipButton,
  VideoResult,
  grabFrame,
} from '@/components/instant/video-kit'
import {
  MAX_INPUT_BYTES,
  MAX_INPUT_LINE,
  cancelFfmpeg,
  consumeCancelled,
  getEngine,
  runFfmpeg,
  type EngineStatus,
  type FfmpegInput,
} from '@/lib/ffmpeg-client'

type Strategy = 'copy' | 'reencode'

interface JoinSettings {
  strategy: Strategy
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: JoinSettings = {
  strategy: 'copy',
}

const MAX_CLIPS = 6

interface JoinClip {
  file: File
  /** First-frame data URL from grabFrame, '' when the grab failed, null when
   *  the thumbnail has not been grabbed yet. */
  thumb: string | null
}

const CONTAINER_EXTS = new Set(['mp4', 'mov', 'mkv', 'webm'])
const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
}

function extOf(file: File): string {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase()
  return /^[a-z0-9]{1,5}$/.test(ext) ? ext : 'mp4'
}

function floorEven(v: number): number {
  return Math.max(2, Math.floor(v / 2) * 2)
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoJoinTool() {
  // the strategy, persisted in this browser (sow-videojoin-settings-v1) and
  // restored on mount. The clip list is the payload — never persisted.
  const [settings, set] = useToolSettings('videojoin', DEFAULTS)
  const { strategy } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [clips, setClips] = useState<JoinClip[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function addFiles(incoming: File[]) {
    const videos = incoming.filter((f) => f.type.startsWith('video/'))
    const skipped = incoming.length - videos.length
    const room = MAX_CLIPS - clips.length
    const accepted = videos.slice(0, Math.max(0, room))
    if (videos.length === 0 && incoming.length > 0) setNotice('No video files in that drop.')
    else if (room <= 0) setNotice('Six clips max — nothing added.')
    else if (skipped > 0 && videos.length > room) setNotice(`Six clips max — kept the first ${accepted.length} of ${videos.length}; ${skipped} non-video file${skipped === 1 ? '' : 's'} skipped.`)
    else if (videos.length > room) setNotice(`Six clips max — kept the first ${accepted.length} of ${videos.length}.`)
    else if (skipped > 0) setNotice(`${skipped} non-video file${skipped === 1 ? '' : 's'} skipped.`)
    else setNotice('')
    if (accepted.length === 0) return
    setResult(null)
    setError('')
    setClips((prev) => [...prev, ...accepted.map((file) => ({ file, thumb: null as string | null }))])
  }

  function removeClip(target: JoinClip) {
    setClips((prev) => prev.filter((c) => c !== target))
    setResult(null)
    setError('')
  }

  // First-frame thumbnails: grabFrame(clip.file, 0.1) per clip. Deferred and
  // cancellation-guarded; each clip's thumb is written exactly once (null ->
  // url or ''), so the effect settles instead of looping.
  useEffect(() => {
    const pending = clips.some((c) => c.thumb === null)
    if (!pending) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        for (const clip of clips) {
          if (clip.thumb !== null) continue
          try {
            const frame = await grabFrame(clip.file, 0.1)
            if (cancelled) return
            const url = frame.dataUrl
            setClips((prev) => prev.map((c) => (c === clip && c.thumb === null ? { ...c, thumb: url } : c)))
          } catch {
            if (cancelled) return
            setClips((prev) => prev.map((c) => (c === clip && c.thumb === null ? { ...c, thumb: '' } : c)))
          }
        }
      })()
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [clips])

  async function run() {
    if (clips.length < 2 || busy) return
    const total = clips.reduce((sum, c) => sum + c.file.size, 0)
    if (total > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`Those ${clips.length} clips total ${formatBytes(total)} — ${MAX_INPUT_LINE}`)
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    setProgress(0)
    setEngineStatus('loading')
    try {
      try {
        await getEngine()
      } catch (e) {
        setEngineStatus('error')
        const msg = e instanceof Error ? e.message : 'engine failed to load'
        setError(`${msg}. Reload the page and try again — the engine loads once, then comes from cache.`)
        return
      }
      setEngineStatus('ready')
      // MEMFS inputs: clip0.<ext>… plus the concat demuxer's list.txt.
      const files: FfmpegInput[] = []
      for (let i = 0; i < clips.length; i++) {
        files.push({
          name: `clip${i}.${extOf(clips[i].file)}`,
          bytes: new Uint8Array(await clips[i].file.arrayBuffer()),
        })
      }
      const listText = `${clips.map((c, i) => `file 'clip${i}.${extOf(c.file)}'`).join('\n')}\n`
      files.push({ name: 'list.txt', bytes: new TextEncoder().encode(listText) })

      let args: string[]
      let output: string
      let mime: string
      let note: string
      if (strategy === 'copy') {
        const firstExt = extOf(clips[0].file)
        const container = CONTAINER_EXTS.has(firstExt) ? firstExt : 'mp4'
        output = `output.${container}`
        mime = MIME_BY_EXT[container] ?? 'video/mp4'
        args = [
          '-f', 'concat', '-safe', '0', '-i', 'list.txt',
          '-c', 'copy',
          ...(container === 'mp4' || container === 'mov' ? ['-movflags', '+faststart'] : []),
          output,
        ]
        note = 'Stream copy via the concat demuxer — no re-encode; the clips must already share codec and resolution.'
      } else {
        // Letterbox everything into the FIRST clip's dimensions, read from
        // the file itself (even sizes — encoders need them).
        let w = 0
        let h = 0
        try {
          const frame = await grabFrame(clips[0].file, 0.1)
          w = floorEven(frame.width)
          h = floorEven(frame.height)
        } catch {
          throw new Error("Couldn't read the first clip's dimensions, so the letterboxed re-encode cannot start — try Fast (stream copy) instead.")
        }
        if (w < 2 || h < 2) {
          throw new Error('The first clip reported no usable dimensions — try Fast (stream copy) or put a different clip first.')
        }
        output = 'output.mp4'
        mime = 'video/mp4'
        args = [
          '-f', 'concat', '-safe', '0', '-i', 'list.txt',
          '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`,
          '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
          '-c:a', 'aac', '-b:a', '128k',
          '-movflags', '+faststart',
          output,
        ]
        note = `Every clip scaled and letterboxed (black bars where needed) into the first clip's ${w}×${h} frame — the honest, always-works path.`
      }
      const res = await runFfmpeg({
        files,
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `joined.${strategy === 'copy' ? output.split('.').pop() ?? 'mp4' : 'mp4'}`,
        note,
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setError('Canceled — the engine reloads on the next run.')
      } else if (strategy === 'copy') {
        const msg = e instanceof Error ? e.message : 'processing failed'
        setError(`${msg} — stream copy needs every clip to share the same codec, resolution and frame rate. Switch the strategy to Re-encode to letterbox mismatches into one size.`)
      } else {
        setError(e instanceof Error ? e.message : 'processing failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const totalBytes = clips.reduce((sum, c) => sum + c.file.size, 0)

  return (
    <div className="flex flex-col gap-4" data-testid="video-join-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => addFiles([f])} testId="video-join-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={addFiles}
          accept="video/*"
          multiple
          title="Drop 2–6 clips to join, in order"
          hint="Clips join top-to-bottom; each thumbnail is grabbed from the file itself"
        />

        {notice && !error && (
          <p role="status" data-testid="video-join-notice" className="text-xs text-muted-foreground">
            {notice}
          </p>
        )}

        {clips.length > 0 && (
          <ul className="flex flex-col gap-2" data-testid="video-join-clips">
            {clips.map((clip, i) => (
              <li key={`${clip.file.name}-${clip.file.size}-${i}`} className="flex items-center gap-3 rounded-lg border bg-muted/20 px-3 py-2">
                {clip.thumb ? (
                  <img
                    src={clip.thumb}
                    alt={`First frame of ${clip.file.name}`}
                    className="h-14 w-24 shrink-0 rounded border bg-black object-cover"
                    data-testid={`video-join-thumb-${i}`}
                  />
                ) : (
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded border bg-black text-[10px] text-muted-foreground" data-testid={`video-join-thumb-${i}`}>
                    {clip.thumb === '' ? 'no preview' : 'reading…'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{clip.file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Clip {i + 1} — {formatBytes(clip.file.size)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 shrink-0"
                  onClick={() => removeClip(clip)}
                  disabled={busy}
                  aria-label={`Remove ${clip.file.name} from the list`}
                  data-testid={`video-join-remove-${i}`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {clips.length > 0 && (
          <p className="text-xs text-muted-foreground" data-testid="video-join-total">
            {clips.length} clip{clips.length === 1 ? '' : 's'} — {formatBytes(totalBytes)} total
            {clips.length < 2 ? ' — add at least one more clip.' : ''}
          </p>
        )}

        <div>
          <Label>Strategy</Label>
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Join strategy">
            <button
              type="button"
              aria-pressed={strategy === 'copy'}
              onClick={() => set({ strategy: 'copy' })}
              data-testid="video-join-strategy-copy"
              title="Instant — but requires matching codecs and resolutions"
              className={
                strategy === 'copy'
                  ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                  : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Fast (stream copy)
            </button>
            <button
              type="button"
              aria-pressed={strategy === 'reencode'}
              onClick={() => set({ strategy: 'reencode' })}
              data-testid="video-join-strategy-reencode"
              title="Letterboxes every clip into the first clip's size"
              className={
                strategy === 'reencode'
                  ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                  : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Re-encode (letterbox)
            </button>
          </div>
          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
            <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {strategy === 'copy'
              ? 'Stream copy is instant, but ffmpeg refuses when clips do not share codec, resolution and frame rate — the error will say so and suggest Re-encode.'
              : 'Re-encode scales and pads every clip into the FIRST clip\'s dimensions — letterboxed, always works, minutes not seconds.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={clips.length < 2 || busy} data-testid="video-join-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Joining…' : `Join ${clips.length} clip${clips.length === 1 ? '' : 's'}`}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-join-cancel">
              Cancel
            </Button>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label={strategy === 'copy' ? 'Concatenating' : 'Joining'} />}
      {error && <FfmpegAlert message={error} testId="video-join-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={totalBytes || undefined}
          note={result.note}
          testId="video-join-result"
        />
      )}

      <PrivacyStrip detail="Joining runs on your CPU in this tab via ffmpeg.wasm — the clips never upload, only the strategy choice is stored (sow-videojoin-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoJoinTool
