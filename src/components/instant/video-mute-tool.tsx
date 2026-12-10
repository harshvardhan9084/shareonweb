'use client'

// Mute Video — strip the audio track from a video without re-encoding a single
// frame. The video stream is stream-copied (-c:v copy) into a fresh container,
// so the job is a remux: seconds not minutes, quality bit-identical. The input
// container is mirrored for MP4, MOV, MKV and WebM; anything else remuxes to
// MP4. Runs on this device via ffmpeg.wasm — the engine (~32 MB) self-hosts
// from /ffmpeg, loads on first use, then the browser cache serves it. Files
// never leave the tab.

import { useState } from 'react'
import { Volume2, VolumeX, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  EngineStatusLine,
  FfmpegAlert,
  FfmpegProgress,
  SampleClipButton,
  VideoProbe,
  VideoResult,
} from '@/components/instant/video-kit'
import {
  MAX_INPUT_BYTES,
  MAX_INPUT_LINE,
  cancelFfmpeg,
  consumeCancelled,
  getEngine,
  inputName,
  runFfmpeg,
  type EngineStatus,
} from '@/lib/ffmpeg-client'

interface MuteSettings {
  /** Also drop subtitle and data tracks. Without it, an MP4 remux re-wraps
   *  subtitles as mov_text (a re-encode of that stream) and some containers
   *  reject subtitles outright. */
  stripExtra: boolean
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: MuteSettings = {
  stripExtra: false,
}

const CONTAINER_EXTS = new Set(['mp4', 'mov', 'mkv', 'webm'])
const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
}

function outputContainer(file: File): { ext: string; mime: string } {
  const raw = (file.name.split('.').pop() ?? '').toLowerCase()
  const ext = CONTAINER_EXTS.has(raw) ? raw : 'mp4'
  return { ext, mime: MIME_BY_EXT[ext] ?? 'video/mp4' }
}

function baseName(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, '')
  return stem || 'video'
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoMuteTool() {
  // the strip-extra toggle, persisted in this browser
  // (sow-videomute-settings-v1) and restored on mount. The video file itself
  // is never persisted.
  const [settings, set] = useToolSettings('videomute', DEFAULTS)
  const { stripExtra } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function acceptFile(next: File | null) {
    setFile(next)
    setResult(null)
    setError('')
  }

  async function run() {
    if (!file || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That video is ${formatBytes(file.size)} — ${MAX_INPUT_LINE}`)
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
      const input = inputName(file)
      const { ext, mime } = outputContainer(file)
      const output = `output.${ext}`
      const args = [
        '-i', input,
        '-an',
        '-c:v', 'copy',
        ...(stripExtra ? ['-sn', '-dn'] : []),
        ...(ext === 'mp4' || ext === 'mov' ? ['-movflags', '+faststart'] : []),
        output,
      ]
      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}.${ext}`,
        note: `No re-encode — seconds not minutes, quality unchanged${stripExtra ? '; subtitle and data tracks dropped too' : ''}.`,
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setError('Canceled — the engine reloads on the next run.')
      } else {
        setError(e instanceof Error ? e.message : 'processing failed')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4" data-testid="video-mute-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-mute-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to mute"
          hint="MP4, WebM, MOV or MKV — the audio track is removed on this device"
        />

        <VideoProbe file={file} testId="video-mute-probe" />

        <div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={stripExtra}
              onCheckedChange={(v) => set({ stripExtra: v })}
              aria-label="Also strip subtitle and data tracks"
              data-testid="video-mute-strip"
            />
            Also strip subtitle and data tracks
          </label>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Off, an MP4 remux re-wraps subtitles as mov_text; some containers refuse subtitle streams outright. On, only the picture is kept.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-mute-run" className="min-h-[44px]">
            {stripExtra ? <VolumeX className="mr-1 h-4 w-4" aria-hidden="true" /> : <Volume2 className="mr-1 h-4 w-4" aria-hidden="true" />}
            {busy ? 'Muting…' : 'Remove audio track'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-mute-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              Stream copy — the picture is never re-encoded, so a remux of a large file still finishes in seconds.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Remuxing" />}
      {error && <FfmpegAlert message={error} testId="video-mute-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-mute-result"
        />
      )}

      <PrivacyStrip detail="Muting is a remux that runs on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the strip-extra toggle is stored (sow-videomute-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoMuteTool
