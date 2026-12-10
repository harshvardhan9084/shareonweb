'use client'

// Video FPS — convert a clip to 60, 30, 24 or 15 frames per second on this
// device via ffmpeg.wasm (-r retiming + x264 CRF 20 veryfast, audio
// stream-copied). The honest line is printed on the page: lowering the rate
// genuinely shrinks the file; raising it duplicates frames — it cannot add
// detail that was never captured. The engine (~32 MB) self-hosts from /ffmpeg
// and the browser cache serves it after the first load. Files never leave the
// tab.

import { useState } from 'react'
import { Zap } from 'lucide-react'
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
  type EngineStatus,
} from '@/lib/ffmpeg-client'

type FpsChoice = 'keep' | '60' | '30' | '24' | '15'

interface FpsSettings {
  fps: FpsChoice
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: FpsSettings = {
  fps: 'keep',
}

const FPS_CHOICES: readonly FpsChoice[] = ['keep', '60', '30', '24', '15']

function fpsLabel(f: FpsChoice): string {
  return f === 'keep' ? 'Keep' : `${f} fps`
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoFpsTool() {
  // the target frame rate, persisted in this browser
  // (sow-videofps-settings-v1) and restored on mount. The video file itself
  // is never persisted.
  const [settings, set] = useToolSettings('videofps', DEFAULTS)
  const { fps } = settings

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
    if (!file || busy || fps === 'keep') return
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
        '-r', fps,
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        '-c:a', 'copy',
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
        filename: `${fps}fps-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: `Retimed to ${fps} fps — re-encoded (x264 CRF 20), audio stream-copied. ${Number(fps) < 30 ? 'Lowering the rate shrinks the file; motion loses smoothness.' : 'Raising the rate duplicates frames — it cannot add detail that was never captured.'}`,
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

  const raising = fps === '60'

  return (
    <div className="flex flex-col gap-4" data-testid="video-fps-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-fps-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to change its frame rate"
          hint="60, 30, 24 or 15 fps — retimed on this device"
        />

        <VideoProbe file={file} testId="video-fps-probe" />

        <div>
          <Label>Target frame rate</Label>
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Target frame rate">
            {FPS_CHOICES.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={fps === f}
                onClick={() => set({ fps: f })}
                data-testid={`video-fps-choice-${f}`}
                className={
                  fps === f
                    ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                    : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {fpsLabel(f)}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Lowering the rate shrinks the file; raising it duplicates frames — it cannot add detail that was never captured.
          {raising && ' 60 fps from a lower-rate source is duplication only.'}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy || fps === 'keep'} data-testid="video-fps-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Retiming…' : `Convert to ${fps} fps`}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-fps-cancel">
              Cancel
            </Button>
          )}
          {fps === 'keep' && file && !busy && (
            <p className="text-xs text-muted-foreground" role="status">
              Pick a target frame rate — Keep has nothing to change.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Retiming" />}
      {error && <FfmpegAlert message={error} testId="video-fps-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-fps-result"
        />
      )}

      <PrivacyStrip detail="Retime and re-encode run on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the frame-rate choice is stored (sow-videofps-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoFpsTool
