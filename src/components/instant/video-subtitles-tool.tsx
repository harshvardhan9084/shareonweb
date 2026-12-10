'use client'

// Video Subtitles — attach an .srt to a video as a soft selectable track, or
// burn the text into the picture, entirely on this device via ffmpeg.wasm.
// Attach stream-copies the streams and packs the subtitles as mov_text into
// an MP4 (works only with MP4-compatible sources — the page gates that
// honestly). Burn re-encodes with the `subtitles` filter; if this engine
// cannot render the text (its build lacks the filter's font handling), the
// failure message points at Attach instead. The .srt is parsed client-side
// so the first cues are visible before anything runs. The engine (~32 MB)
// self-hosts from /ffmpeg. Files never leave the tab.

import { useState } from 'react'
import { Captions, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

type SubtitleMode = 'attach' | 'burn'

interface SubtitlesSettings {
  /** Soft selectable track, or text burned into the picture. */
  mode: SubtitleMode
  /** 3-letter ISO 639-2 language tag for the soft track. */
  lang: string
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: SubtitlesSettings = {
  mode: 'attach',
  lang: 'eng',
}

/** The exact honest failure line when the engine cannot render burned text. */
const BURN_FALLBACK =
  'This engine could not render the burned text — use Attach instead; the subtitles ride along as a selectable track.'

/** Parse an .srt into plain cue lines: split on blank lines, drop the
 *  numbering and the --> timestamp lines, strip inline markup tags. */
function parseSrtCues(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/\n\n+/)
    .map((block) =>
      block
        .split('\n')
        .filter((line) => {
          const t = line.trim()
          return t.length > 0 && !/^\d+$/.test(t) && !t.includes('-->')
        })
        .join(' ')
        .replace(/<[^>]*>/g, '')
        .trim(),
    )
    .filter(Boolean)
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoSubtitlesTool() {
  // mode + language tag, persisted in this browser
  // (sow-videosubtitles-settings-v1) and restored on mount. The video and the
  // .srt themselves are never persisted.
  const [settings, set] = useToolSettings('videosubtitles', DEFAULTS)
  const { mode, lang } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [srt, setSrt] = useState<File | null>(null)
  const [cues, setCues] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function acceptFile(next: File | null) {
    setFile(next)
    setResult(null)
    setError('')
  }

  function acceptSrt(next: File | null) {
    setSrt(next)
    setCues([])
    setResult(null)
    setError('')
    if (!next) return
    if (!next.name.toLowerCase().endsWith('.srt')) {
      setError(`That file is ${next.name} — subtitles must be a plain-text .srt file.`)
      return
    }
    void next
      .text()
      .then((text) => {
        const parsed = parseSrtCues(text)
        if (parsed.length === 0) {
          setError('That .srt has no readable cue text — check the file for content.')
          return
        }
        setError('')
        setCues(parsed.slice(0, 3))
      })
      .catch(() => {
        setError('Could not read that .srt file in this tab — try a plain-text copy.')
      })
  }

  async function run() {
    if (!file || !srt || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That video is ${formatBytes(file.size)} — ${MAX_INPUT_LINE}`)
      return
    }
    const ext = inputName(file).startsWith('input.') ? inputName(file).slice(6) : 'mp4'
    if (mode === 'attach' && ext !== 'mp4') {
      setError(`Attach needs an MP4 source — this file is .${ext}. Use Burn in for other containers.`)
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
      const safeLang = /^[a-z]{3}$/i.test(lang.trim()) ? lang.trim().toLowerCase() : 'eng'
      const output = 'output.mp4'
      const args =
        mode === 'attach'
          ? [
              '-i', input,
              '-i', 'sub.srt',
              '-map', '0',
              '-map', '1',
              '-c', 'copy',
              '-c:s', 'mov_text',
              '-metadata:s:s:0', `language=${safeLang}`,
              '-movflags', '+faststart',
              output,
            ]
          : [
              '-i', input,
              '-vf', 'subtitles=sub.srt',
              '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
              '-c:a', 'copy',
              output,
            ]
      const res = await runFfmpeg({
        files: [
          { name: input, bytes: new Uint8Array(await file.arrayBuffer()) },
          { name: 'sub.srt', bytes: new TextEncoder().encode(await srt.text()) },
        ],
        args,
        outputName: output,
        mime: 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${file.name.replace(/\.[^.]+$/, '') || 'video'}-${mode === 'attach' ? 'subtitled' : 'subtitled-burned'}.mp4`,
        note:
          mode === 'attach'
            ? `Soft track attached as mov_text (${safeLang}), video and audio stream-copied untouched — the track stays selectable in players that support soft subs.`
            : `Text rendered into every frame, re-encoded (x264 CRF 20); audio copied untouched. The subtitles are part of the picture now — no track to toggle.`,
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setError('Canceled — the engine reloads on the next run.')
      } else {
        const ext2 = inputName(file).startsWith('input.') ? inputName(file).slice(6) : 'mp4'
        if (mode === 'burn' && ext2 === 'mp4') {
          setError(BURN_FALLBACK)
        } else {
          setError(e instanceof Error ? e.message : 'processing failed')
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const ext = file ? (inputName(file).startsWith('input.') ? inputName(file).slice(6) : 'mp4') : null
  const attachBlocked = mode === 'attach' && ext !== null && ext !== 'mp4'

  const modeOptions: ReadonlyArray<{ id: SubtitleMode; label: string }> = [
    { id: 'attach', label: 'Attach (soft track)' },
    { id: 'burn', label: 'Burn in (re-encode)' },
  ]

  return (
    <div className="flex flex-col gap-4" data-testid="video-subtitles-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-subtitles-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to subtitle"
          hint="Attach works on MP4 sources; burn-in re-encodes any container"
        />

        <VideoProbe file={file} testId="video-subtitles-probe" />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="video-subtitles-srt">Subtitle file (.srt)</Label>
            <Input
              id="video-subtitles-srt"
              type="file"
              accept=".srt"
              onChange={(e) => acceptSrt(e.target.files?.[0] ?? null)}
              className="mt-2 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:text-sm"
              aria-label="Pick an .srt subtitle file"
              data-testid="video-subtitles-srt"
            />
            {srt && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                {srt.name} — {formatBytes(srt.size)}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="video-subtitles-lang">Track language (attach mode)</Label>
            <Input
              id="video-subtitles-lang"
              type="text"
              inputMode="text"
              maxLength={3}
              value={lang}
              onChange={(e) => set({ lang: e.target.value })}
              placeholder="eng"
              className="mt-2 w-24 font-mono"
              aria-label="3-letter language tag for the soft subtitle track"
              data-testid="video-subtitles-lang"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              3-letter ISO 639-2 code — eng, spa, deu… falls back to eng if invalid.
            </p>
          </div>
        </div>

        {cues.length > 0 && (
          <div role="status" className="rounded-lg border bg-muted/30 px-3 py-2" data-testid="video-subtitles-cues">
            <p className="text-xs font-medium text-muted-foreground">
              First {cues.length} cue{cues.length === 1 ? '' : 's'} — what will ride along or burn in:
            </p>
            <ul className="mt-1 list-inside list-disc text-sm">
              {cues.map((cue, i) => (
                <li key={i} className="truncate">{cue}</li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <Label>Mode</Label>
          <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Subtitle mode">
            {modeOptions.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => set({ mode: m.id })}
                data-testid={`video-subtitles-mode-${m.id}`}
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
          <p className="mt-1.5 text-xs text-muted-foreground">
            {mode === 'attach'
              ? 'The subtitles become a selectable track inside the MP4 — video and audio are stream-copied untouched. Players that support soft subs let viewers toggle the track on or off.'
              : 'The text is rendered into every frame and the video is re-encoded (x264 CRF 20) — visible everywhere, no player support needed, and not removable.'}
          </p>
          {attachBlocked && (
            <p role="status" data-testid="video-subtitles-attach-block" className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              Attach writes an MP4 with the streams copied — a .{ext} source is not MP4-compatible. Use Burn in for this file.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={!file || !srt || busy || attachBlocked}
            data-testid="video-subtitles-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" />
            {busy ? 'Working…' : mode === 'attach' ? 'Attach the subtitles' : 'Burn in the subtitles'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-subtitles-cancel">
              Cancel
            </Button>
          )}
          {file && srt && !busy && !attachBlocked && (
            <p className="text-xs text-muted-foreground">
              {mode === 'attach' ? 'Stream copy — seconds, quality unchanged.' : 'Full re-encode — every frame is redrawn with the text.'}
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Subtitling" />}
      {error && <FfmpegAlert message={error} testId="video-subtitles-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-subtitles-result"
        />
      )}

      <PrivacyStrip detail="Attaching and burning run on your CPU in this tab via ffmpeg.wasm — the video and the .srt never upload, only the mode and language tag are stored (sow-videosubtitles-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoSubtitlesTool
