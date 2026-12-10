'use client'

// Video Speed — re-time a clip from 0.25x to 4x on this device via
// ffmpeg.wasm. The picture uses setpts=(1/speed)*PTS; the audio uses an atempo
// chain split into <=2.0 steps (atempo cannot exceed 2.0 per stage), or one
// toggle mutes it instead. Honest caveat baked into the page: this is a plain
// resample, so audio pitch rises when the clip speeds up and falls when it
// slows down — no pitch preservation. The engine (~32 MB) self-hosts from
// /ffmpeg, loads on first use, then the browser cache serves it. Files never
// leave the tab.

import { useState } from 'react'
import { Gauge, Zap } from 'lucide-react'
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

interface SpeedSettings {
  /** The factor itself — presets and the custom slider both write here. */
  speed: number
  /** Mute the audio instead of resampling it. */
  muteAudio: boolean
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: SpeedSettings = {
  speed: 1,
  muteAudio: false,
}

const PRESETS: readonly number[] = [0.5, 1, 1.5, 2, 4]

/** Split any factor into atempo stages of at most 2.0 (atempo's own ceiling):
 *  4 -> 2.0, 2.0; 0.25 -> 0.5, 0.5; 1.5 -> 1.5. */
function atempoChain(speed: number): string[] {
  const steps: string[] = []
  let remaining = speed
  while (remaining > 2.0 + 1e-9) {
    steps.push('2.0')
    remaining /= 2.0
  }
  while (remaining < 0.5 - 1e-9) {
    steps.push('0.5')
    remaining /= 0.5
  }
  steps.push(remaining.toFixed(6))
  return steps.map((s) => `atempo=${s}`)
}

function presetTestId(p: number): string {
  return `video-speed-preset-${String(p).replace('.', '-')}`
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoSpeedTool() {
  // speed + mute toggle, persisted in this browser (sow-videospeed-settings-v1)
  // and restored on mount. The video file itself is never persisted.
  const [settings, set] = useToolSettings('videospeed', DEFAULTS)
  const { speed, muteAudio } = settings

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
      const setpts = `setpts=${(1 / speed).toFixed(6)}*PTS`
      const chain = atempoChain(speed)
      const audioArgs = muteAudio
        ? ['-an']
        : [...(speed === 1 ? [] : ['-af', chain.join(',')]), '-c:a', 'aac', '-b:a', '128k']
      const args = [
        '-i', input,
        '-vf', setpts,
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        ...audioArgs,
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
        filename: `${speed}x-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: `${speed.toFixed(2)}x — re-encoded (x264 CRF 20). ${muteAudio ? 'Audio removed.' : 'Audio pitch rises or falls with the speed — a plain resample, no pitch preservation.'}`,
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

  const activePreset = PRESETS.find((p) => Math.abs(p - speed) < 0.001)

  return (
    <div className="flex flex-col gap-4" data-testid="video-speed-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-speed-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to speed up or slow down"
          hint="MP4, WebM, MOV or MKV — 0.25x to 4x, processed on this device"
        />

        <VideoProbe
          file={file}
          testId="video-speed-probe"
          onMeta={(m) => setMetaDuration(m.duration)}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Speed presets</Label>
            <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Speed presets">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={activePreset === p}
                  onClick={() => set({ speed: p })}
                  data-testid={presetTestId(p)}
                  className={
                    activePreset === p
                      ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                      : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {p}x
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="video-speed-slider">Custom speed — {speed.toFixed(2)}x (0.25–4, step 0.05)</Label>
            <input
              id="video-speed-slider"
              type="range"
              min={0.25}
              max={4}
              step={0.05}
              value={speed}
              onChange={(e) => set({ speed: Number(e.target.value) })}
              data-testid="video-speed-slider"
              className="mt-3 w-full accent-primary"
              aria-label="Custom speed slider, 0.25 to 4 times"
            />
            {metaDuration > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-speed-duration">
                A {metaDuration.toFixed(1)}s clip plays for {(metaDuration / speed).toFixed(1)}s at {speed.toFixed(2)}x.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={muteAudio}
              onCheckedChange={(v) => set({ muteAudio: v })}
              aria-label="Mute the audio instead of resampling it"
              data-testid="video-speed-mute"
            />
            Mute the audio instead of resampling it
          </label>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Audio pitch rises or falls with the speed — this is a plain resample, no pitch preservation. Muting sidesteps that entirely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-speed-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Retiming…' : `Run at ${speed.toFixed(2)}x`}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-speed-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" /> Full re-encode at CRF 20 — the clip is rebuilt frame by frame.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Retiming" />}
      {error && <FfmpegAlert message={error} testId="video-speed-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-speed-result"
        />
      )}

      <PrivacyStrip detail="Retime and re-encode run on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the speed and mute choices are stored (sow-videospeed-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoSpeedTool
