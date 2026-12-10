'use client'

// Video Metadata Scrubber — strip the personal tags a camera or editor
// baked into a file, entirely on this device via ffmpeg.wasm. One remux
// pass: -map_metadata -1 drops the global tags (title, author, creation
// date, comments) and -map_chapters -1 drops chapter lists, while every
// video/audio stream is stream-COPIED untouched — a remux, not a re-encode,
// so playback is identical and the size is near-identical. The before/after
// byte sizes are printed on the result card. The engine (~32 MB) self-hosts
// from /ffmpeg, loads on first use, then the browser cache serves it. Files
// never leave the tab.

import { useState } from 'react'
import { FileSearch, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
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

/**
 * This scrubber has no choices to remember — the strip is unconditional, so
 * there are no controls to persist. The settings hook is still wired to its
 * key (sow-videometadata-settings-v1) to keep the family contract: today it
 * holds an empty object.
 */
type MetadataSettings = Record<string, never>

const DEFAULTS: MetadataSettings = {}

const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  mov: 'video/quicktime',
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoMetadataTool() {
  // The settings hook is wired to its key (sow-videometadata-settings-v1) to
  // keep the family contract; this scrubber has no controls, so nothing is
  // read back from it.
  useToolSettings('videometadata', DEFAULTS)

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
      const ext = input.startsWith('input.') ? input.slice(6) : 'mp4'
      const output = `output.${ext}`
      const args = [
        '-i', input,
        '-map', '0',
        '-map_metadata', '-1',
        '-map_chapters', '-1',
        '-c', 'copy',
        ...(ext === 'mp4' || ext === 'mov' ? ['-movflags', '+faststart'] : []),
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
        filename: `${file.name.replace(/\.[^.]+$/, '') || 'video'}-scrubbed.${ext}`,
        note: 'Global tags (title, author, creation date, comments) and chapter lists are gone. The video and audio streams were copied untouched — a remux, not a re-encode — so playback is identical and the size near-identical.',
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
    <div className="flex flex-col gap-4" data-testid="video-metadata-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-metadata-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to scrub its metadata"
          hint="MP4, WebM, MOV or MKV — remuxed on this device, nothing uploads"
        />

        <VideoProbe file={file} testId="video-metadata-probe" />

        <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm">
          <p className="font-medium">What gets removed — and what does not</p>
          <ul className="mt-1 list-inside list-disc text-xs text-muted-foreground">
            <li>Global tags: title, author, creation date, comments, encoder lines</li>
            <li>Chapter lists and embedded metadata menus</li>
            <li>Not touched: the video, audio and subtitle streams themselves — they are copied bit-for-bit</li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-metadata-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Scrubbing…' : 'Scrub the metadata'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-metadata-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              Stream copy — seconds not minutes, quality unchanged, size near-identical.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Scrubbing" />}
      {error && <FfmpegAlert message={error} testId="video-metadata-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-metadata-result"
        />
      )}

      <PrivacyStrip detail="Scrubbing runs on your CPU in this tab via ffmpeg.wasm — the video never uploads, this tool has no settings to store (sow-videometadata-settings-v1 stays empty, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoMetadataTool
