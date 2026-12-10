'use client'

// Video Reverse — play a clip backwards, entirely on this device via
// ffmpeg.wasm. The picture runs through the `reverse` filter (it buffers
// every frame in memory, so long clips are slow — the page says so honestly
// when the probe reports more than 60 s) and the audio either runs backwards
// through `areverse` or is dropped. Re-encoded x264 CRF 20 veryfast. The
// engine (~32 MB) self-hosts from /ffmpeg, loads on first use, then the
// browser cache serves it. Files never leave the tab.

import { useState } from 'react'
import { Shuffle, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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

interface ReverseSettings {
  /** Reverse the audio track too, instead of dropping it. */
  keepAudio: boolean
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: ReverseSettings = {
  keepAudio: false,
}

/** Past this the reverse filter's full-frame buffer gets genuinely risky. */
const REVERSE_WARNING_SECONDS = 60

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoReverseTool() {
  // keepAudio toggle, persisted in this browser (sow-videoreverse-settings-v1)
  // and restored on mount. The video file itself is never persisted.
  const [settings, set] = useToolSettings('videoreverse', DEFAULTS)
  const { keepAudio } = settings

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
      const output = 'output.mp4'
      const args = [
        '-i', input,
        '-vf', 'reverse',
        ...(keepAudio ? ['-af', 'areverse', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        '-movflags', '+faststart',
        output,
      ]
      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime: 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `reversed-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: keepAudio
          ? 'Picture and audio both play backwards, re-encoded (x264 CRF 20). The reversed speech or music will sound exactly as strange as it is.'
          : 'Video only — the audio track was dropped, because backwards speech is rarely wanted.',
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
    <div className="flex flex-col gap-4" data-testid="video-reverse-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-reverse-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to play backwards"
          hint="MP4, WebM, MOV or MKV — reversed on this device"
        />

        <VideoProbe
          file={file}
          testId="video-reverse-probe"
          onMeta={(m) => setMetaDuration(m.duration)}
        />

        {file && metaDuration > REVERSE_WARNING_SECONDS && (
          <p
            role="status"
            data-testid="video-reverse-duration-warning"
            className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400"
          >
            Reversing buffers every frame in memory — a {formatTimestamp(metaDuration)} clip is slow
            and can exhaust this tab. Short clips are safer; longer ones are still allowed.
          </p>
        )}

        <div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={keepAudio}
              onCheckedChange={(v) => set({ keepAudio: v === true })}
              aria-label="Keep the audio track, reversed"
              data-testid="video-reverse-keep-audio"
            />
            Keep audio (reversed)
          </label>
          <p className="mt-1.5 text-xs text-muted-foreground">
            With the box off the export is video only. With it on, the audio runs backwards too as AAC 128 kbps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-reverse-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Reversing…' : 'Reverse the clip'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-reverse-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              Full re-encode at CRF 20 — every frame is decoded, buffered and written back in reverse.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Reversing" />}
      {error && <FfmpegAlert message={error} testId="video-reverse-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-reverse-result"
        />
      )}

      <PrivacyStrip detail="Reversing runs on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the keep-audio choice is stored (sow-videoreverse-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoReverseTool
