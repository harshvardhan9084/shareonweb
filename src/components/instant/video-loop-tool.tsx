'use client'

// Video Loop — repeat a clip a fixed number of times or turn it into a
// boomerang, entirely on this device via ffmpeg.wasm. Repeat uses
// -stream_loop with stream copy: instant, and the whole file (picture and
// audio) repeats untouched. Boomerang concatenates the clip with a reversed
// copy of itself, which is a full re-encode and video only — the page says
// so honestly. The engine (~32 MB) self-hosts from /ffmpeg, loads on first
// use, then the browser cache serves it. Files never leave the tab.

import { useState } from 'react'
import { CircleDot, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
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
  formatTimestamp,
  type EngineStatus,
} from '@/lib/ffmpeg-client'

type LoopMode = 'repeat' | 'boomerang'

interface LoopSettings {
  /** Repeat the whole file, or forward-then-backward boomerang. */
  mode: LoopMode
  /** How many times the whole file plays, in repeat mode. */
  times: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: LoopSettings = {
  mode: 'repeat',
  times: 3,
}

const TIMES: readonly number[] = [2, 3, 4, 5]

const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoLoopTool() {
  // mode + times, persisted in this browser (sow-videoloop-settings-v1) and
  // restored on mount. The video file itself is never persisted.
  const [settings, set] = useToolSettings('videoloop', DEFAULTS)
  const { mode, times } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [metaDuration, setMetaDuration] = useState(0)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function acceptFile(next: File | null) {
    setFile(next)
    setMetaDuration(0)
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
      const ext = input.startsWith('input.') ? input.slice(6) : 'mp4'
      const base = file.name.replace(/\.[^.]+$/, '') || 'video'
      const isRepeat = mode === 'repeat'
      const output = isRepeat ? `output.${ext}` : 'output.mp4'
      const args = isRepeat
        ? ['-stream_loop', String(times - 1), '-i', input, '-c', 'copy', output]
        : [
            '-i', input,
            '-filter_complex', '[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]',
            '-map', '[v]',
            '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
            '-an',
            '-movflags', '+faststart',
            output,
          ]
      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime: MIME_BY_EXT[ext] ?? 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: isRepeat ? `${base}-looped-${times}x.${ext}` : `${base}-boomerang.mp4`,
        note: isRepeat
          ? `The whole file repeats ${times} times end to end, stream-copied untouched — same quality as the source, ${metaDuration > 0 ? `${formatTimestamp(metaDuration * times)} total` : 'instant'}.`
          : 'Boomerang exports video only — the reversed audio sounds odd in most cases, so the track is dropped. Re-encoded (x264 CRF 20), twice the clip length.',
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

  const modeOptions: ReadonlyArray<{ id: LoopMode; label: string; hint: string }> = [
    { id: 'repeat', label: 'Repeat', hint: `The whole file plays ${times} times in a row — stream copy, instant.` },
    { id: 'boomerang', label: 'Boomerang', hint: 'Forward once, then the same clip backwards — a full re-encode, video only.' },
  ]

  return (
    <div className="flex flex-col gap-4" data-testid="video-loop-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-loop-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to loop"
          hint="MP4, WebM, MOV or MKV — repeated or boomeranged on this device"
        />

        <VideoProbe
          file={file}
          testId="video-loop-probe"
          onMeta={(m) => setMetaDuration(m.duration)}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Mode</Label>
            <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Loop mode">
              {modeOptions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => set({ mode: m.id })}
                  data-testid={`video-loop-mode-${m.id}`}
                  className={
                    mode === m.id
                      ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                      : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-loop-mode-hint">
              {modeOptions.find((m) => m.id === mode)?.hint}
            </p>
          </div>
          <div>
            <Label>How many times (repeat mode)</Label>
            <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Repeat count">
              {TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={times === t}
                  onClick={() => set({ times: t })}
                  data-testid={`video-loop-times-${t}`}
                  className={
                    times === t
                      ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                      : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {t}x
                </button>
              ))}
            </div>
            {mode === 'repeat' && metaDuration > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-loop-duration">
                A {formatTimestamp(metaDuration)} clip plays for {formatTimestamp(metaDuration * times)} at {times}x.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-loop-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" />
            {busy ? 'Looping…' : mode === 'repeat' ? `Repeat ${times} times` : 'Make a boomerang'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-loop-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && mode === 'repeat' && (
            <p className="text-xs text-muted-foreground">
              Stream copy — the file repeats untouched, no re-encode, works on any codec.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Looping" />}
      {error && <FfmpegAlert message={error} testId="video-loop-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-loop-result"
        />
      )}

      <PrivacyStrip detail="Looping runs on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the mode and repeat count are stored (sow-videoloop-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoLoopTool
