'use client'

// Video to Audio — extract the audio track from a video as MP3, M4A (AAC) or
// WAV PCM 16-bit, entirely on this device via ffmpeg.wasm. The audio is the
// video's own track: it is demuxed and re-encoded to audio only, so the
// duration is unchanged and no source-video quality is involved (the picture
// is discarded, not converted). The engine (~32 MB) self-hosts from /ffmpeg
// and loads on first use, then the browser cache serves it. Files never leave
// the tab.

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

type AudioFormat = 'mp3' | 'm4a' | 'wav'
type Mp3Bitrate = 320 | 192 | 128
type M4aBitrate = 192 | 128

interface ToAudioSettings {
  format: AudioFormat
  mp3Bitrate: Mp3Bitrate
  m4aBitrate: M4aBitrate
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: ToAudioSettings = {
  format: 'mp3',
  mp3Bitrate: 192,
  m4aBitrate: 192,
}

const MP3_BITRATES: readonly Mp3Bitrate[] = [320, 192, 128]
const M4A_BITRATES: readonly M4aBitrate[] = [192, 128]

const FORMAT_LABEL: Record<AudioFormat, string> = {
  mp3: 'MP3',
  m4a: 'M4A (AAC)',
  wav: 'WAV',
}

function baseName(file: File): string {
  const stem = file.name.replace(/\.[^.]+$/, '')
  return stem || 'audio'
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoToAudioTool() {
  // format + bitrate, persisted in this browser (sow-videotoaudio-settings-v1)
  // and restored on mount. The video file itself is never persisted.
  const [settings, set] = useToolSettings('videotoaudio', DEFAULTS)
  const { format, mp3Bitrate, m4aBitrate } = settings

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
      const output = `output.${format}`
      const mime = format === 'mp3' ? 'audio/mpeg' : format === 'm4a' ? 'audio/mp4' : 'audio/wav'
      const args =
        format === 'mp3'
          ? ['-i', input, '-vn', '-c:a', 'libmp3lame', '-b:a', `${mp3Bitrate}k`, output]
          : format === 'm4a'
            ? ['-i', input, '-vn', '-c:a', 'aac', '-b:a', `${m4aBitrate}k`, output]
            : ['-i', input, '-vn', '-c:a', 'pcm_s16le', output]
      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime,
        onProgress: (p) => setProgress(p),
      })
      const bitrateNote =
        format === 'mp3'
          ? `MP3 ${mp3Bitrate} kbps`
          : format === 'm4a'
            ? `M4A AAC ${m4aBitrate} kbps`
            : 'WAV PCM 16-bit (uncompressed — expect a large file)'
      setResult({
        blob: res.blob,
        filename: `${baseName(file)}.${format}`,
        note: `${bitrateNote}. The audio is the video's own track — no source-video quality is involved; duration unchanged.`,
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
    <div className="flex flex-col gap-4" data-testid="video-to-audio-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-to-audio-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to pull its audio"
          hint="MP4, WebM, MOV or MKV — the sound track stays on this device"
        />

        <VideoProbe file={file} testId="video-to-audio-probe" />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Audio format</Label>
            <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Audio format">
              {(['mp3', 'm4a', 'wav'] as AudioFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={format === f}
                  onClick={() => set({ format: f })}
                  data-testid={`video-to-audio-format-${f}`}
                  className={
                    format === f
                      ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                      : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {FORMAT_LABEL[f]}
                </button>
              ))}
            </div>
          </div>
          {format !== 'wav' && (
            <div>
              <Label>Bitrate</Label>
              <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Audio bitrate">
                {format === 'mp3' &&
                  MP3_BITRATES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={mp3Bitrate === b}
                      onClick={() => set({ mp3Bitrate: b })}
                      data-testid={`video-to-audio-bitrate-${b}`}
                      className={
                        mp3Bitrate === b
                          ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                          : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {b} kbps
                    </button>
                  ))}
                {format === 'm4a' &&
                  M4A_BITRATES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={m4aBitrate === b}
                      onClick={() => set({ m4aBitrate: b })}
                      data-testid={`video-to-audio-bitrate-${b}`}
                      className={
                        m4aBitrate === b
                          ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                          : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {b} kbps
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-to-audio-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Extracting…' : 'Extract audio'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-to-audio-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              {FORMAT_LABEL[format]} {format === 'wav' ? 'keeps every sample uncompressed' : `re-encodes the track at ${format === 'mp3' ? mp3Bitrate : m4aBitrate} kbps`} — the picture is discarded, not converted.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Extracting audio" />}
      {error && <FfmpegAlert message={error} testId="video-to-audio-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="audio"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-to-audio-result"
        />
      )}

      <PrivacyStrip detail="Extracting runs on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the format and bitrate choices are stored (sow-videotoaudio-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoToAudioTool
