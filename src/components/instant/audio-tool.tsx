'use client'

// Audio Toolkit — trim / merge / speed / normalize / fades, plus pitch & key
// and karaoke (center-cancellation) modes, exported as WAV or MP3, entirely
// on-device. Trim/speed/normalize run on decoded samples with the Web Audio
// engine; pitch & key and karaoke run the selection through the self-hosted
// ffmpeg.wasm engine (the same engine the Video Studio uses — ~32 MB, fetched
// once, then cached). The waveform is drawn from the decoded samples, so the
// selection is real, not a stylized proxy. Doctrine: DESIGN.md at the repo root.

import { useCallback, useEffect, useRef, useState } from 'react'
import { AudioLines, Download, KeyRound, Loader2, Mic, Pause, Play, Scissors, Waves } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import {
  applyFades,
  concatBuffers,
  encodeWav16,
  normalizeGain,
  renderClip,
} from '@/lib/wav'

interface Clip {
  name: string
  buffer: AudioBuffer
  sizeBytes: number
}

interface RenderResult {
  name: string
  blob: Blob
  seconds: number
  sampleRate: number
  channels: number
  /** mode-specific honest note surfaced with the result (undefined for trim) */
  note?: string
}

type ToolMode = 'trim' | 'pitch' | 'karaoke'

function fmtTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = (s - m * 60).toFixed(1)
  return `${m}:${sec.padStart(4, '0')}`
}

/* ------------------ ffmpeg engine (pitch & key, karaoke) ------------------- */
// Same self-hosted engine as the Video Studio: /ffmpeg serves the
// single-thread ffmpeg.wasm build, so there is no SharedArrayBuffer
// requirement. It loads once per page and stays alive across renders —
// per-job cleanup deletes the MEMFS in/out files and the progress sink is
// dropped on unmount. terminate() is deliberately never called: the cached
// engine is the point of the singleton.

interface FFmpegProgressEvent {
  progress: number
  time: number
}

interface FFmpegLogEvent {
  type: string
  message: string
}

interface FFmpegInstance {
  load(opts: { coreURL: string; wasmURL: string }): Promise<boolean>
  writeFile(path: string, data: Uint8Array): Promise<boolean>
  readFile(path: string): Promise<Uint8Array | string>
  deleteFile(path: string): Promise<boolean>
  exec(args: string[]): Promise<number>
  terminate(): void
  on(event: 'progress', cb: (e: FFmpegProgressEvent) => void): void
  on(event: 'log', cb: (e: FFmpegLogEvent) => void): void
}

interface FFmpegWASMGlobal {
  FFmpeg: new () => FFmpegInstance
}

declare global {
  interface Window {
    FFmpegWASM?: FFmpegWASMGlobal
  }
}

let enginePromise: Promise<FFmpegInstance> | null = null
let progressSink: ((p: number) => void) | null = null
let jobActive = false
const logTail: string[] = []

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('engine script failed to load')), { once: true })
      if (window.FFmpegWASM) resolve()
      return
    }
    const s = document.createElement('script')
    s.src = src
    s.async = true
    s.addEventListener('load', () => resolve(), { once: true })
    s.addEventListener('error', () => reject(new Error('engine script failed to load')), { once: true })
    document.head.appendChild(s)
  })
}

function loadEngine(): Promise<FFmpegInstance> {
  if (enginePromise) return enginePromise
  enginePromise = (async () => {
    if (!window.FFmpegWASM) {
      await injectScript('/ffmpeg/ffmpeg.js')
    }
    const FF = window.FFmpegWASM
    if (!FF) throw new Error('ffmpeg engine did not initialise')
    const ff = new FF.FFmpeg()
    ff.on('progress', (e) => {
      if (progressSink && Number.isFinite(e.progress)) {
        progressSink(Math.max(0, Math.min(1, e.progress)))
      }
    })
    ff.on('log', (e) => {
      logTail.push(e.message)
      if (logTail.length > 30) logTail.shift()
    })
    await ff.load({ coreURL: '/ffmpeg/ffmpeg-core.js', wasmURL: '/ffmpeg/ffmpeg-core.wasm' })
    return ff
  })()
  // a failed load must not poison the singleton — clear it so the next run
  // retries instead of failing forever
  void enginePromise.catch(() => {
    enginePromise = null
  })
  return enginePromise
}

/**
 * Run one ffmpeg pass over an AudioBuffer: encode it as a 16-bit WAV, feed the
 * given args, decode the WAV that comes back. MEMFS files are deleted after
 * every run (best-effort); a failed exec surfaces the ffmpeg log tail.
 */
async function runFfmpegToBuffer(
  input: AudioBuffer,
  buildArgs: () => string[],
  onProgress?: (p: number) => void,
): Promise<AudioBuffer> {
  if (jobActive) {
    throw new Error('The ffmpeg engine is already running a job in this tab — wait for it to finish.')
  }
  jobActive = true
  try {
    const ff = await loadEngine()
    const bytes = new Uint8Array(await encodeWav16(input).arrayBuffer())
    await ff.writeFile('audio-in.wav', bytes)
    try {
      progressSink = onProgress ?? null
      const code = await ff.exec(buildArgs())
      if (code !== 0) {
        throw new Error(logTail.slice(-3).join(' · ') || `ffmpeg exited with code ${code}`)
      }
      const out = await ff.readFile('audio-out.wav')
      const wav = typeof out === 'string' ? new TextEncoder().encode(out) : out
      // copy into a standalone ArrayBuffer — decodeAudioData detaches its input
      const ab = wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength) as ArrayBuffer
      const actx = new AudioContext({ sampleRate: input.sampleRate })
      try {
        return await actx.decodeAudioData(ab)
      } finally {
        try {
          await actx.close()
        } catch {
          // already closed — nothing to release
        }
      }
    } finally {
      progressSink = null
      try {
        await ff.deleteFile('audio-in.wav')
      } catch {
        // best-effort cleanup
      }
      try {
        await ff.deleteFile('audio-out.wav')
      } catch {
        // best-effort cleanup
      }
    }
  } finally {
    jobActive = false
  }
}

/**
 * Pitch shift that preserves tempo, as the exact ffmpeg chain:
 *   asetrate=<sr·2^(n/12)>  — re-declares the sample rate: pitch AND speed up
 *   aresample=<sr>          — back to the file's real rate
 *   atempo=<2^(-n/12)>      — time-stretch back: tempo restored, pitch kept
 * The factors are computed here in TS and injected into the string: asetrate
 * takes an integer rate, so that product is rounded (sub-Hz error); atempo is
 * injected at 6-decimal precision. At n=0 every factor is the identity, and
 * the caller skips ffmpeg entirely (pass-through).
 */
function pitchFilterString(semitones: number, sampleRate: number): string {
  const pitchFactor = Math.pow(2, semitones / 12)
  const tempoFactor = Math.pow(2, -semitones / 12)
  const shiftedRate = Math.round(sampleRate * pitchFactor)
  return `asetrate=${shiftedRate},aresample=${sampleRate},atempo=${tempoFactor.toFixed(6)}`
}

function pitchArgs(semitones: number, sampleRate: number): string[] {
  return ['-i', 'audio-in.wav', '-af', pitchFilterString(semitones, sampleRate), '-c:a', 'pcm_s16le', '-y', 'audio-out.wav']
}

/**
 * Center-channel cancellation mixed back against the original: the input is
 * split, one branch carries the fully cancelled signal
 * (pan=stereo|c0=c0-c1|c1=c1-c0 — each output channel is L−R / R−L, which
 * kills center-panned content), the weights balance the two branches, and
 * amix without normalization sums them: out = (1−k)·orig + k·cancelled per
 * channel, k = the vocal-reduction slider mapped to 0…1.
 */
function karaokeFilterComplex(k: number): string {
  const keep = (1 - k).toFixed(6)
  const cut = k.toFixed(6)
  return (
    '[0:a]asplit=2[orig][cancel];' +
    `[orig]volume=${keep}[origw];` +
    `[cancel]pan=stereo|c0=c0-c1|c1=c1-c0,volume=${cut}[cancelw];` +
    '[origw][cancelw]amix=inputs=2:normalize=0[aout]'
  )
}

function karaokeArgs(k: number): string[] {
  return ['-i', 'audio-in.wav', '-filter_complex', karaokeFilterComplex(k), '-map', '[aout]', '-c:a', 'pcm_s16le', '-y', 'audio-out.wav']
}

const INTERVAL_NAMES: { [n: number]: string } = {
  1: 'minor second',
  2: 'major second',
  3: 'minor third',
  4: 'major third',
  5: 'perfect fourth',
  6: 'tritone',
  7: 'perfect fifth',
  8: 'minor sixth',
  9: 'major sixth',
  10: 'minor seventh',
  11: 'major seventh',
  12: 'octave',
}

/** "Up 2 semitones — major second" / "Down 3 semitones" / "No shift". */
function pitchLabel(n: number): string {
  if (n === 0) return 'No shift'
  const a = Math.abs(n)
  const name = INTERVAL_NAMES[a]
  return `${n > 0 ? 'Up' : 'Down'} ${a} semitone${a === 1 ? '' : 's'}${name ? ` — ${name}` : ''}`
}

export function AudioTool() {
  const [clips, setClips] = useState<Clip[]>([])
  const [decoding, setDecoding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selStart, setSelStart] = useState(0)
  const [selEnd, setSelEnd] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [normMode, setNormMode] = useState<'off' | 'peak' | 'rms'>('off')
  const [targetDb, setTargetDb] = useState(-1)
  const [fadeIn, setFadeIn] = useState(0)
  const [fadeOut, setFadeOut] = useState(0)
  const [format, setFormat] = useState<'wav' | 'mp3'>('wav')
  const [mp3Kbps, setMp3Kbps] = useState(192)
  const [rendering, setRendering] = useState(false)
  const [result, setResult] = useState<RenderResult | null>(null)

  // mode system — 'trim' is the classic toolkit exactly as it was; 'pitch' and
  // 'karaoke' route the selection through the self-hosted ffmpeg engine
  const [toolMode, setToolMode] = useState<ToolMode>('trim')
  const [semitones, setSemitones] = useState(0)
  const [vocalReduce, setVocalReduce] = useState(100)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [renderPct, setRenderPct] = useState(0)

  // audition state — a preview <audio> plays the selection so any mode can be
  // looped and speed-tested before committing to a render. Trim mode plays the
  // raw selection; pitch & key and karaoke bake their ffmpeg transform into the
  // preview (the identical chain the export runs). The export itself still
  // bakes speed/normalize/fades into a fresh file.
  const [playing, setPlaying] = useState(false)
  const [previewRate, setPreviewRate] = useState(1)
  const [keepPitch, setKeepPitch] = useState(true)
  const [loopSel, setLoopSel] = useState(false)
  const [previewNote, setPreviewNote] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mergeRef = useRef(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const builtKeyRef = useRef('')
  const playingRef = useRef(false)
  const previewBusyRef = useRef(false)

  const total = clips.length ? clips.reduce((a, c) => a + c.buffer.duration, 0) : 0
  const hasSelection = selEnd - selStart > 0.05
  // the speed actually applied to the export — pitch & key and karaoke render
  // at 1× (pitch mode exists precisely to keep the tempo)
  const effSpeed = toolMode === 'trim' ? speed : 1
  const monoSource = clips.length > 0 && Math.max(...clips.map((c) => c.buffer.numberOfChannels)) === 1

  // -------------------------------------------------------------- audition
  // Encode the current selection span (unprocessed) as a WAV and hand it to
  // the preview <audio>. Rebuilt whenever the selection or clip set changes.
  const buildPreview = useCallback(() => {
    if (!clips.length) return
    const source =
      mergeRef.current && clips.length > 1
        ? concatBuffers(clips.map((c) => c.buffer))
        : clips[0].buffer
    const start = Math.max(0, Math.min(selStart, source.duration - 0.05))
    const end = Math.max(start + 0.05, Math.min(selEnd, source.duration))
    const span = renderClip(source, start, end, 1, 1)
    const blob = encodeWav16(span)
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const url = URL.createObjectURL(blob)
    previewUrlRef.current = url
    builtKeyRef.current = `${selStart.toFixed(2)}|${selEnd.toFixed(2)}|${clips.length}`
    if (audioRef.current) audioRef.current.src = url
  }, [clips, selStart, selEnd])

  const stopPreview = useCallback(() => {
    audioRef.current?.pause()
    setPlaying(false)
    playingRef.current = false
  }, [])

  // processed audition: the same transform the export runs, baked into a WAV
  // for the preview <audio>. Pitch at 0 semitones and mono karaoke pass
  // through raw — the ffmpeg engine is only spun up when the transform is real.
  const buildProcessedPreview = useCallback(async (): Promise<string> => {
    const source =
      mergeRef.current && clips.length > 1
        ? concatBuffers(clips.map((c) => c.buffer))
        : clips[0].buffer
    const start = Math.max(0, Math.min(selStart, source.duration - 0.05))
    const end = Math.max(start + 0.05, Math.min(selEnd, source.duration))
    let span = renderClip(source, start, end, 1, 1)
    if (toolMode === 'pitch' && semitones !== 0) {
      const args = pitchArgs(semitones, span.sampleRate)
      span = await runFfmpegToBuffer(span, () => args)
    } else if (toolMode === 'karaoke' && span.numberOfChannels > 1) {
      const args = karaokeArgs(vocalReduce / 100)
      span = await runFfmpegToBuffer(span, () => args)
    }
    return URL.createObjectURL(encodeWav16(span))
  }, [clips, selStart, selEnd, toolMode, semitones, vocalReduce])

  const startProcessedPlayback = useCallback(async () => {
    const el = audioRef.current
    if (!el || !clips.length || previewBusyRef.current) return
    if (!hasSelection) {
      setPreviewNote('Select a region longer than zero seconds to hear it — drag on the waveform or use the Start/End fields.')
      return
    }
    setPreviewNote(null)
    const key = `${toolMode}|${semitones}|${vocalReduce}|${selStart.toFixed(2)}|${selEnd.toFixed(2)}|${clips.length}`
    if (builtKeyRef.current !== key || !el.src) {
      previewBusyRef.current = true
      setPreviewBusy(true)
      try {
        const url = await buildProcessedPreview()
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = url
        builtKeyRef.current = key
        el.src = url
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'preview failed'
        setPreviewNote(`Could not build the preview: ${msg} — the engine may still be loading; the Render button works on its own.`)
        return
      } finally {
        previewBusyRef.current = false
        setPreviewBusy(false)
      }
    }
    el.playbackRate = previewRate
    el.preservesPitch = keepPitch
    el.loop = loopSel
    try {
      await el.play()
      playingRef.current = true
      setPlaying(true)
    } catch {
      setPreviewNote('Playback was blocked by the browser — press Play again.')
    }
  }, [buildProcessedPreview, clips, hasSelection, keepPitch, loopSel, previewRate, selEnd, selStart, semitones, toolMode, vocalReduce])

  const togglePlay = useCallback(() => {
    const el = audioRef.current
    if (!el || !clips.length) return
    if (playingRef.current) {
      stopPreview()
      return
    }
    if (toolMode !== 'trim') {
      void startProcessedPlayback()
      return
    }
    if (!hasSelection) {
      setPreviewNote('Select a region longer than zero seconds to hear it — drag on the waveform or use the Start/End fields.')
      return
    }
    setPreviewNote(null)
    const key = `${selStart.toFixed(2)}|${selEnd.toFixed(2)}|${clips.length}`
    if (builtKeyRef.current !== key || !el.src) buildPreview()
    el.playbackRate = previewRate
    el.preservesPitch = keepPitch
    el.loop = loopSel
    void el
      .play()
      .then(() => {
        playingRef.current = true
        setPlaying(true)
      })
      .catch(() => setPreviewNote('Playback was blocked by the browser — press Play again.'))
  }, [clips, hasSelection, keepPitch, loopSel, previewRate, selEnd, selStart, stopPreview, toolMode, startProcessedPlayback, buildPreview])

  // speed / pitch / loop apply live — including mid-playback
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = previewRate
  }, [previewRate])
  useEffect(() => {
    const el = audioRef.current
    if (el) {
      el.preservesPitch = keepPitch
      ;(el as HTMLMediaElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = keepPitch
    }
  }, [keepPitch])
  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loopSel
  }, [loopSel])

  // selection edits stop the preview — the next Play rebuilds the new region
  useEffect(() => {
    if (playingRef.current) {
      stopPreview()
      setPreviewNote('Selection changed — preview stopped. Play again to hear the new region.')
    }
  }, [selStart, selEnd, stopPreview])

  // mode settings stop the preview too — the next Play rebuilds with the new
  // transform. Deferred through setTimeout(0): no synchronous setState inside
  // the effect body, and the timeout is cleaned up if deps change again first.
  useEffect(() => {
    if (!playingRef.current && !previewBusyRef.current) return
    const t = setTimeout(() => {
      stopPreview()
      previewBusyRef.current = false
      setPreviewBusy(false)
      setPreviewNote('Mode settings changed — preview stopped. Play again to hear the new setting.')
    }, 0)
    return () => clearTimeout(t)
  }, [toolMode, semitones, vocalReduce, stopPreview])

  // release the preview object URL when the tool unmounts; drop the ffmpeg
  // progress sink so a pending engine job cannot setState on a dead component
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      progressSink = null
    },
    [],
  )

  // ------------------------------------------------------------- waveform
  useEffect(() => {
    const canvas = canvasRef.current
    const first = clips[0]
    if (!canvas || !first) return
    // single clip: its own samples. several clips: the merged mono mixdown,
    // so the selection overlay matches the merged timeline being rendered.
    let data: Float32Array
    if (clips.length > 1) {
      const merged = concatBuffers(clips.map((c) => c.buffer))
      data = merged.getChannelData(0)
    } else {
      data = first.buffer.getChannelData(0)
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = 120
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    // background track
    ctx.fillStyle = 'rgb(0 0 0 / 0.04)'
    ctx.fillRect(0, 0, w, h)
    // per-pixel min/max peaks
    const step = Math.max(1, Math.floor(data.length / w))
    const mid = h / 2
    ctx.fillStyle = 'oklch(0.55 0.14 190)' // brand teal, no blue/indigo
    for (let x = 0; x < w; x++) {
      const i0 = x * step
      let min = 1
      let max = -1
      for (let i = i0; i < i0 + step && i < data.length; i += 4) {
        const v = data[i]
        if (v < min) min = v
        if (v > max) max = v
      }
      const y0 = mid - max * (mid - 6)
      const y1 = mid - min * (mid - 6)
      ctx.fillRect(x, y0, 1, Math.max(1, y1 - y0))
    }
    // selection overlay (spans all merged clips proportionally)
    if (total > 0 && selEnd > selStart) {
      const x0 = (selStart / total) * w
      const x1 = (selEnd / total) * w
      ctx.fillStyle = 'oklch(0.55 0.14 190 / 0.16)'
      ctx.fillRect(x0, 0, x1 - x0, h)
      ctx.fillStyle = 'oklch(0.55 0.14 190)'
      ctx.fillRect(x0 - 1, 0, 2, h)
      ctx.fillRect(x1 - 1, 0, 2, h)
    }
    // time ruler
    ctx.fillStyle = 'rgb(0 0 0 / 0.45)'
    ctx.font = '10px sans-serif'
    for (let t = 0; t <= total; t += 1) {
      const x = (t / total) * w
      ctx.fillRect(x, h - 8, 1, 8)
      if (t % 1 === 0 && x < w - 30) ctx.fillText(fmtTime(t), x + 2, h - 12)
    }
  }, [clips, selStart, selEnd, total])

  // click on the waveform moves the nearest selection edge
  const onWaveClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas || !total) return
      const rect = canvas.getBoundingClientRect()
      const t = ((e.clientX - rect.left) / rect.width) * total
      if (Math.abs(t - selStart) <= Math.abs(t - selEnd)) setSelStart(t)
      else setSelEnd(t)
    },
    [selStart, selEnd, total],
  )

  // --------------------------------------------------------------- ingest
  const onFiles = useCallback(async (files: File[]) => {
    setError(null)
    setResult(null)
    stopPreview()
    setPreviewNote(null)
    setLoopSel(false)
    setPreviewRate(1)
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    builtKeyRef.current = ''
    setDecoding(true)
    try {
      const ctx = new AudioContext()
      const next: Clip[] = []
      try {
        for (const f of files) {
          if (f.size > 200 * 1024 * 1024) {
            setError(`"${f.name}" is ${formatBytes(f.size)} — over the 200 MB this tab can decode safely.`)
            continue
          }
          try {
            const buf = await ctx.decodeAudioData(await f.arrayBuffer())
            next.push({ name: f.name, buffer: buf, sizeBytes: f.size })
          } catch {
            setError(`"${f.name}" could not be decoded by this browser — try WAV, MP3, OGG, FLAC or M4A.`)
          }
        }
      } finally {
        // close even when a read throws mid-loop; close() itself rejects only
        // if the context is already shut down — swallow that so any real error
        // from the loop is the one that propagates
        try {
          await ctx.close()
        } catch {
          // already closed — nothing to release
        }
      }
      if (next.length) {
        setClips((prev) => {
          // replacing vs merging: multiple files at once replace the set and
          // auto-merge them; a single new file replaces too (clear mental model)
          void prev
          return next
        })
        setSelStart(0)
        setSelEnd(next.reduce((a, c) => a + c.buffer.duration, 0))
        mergeRef.current = next.length > 1
      }
    } finally {
      setDecoding(false)
    }
  }, [stopPreview])

  // --------------------------------------------------------------- render
  const render = useCallback(async () => {
    if (!clips.length || selEnd <= selStart) {
      setError('Make a selection longer than zero seconds first.')
      return
    }
    setError(null)
    setResult(null)
    setRendering(true)
    setRenderPct(0)
    try {
      await new Promise((r) => setTimeout(r, 20)) // let the spinner paint
      // 1. assemble the source span (merge mode concatenates all clips)
      let source: AudioBuffer
      if (mergeRef.current && clips.length > 1) {
        source = concatBuffers(clips.map((c) => c.buffer))
      } else {
        source = clips[0].buffer
      }
      // 2. slice + speed at unity gain — normalization must be measured on the
      // rendered selection itself. Measuring the whole source instead ships a
      // quiet selection of a loud file far below the target level.
      const span = Math.min(selEnd, source.duration)
      let sliced = renderClip(source, Math.max(0, Math.min(selStart, span - 0.05)), span, effSpeed, 1)
      // 2.5 mode transform. Pitch & key and karaoke route the slice through the
      // self-hosted ffmpeg engine and the result REPLACES the slice before
      // normalize is measured, so the loudness target applies to the actual
      // output. Pitch at 0 semitones and mono karaoke skip the engine entirely
      // (pass-through), exactly matching the preview behavior.
      let modeNote: string | undefined
      if (toolMode === 'pitch' && semitones !== 0) {
        const args = pitchArgs(semitones, sliced.sampleRate)
        sliced = await runFfmpegToBuffer(sliced, () => args, setRenderPct)
        modeNote = `${pitchLabel(semitones)} — tempo and duration preserved.`
      } else if (toolMode === 'karaoke') {
        if (sliced.numberOfChannels > 1) {
          const args = karaokeArgs(vocalReduce / 100)
          sliced = await runFfmpegToBuffer(sliced, () => args, setRenderPct)
          modeNote = `Vocal reduction ${vocalReduce}% — phase cancellation removed center-panned content; Normalize can restore loudness.`
        } else {
          modeNote = 'Mono file — karaoke cancellation needs stereo, so it passed through unchanged.'
        }
      }
      // 3. normalize the rendered clip, then fade. Gain is multiplicative, so
      // the order relative to the fades is mathematically irrelevant; the
      // encoder's clamp (encodeWav16 / the MP3 int16 path) still catches any
      // overshoot, though peak/RMS targets ≤ −1 dBFS never exceed full scale.
      if (normMode !== 'off') {
        const norm = normalizeGain(sliced, normMode, targetDb)
        for (let c = 0; c < sliced.numberOfChannels; c++) {
          const d = sliced.getChannelData(c)
          for (let i = 0; i < d.length; i++) d[i] *= norm
        }
      }
      // 4. fades
      applyFades(sliced, fadeIn, fadeOut)
      // 5. encode
      const base = (clips[0].name.replace(/\.[^.]+$/, '') || 'clip') + '-shareonweb'
      if (format === 'wav') {
        const blob = encodeWav16(sliced)
        setResult({
          name: `${base}.wav`,
          blob,
          seconds: sliced.duration,
          sampleRate: sliced.sampleRate,
          channels: sliced.numberOfChannels,
          note: modeNote,
        })
      } else {
        const { Mp3Encoder } = await import('@breezystack/lamejs')
        const enc = new Mp3Encoder(Math.min(sliced.numberOfChannels, 2), sliced.sampleRate, mp3Kbps)
        const left = sliced.getChannelData(0)
        const right = sliced.numberOfChannels > 1 ? sliced.getChannelData(1) : null
        const toInt16 = (f: Float32Array) => {
          const out = new Int16Array(f.length)
          for (let i = 0; i < f.length; i++) {
            const s = Math.max(-1, Math.min(1, f[i]))
            out[i] = s < 0 ? s * 0x8000 : s * 0x7fff
          }
          return out
        }
        const l = toInt16(left)
        const r = right ? toInt16(right) : undefined
        const chunks: Uint8Array[] = []
        const block = 1152 * 16
        let blocksSinceYield = 0
        for (let i = 0; i < l.length; i += block) {
          const part = r
            ? enc.encodeBuffer(l.subarray(i, i + block), r.subarray(i, i + block))
            : enc.encodeBuffer(l.subarray(i, i + block))
          if (part.length) chunks.push(part)
          // lamejs encodeBuffer is synchronous and heavy — yield to the event
          // loop every ~50 blocks (~1.7 s of audio) so the spinner can paint
          // and the page stays responsive through long renders.
          if (++blocksSinceYield >= 50) {
            blocksSinceYield = 0
            await new Promise((resolve) => setTimeout(resolve, 0))
          }
        }
        const tail = enc.flush()
        if (tail.length) chunks.push(tail)
        const blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' })
        setResult({
          name: `${base}.mp3`,
          blob,
          seconds: sliced.duration,
          sampleRate: sliced.sampleRate,
          channels: sliced.numberOfChannels,
          note: modeNote,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rendering failed in this browser.')
    } finally {
      setRendering(false)
    }
  }, [clips, selStart, selEnd, normMode, targetDb, fadeIn, fadeOut, format, mp3Kbps, toolMode, semitones, vocalReduce, effSpeed])

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      {clips.length === 0 ? (
        <DropZone
          onFiles={onFiles}
          accept="audio/*,.wav,.mp3,.ogg,.flac,.m4a,.aac"
          title="Drop an audio file — or two to merge"
          hint="WAV, MP3, OGG, FLAC, M4A · decoded and edited on this device"
        />
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-medium">
              <AudioLines className="size-4 text-primary" aria-hidden="true" />
              {clips.length > 1
                ? `${clips.length} clips, merged end-to-end`
                : clips[0].name}
            </span>
            <span className="text-muted-foreground">
              {clips.length > 1
                ? `${fmtTime(total)} total`
                : `${fmtTime(clips[0].buffer.duration)} · ${clips[0].buffer.sampleRate} Hz · ${clips[0].buffer.numberOfChannels === 1 ? 'mono' : 'stereo'}`}
            </span>
            {clips.length > 1 && (
              <span className="text-muted-foreground">{formatBytes(clips.reduce((a, c) => a + c.sizeBytes, 0))} in</span>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                stopPreview()
                setPreviewNote(null)
                setLoopSel(false)
                setPreviewRate(1)
                if (previewUrlRef.current) {
                  URL.revokeObjectURL(previewUrlRef.current)
                  previewUrlRef.current = null
                }
                builtKeyRef.current = ''
                setClips([])
                setResult(null)
                setError(null)
              }}
            >
              Start over
            </Button>
          </div>

          <canvas
            ref={canvasRef}
            onClick={onWaveClick}
            className="mt-3 h-[120px] w-full cursor-crosshair rounded-lg border"
            aria-label="Waveform — click to move a selection edge"
            role="img"
          />

          {/* mode picker — trim & speed is the classic toolkit exactly as it
              was; pitch & key and karaoke route through the ffmpeg engine */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex w-fit flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Audio mode">
              <button
                type="button"
                aria-pressed={toolMode === 'trim'}
                data-testid="audio-mode-trim"
                onClick={() => setToolMode('trim')}
                className={
                  toolMode === 'trim'
                    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                <Scissors className="size-3.5" aria-hidden="true" />
                Trim & speed
              </button>
              <button
                type="button"
                aria-pressed={toolMode === 'pitch'}
                data-testid="audio-mode-pitch"
                onClick={() => setToolMode('pitch')}
                className={
                  toolMode === 'pitch'
                    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                <KeyRound className="size-3.5" aria-hidden="true" />
                Pitch & key
              </button>
              <button
                type="button"
                aria-pressed={toolMode === 'karaoke'}
                data-testid="audio-mode-karaoke"
                onClick={() => setToolMode('karaoke')}
                className={
                  toolMode === 'karaoke'
                    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                <Mic className="size-3.5" aria-hidden="true" />
                Karaoke
              </button>
            </div>
            {toolMode !== 'trim' && (
              <span className="text-xs text-muted-foreground">
                Runs on the ffmpeg engine — first use fetches it once (~32 MB) from this site, then it is cached on this device.
              </span>
            )}
          </div>

          {toolMode === 'pitch' && (
            <div className="mt-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Pitch shift (semitones)</span>
                <span className="font-mono text-sm text-foreground" data-testid="audio-pitch-label">
                  {pitchLabel(semitones)}
                </span>
              </div>
              <Slider
                data-testid="audio-semitones"
                className="mt-1 h-11"
                min={-12}
                max={12}
                step={1}
                value={[semitones]}
                onValueChange={(v) => setSemitones(v[0] ?? 0)}
                aria-label="Pitch shift in semitones, from minus 12 to plus 12"
              />
              <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground" aria-hidden="true">
                <span>−12</span>
                <span>0</span>
                <span>+12</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Pitch shifting is resynthesis-free (time-stretch after pitch) — extreme shifts (±10+) sound artifact-y; small shifts sound clean.
              </p>
            </div>
          )}

          {toolMode === 'karaoke' && (
            <div className="mt-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Vocal reduction (% reduction)</span>
                <span className="font-mono text-sm text-foreground" data-testid="audio-vocal-reduction-label">
                  {vocalReduce}% reduction
                </span>
              </div>
              <Slider
                data-testid="audio-vocal-reduction"
                className="mt-1 h-11"
                min={50}
                max={100}
                step={1}
                value={[vocalReduce]}
                onValueChange={(v) => setVocalReduce(v[0] ?? 50)}
                aria-label="Vocal reduction percent, from 50 to 100"
              />
              <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground" aria-hidden="true">
                <span>50%</span>
                <span>100%</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                This is phase cancellation, not AI separation: it removes center-panned vocals (most pop mixes). Mono files are unchanged, and instruments panned center go with the vocals. Your file never leaves this tab.
              </p>
              {monoSource && (
                <p className="mt-1 text-xs text-muted-foreground">
                  This file is mono — the reduction passes it through unchanged.
                </p>
              )}
            </div>
          )}

          {/* audition: play the selection — raw in trim mode, transform-baked
              through the same ffmpeg chain as the export in the other modes */}
          <div className="mt-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={togglePlay}
                disabled={!hasSelection || previewBusy || (rendering && toolMode !== 'trim')}
                data-testid="audio-preview-toggle"
                aria-label={previewBusy ? 'Preparing preview' : playing ? 'Pause selection preview' : 'Play selection preview'}
              >
                {previewBusy || (rendering && toolMode !== 'trim') ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : playing ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                {previewBusy ? 'Preparing…' : playing ? 'Pause preview' : 'Play selection'}
              </Button>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                Preview speed
                <select
                  data-testid="audio-speed"
                  aria-label="Preview playback speed"
                  className="h-8 rounded-md border bg-background px-2 text-sm"
                  value={previewRate}
                  onChange={(e) => setPreviewRate(Number(e.target.value))}
                >
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Switch
                  checked={keepPitch}
                  onCheckedChange={setKeepPitch}
                  data-testid="audio-preserve-pitch"
                  aria-label="Preserve pitch during preview — off gives the chipmunk effect"
                />
                Keep original pitch <span className="font-normal">(off = chipmunk effect)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Switch
                  checked={loopSel}
                  onCheckedChange={(v) => {
                    setLoopSel(v)
                    if (v && !hasSelection) {
                      setPreviewNote('Make a selection longer than zero seconds first — loop needs a region to replay.')
                    }
                  }}
                  data-testid="audio-loop-selection"
                  aria-label="Loop the selected region continuously"
                  disabled={!hasSelection}
                />
                Loop selection
              </label>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {hasSelection
                ? toolMode === 'trim' || (toolMode === 'pitch' && semitones === 0)
                  ? `Auditions the raw selection (${fmtTime(selEnd - selStart)})${loopSel ? ' · looping until paused' : ''} — fades, normalize and the render-speed bake only into the exported file.`
                  : toolMode === 'pitch'
                    ? `Auditions the selection ${pitchLabel(semitones).toLowerCase()} (${fmtTime(selEnd - selStart)})${loopSel ? ' · looping until paused' : ''} — the export runs the identical ffmpeg shift, plus any fades/normalize.`
                    : monoSource
                      ? `Auditions the raw selection (${fmtTime(selEnd - selStart)}) — karaoke needs stereo; mono passes through unchanged.`
                      : `Auditions the selection with ${vocalReduce}% vocal reduction (${fmtTime(selEnd - selStart)})${loopSel ? ' · looping until paused' : ''} — the export runs the identical ffmpeg pass, plus any fades/normalize.`
                : 'Make a selection longer than zero seconds to hear it — loop and play stay disabled until then.'}
            </p>
            {previewBusy && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Preparing the processed preview — the ffmpeg engine is running…
              </p>
            )}
            {previewNote && <p className="mt-1 text-xs text-muted-foreground">{previewNote}</p>}
            <audio ref={audioRef} className="hidden" onPause={() => {
              playingRef.current = false
              setPlaying(false)
            }} />
          </div>

          {/* selection */}
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="text-xs font-medium text-muted-foreground">
              Start (s)
              <Input
                type="number"
                className="mt-1 h-9"
                step={0.1}
                min={0}
                max={total}
                value={selStart.toFixed(1)}
                onChange={(e) => setSelStart(Math.min(Number(e.target.value), selEnd - 0.1))}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              End (s)
              <Input
                type="number"
                className="mt-1 h-9"
                step={0.1}
                min={0}
                max={total}
                value={selEnd.toFixed(1)}
                onChange={(e) => setSelEnd(Math.max(Number(e.target.value), selStart + 0.1))}
              />
            </label>
            {toolMode === 'trim' && (
              <label className="text-xs font-medium text-muted-foreground">
                Speed ({speed}×, pitch shifts)
                <select
                  className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-xs font-medium text-muted-foreground">
              Normalize
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={normMode}
                onChange={(e) => setNormMode(e.target.value as typeof normMode)}
              >
                <option value="off">Off</option>
                <option value="peak">Peak → ceiling</option>
                <option value="rms">Loudness (RMS)</option>
              </select>
            </label>
          </div>

          {normMode !== 'off' && (
            <label className="mt-3 block text-xs font-medium text-muted-foreground">
              Target level: <span className="font-mono text-foreground">{targetDb} dBFS</span>
              <input
                type="range"
                className="mt-1 w-full accent-[oklch(0.55_0.14_190)]"
                min={-24}
                max={-1}
                step={1}
                value={targetDb}
                onChange={(e) => setTargetDb(Number(e.target.value))}
                aria-valuetext={`${targetDb} dBFS`}
              />
            </label>
          )}

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
            <label className="text-xs font-medium text-muted-foreground">
              Fade in (s)
              <Input
                type="number"
                className="mt-1 h-9"
                step={0.1}
                min={0}
                value={fadeIn}
                onChange={(e) => setFadeIn(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Fade out (s)
              <Input
                type="number"
                className="mt-1 h-9"
                step={0.1}
                min={0}
                value={fadeOut}
                onChange={(e) => setFadeOut(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Format
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'wav' | 'mp3')}
              >
                <option value="wav">WAV (16-bit)</option>
                <option value="mp3">MP3 (LAME)</option>
              </select>
            </label>
            {format === 'mp3' && (
              <label className="text-xs font-medium text-muted-foreground">
                Bitrate
                <select
                  className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  value={mp3Kbps}
                  onChange={(e) => setMp3Kbps(Number(e.target.value))}
                >
                  {[128, 192, 320].map((v) => (
                    <option key={v} value={v}>
                      {v} kbps
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={render} disabled={rendering || previewBusy || selEnd <= selStart}>
              {rendering ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Scissors className="size-4" aria-hidden="true" />
              )}
              {rendering
                ? renderPct > 0
                  ? `Rendering… ${Math.round(renderPct * 100)}%`
                  : 'Rendering…'
                : 'Render clip'}
            </Button>
            {result && (
              <Button variant="outline" onClick={() => downloadBlob(result.blob, result.name)}>
                <Download className="size-4" aria-hidden="true" />
                Download {result.name.split('.').pop()?.toUpperCase()} · {formatBytes(result.blob.size)}
              </Button>
            )}
            <span className="text-xs text-muted-foreground">
              Selection {fmtTime(Math.max(0, selEnd - selStart))} →{' '}
              {fmtTime(Math.max(0, (selEnd - selStart) / effSpeed))} at {effSpeed}×
            </span>
          </div>

          {result && (
            <p role="status" className="mt-3 flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <Waves className="size-4 text-primary" aria-hidden="true" />
              Ready: {result.name} — {result.seconds.toFixed(1)} s ·{' '}
              {(result.sampleRate / 1000).toFixed(1)} kHz ·{' '}
              {result.channels === 1 ? 'mono' : 'stereo'} · {formatBytes(result.blob.size)}
              {result.note && <span className="text-muted-foreground"> — {result.note}</span>}
            </p>
          )}
        </div>
      )}

      {decoding && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Decoding audio on this device…
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Decoded, edited and encoded entirely in this tab with Web Audio, LAME and a self-hosted ffmpeg.wasm engine (fetched once from this site for pitch & key and karaoke) — the recording never leaves this device, and nothing about it is sent to any server." />
    </div>
  )
}
