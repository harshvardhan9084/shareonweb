'use client'

// Audio Toolkit — trim / merge / speed / normalize / fades, plus pitch & key
// and karaoke (center-cancellation) modes, exported as WAV or MP3, entirely
// on-device. Trim/speed/normalize run on decoded samples with the Web Audio
// engine; pitch & key and karaoke run the selection through the self-hosted
// ffmpeg.wasm engine (the same engine the Video Studio uses — ~32 MB, fetched
// once, then cached). The Tempo & key mode adds read-only analysis of the
// first loaded file — an onset/autocorrelation BPM estimate and an
// FFT-chroma / Krumhansl–Kessler key estimate, pure Web Audio DSP, no export,
// no network. The waveform is drawn from the decoded samples, so the
// selection is real, not a stylized proxy. Doctrine: DESIGN.md at the repo root.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Activity, AudioLines, Download, KeyRound, Loader2, Mic, Pause, Play, Scissors, Waves } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'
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

interface AnalysisResult {
  bpm: number
  bpmConfidence: 'strong agreement' | 'moderate agreement' | 'weak agreement'
  bpmSeconds: number
  key: string
  keyAlternates: { label: string; pct: number }[]
  keySeconds: number
}

type ToolMode = 'trim' | 'pitch' | 'karaoke' | 'analyze'

/** The panel settings this tool remembers between visits. The loaded file and
 *  the selection range are deliberately NOT here — a file is a payload and a
 *  selection is per-file; everything a second render would otherwise need
 *  re-entering is. */
interface AudioSettings {
  toolMode: ToolMode
  speed: number
  normMode: 'off' | 'peak' | 'rms'
  targetDb: number
  fadeIn: number
  fadeOut: number
  format: 'wav' | 'mp3'
  mp3Kbps: number
  mono: boolean
  semitones: number
  vocalReduce: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: AudioSettings = {
  toolMode: 'trim',
  speed: 1,
  normMode: 'off',
  targetDb: -1,
  fadeIn: 0,
  fadeOut: 0,
  format: 'wav',
  mp3Kbps: 192,
  mono: false,
  semitones: 0,
  vocalReduce: 100,
}

// Quality presets — one click sets the export's size/quality knobs together,
// with names that describe the output rather than any platform's rules.
const AUDIO_QPRESETS = [
  { id: 'original', label: 'Original quality', format: 'wav', mp3Kbps: 192, mono: false },
  { id: 'small', label: 'Small file', format: 'mp3', mp3Kbps: 128, mono: false },
  { id: 'voice', label: 'Voice (mono, compact)', format: 'mp3', mp3Kbps: 96, mono: true },
] as const

// Ingest caps. The size cap bounds what the decoder is handed; the decoded
// cap bounds what the tab actually holds — 200 MB of 320 kbps MP3 is over 80
// minutes of stereo, which decodes past 1.5 GB of float32 PCM, so files that
// decode beyond the minute limit are refused regardless of their size.
const MAX_INGEST_BYTES = 200 * 1024 * 1024
const MAX_DECODED_MINUTES = 30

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
 * kills center-panned content but reaches ±2.0, so the branch is scaled by ½
 * the way classic karaoke does — at full scale the int16 encoder would
 * hard-clip), the weights balance the two branches, and amix without
 * normalization sums them: out = (1−k)·orig + k·½·(L−R) per channel,
 * k = the vocal-reduction slider mapped to 0…1.
 */
function karaokeFilterComplex(k: number): string {
  const keep = (1 - k).toFixed(6)
  // the dial weight applies after the ½ headroom scale, so the slider still
  // means "amount of cancellation": 0 plays the original, 100% is classic
  // karaoke with complete center removal and no clipping
  const cut = (0.5 * k).toFixed(6)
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

/* ----------- tempo & key analysis (pure Web Audio DSP) ----------- */
// Mode 'analyze' has no export and no ffmpeg: it reads the already-decoded
// AudioBuffer of the first loaded file (the ingest decodeAudioData path —
// never a second decode) and estimates tempo and key on-device.
//   Tempo: mono middle excerpt → onset-strength envelope (per-frame RMS
//   rises, half-wave rectified, normalised) → autocorrelation over the lags
//   for 60–180 BPM with the half- and double-time harmonics folded in at half
//   weight → parabolic peak refinement. Confidence is the peak-to-mean ratio
//   of the folded score, mapped to a plain-language label.
//   Key: mono middle excerpt → 4096-sample Hann windows at 50% hop → inline
//   radix-2 FFT → 12-bin pitch-class histogram (65–2093 Hz, magnitude²
//   weighted) → Pearson correlation against the 24 rotations of the
//   Krumhansl–Kessler major/minor profiles.

const BPM_HOP = 512 // envelope hop in samples (~11.6 ms frames at 44.1 kHz)
const BPM_MIN = 60 // slowest tempo considered, in BPM
const BPM_MAX = 180 // fastest tempo considered, in BPM
const BPM_EXCERPT_S = 120 // tempo reads up to two minutes from the middle
const KEY_EXCERPT_S = 60 // key reads up to one minute from the middle
const KEY_FFT_SIZE = 4096 // chroma window size — radix-2 needs a power of two
const KEY_MAX_WINDOWS = 2000 // bounds the FFT work (~60 s at 44.1 kHz, ~42 s at 96 kHz)
const CHROMA_MIN_HZ = 65 // C2
const CHROMA_MAX_HZ = 2093 // C7
// peak-to-mean prominence of the folded autocorrelation → confidence label
const BPM_CONF_STRONG = 2
const BPM_CONF_MODERATE = 1.45
// soft log-normal tempo prior (centre 120 BPM, σ = 0.75 octaves) multiplied
// into the folded score — the standard octave-disambiguator; symmetric
// folding alone systematically prefers the half-time reading of 4-on-the-floor
// material with a backbeat snare, because the raw ACF genuinely peaks higher
// at the half-note lag (kick AND snare pairs align there)
const BPM_PRIOR_CENTER = 120
const BPM_PRIOR_SIGMA = 0.75
// metrical-level preference: promote the double-time reading when it explains
// the periodicity nearly as well and carries real onset energy of its own
const BPM_METRIC_TOL = 0.55
// honest floor for a tempo read: below ~3.5 s of envelope frames — two full
// passes over the longest folded lag — the autocorrelation is overlap noise
// and two onsets can outscore every real periodicity, so no BPM is reported
// from audio shorter than this
const BPM_MIN_EXCERPT_S = 3.5
// plain-language rendering of the confidence labels for the UI: the number
// behind them is a peak-to-mean prominence of the folded autocorrelation, not
// an agreement statistic, so the panel says how clearly a beat pattern reads
// instead of claiming statistical agreement
const BPM_CONF_TEXT: { [key in AnalysisResult['bpmConfidence']]: string } = {
  'strong agreement': 'clear beat pattern',
  'moderate agreement': 'moderately clear beat pattern',
  'weak agreement': 'faint beat pattern',
}

const PITCH_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

// Krumhansl–Kessler key profiles (Krumhansl & Kessler 1982), written from a
// C tonic: index 0 is the tonic, 7 the dominant … rotated per candidate tonic.
const KK_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.05, 2.54]
const KK_MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

export interface BpmEstimate {
  bpm: number
  confidence: 'strong agreement' | 'moderate agreement' | 'weak agreement'
}

export interface KeyEstimate {
  best: string
  alternates: { label: string; pct: number }[]
}

/** Channel-averaged (mono) samples over up to maxSeconds taken from the middle of the track. */
export function monoMiddle(buffer: AudioBuffer, maxSeconds: number): { data: Float32Array; seconds: number } {
  const len = Math.min(buffer.length, Math.round(maxSeconds * buffer.sampleRate))
  const start = Math.floor((buffer.length - len) / 2)
  const out = new Float32Array(len)
  const channels = buffer.numberOfChannels
  for (let c = 0; c < channels; c++) {
    const d = buffer.getChannelData(c)
    for (let i = 0; i < len; i++) out[i] += d[start + i]
  }
  if (channels > 1) {
    for (let i = 0; i < len; i++) out[i] /= channels
  }
  return { data: out, seconds: len / buffer.sampleRate }
}

/** Onset-strength envelope: per-frame RMS rises only (half-wave rectified), normalised to 0…1. */
export function onsetEnvelope(
  samples: Float32Array,
  sampleRate: number,
): { env: Float64Array; fps: number; peak: number } {
  const frames = Math.max(1, Math.floor(samples.length / BPM_HOP))
  const rms = new Float64Array(frames)
  for (let f = 0; f < frames; f++) {
    const i0 = f * BPM_HOP
    const i1 = Math.min(samples.length, i0 + BPM_HOP)
    let sum = 0
    for (let i = i0; i < i1; i++) sum += samples[i] * samples[i]
    rms[f] = Math.sqrt(sum / Math.max(1, i1 - i0))
  }
  const env = new Float64Array(frames)
  let peak = 0
  for (let f = 1; f < frames; f++) {
    const rise = rms[f] - rms[f - 1]
    if (rise > 0) {
      env[f] = rise
      if (rise > peak) peak = rise
    }
  }
  if (peak > 0) {
    for (let f = 0; f < frames; f++) env[f] /= peak
  }
  return { env, fps: sampleRate / BPM_HOP, peak }
}

/**
 * Tempo from the onset envelope: normalised autocorrelation over the 60–180
 * BPM lag range, each candidate folded with its half- and double-time
 * harmonics at half weight to damp octave confusions, then weighted by a soft
 * log-normal tempo prior. A metrical-level preference step promotes the
 * double-time reading when it explains the periodicity nearly as well and has
 * real onset energy of its own. The winning integer lag is parabolic-refined;
 * confidence is the peak-to-mean ratio of the final score. Returns bpm 0 when
 * the excerpt is under the honest minimum length (BPM_MIN_EXCERPT_S) or too
 * short for the lag range.
 */
export function estimateBpm(env: Float64Array, fps: number): BpmEstimate {
  const n = env.length
  const lagFor = (bpm: number) => (60 * fps) / bpm
  const lagMin = lagFor(BPM_MAX) // shortest useful lag (fastest tempo)
  const lagMax = lagFor(BPM_MIN) // longest useful lag (slowest tempo)
  if (n < Math.ceil(BPM_MIN_EXCERPT_S * fps)) return { bpm: 0, confidence: 'weak agreement' }
  // compute the raw ACF beyond the candidate range so the folded lag/2 and
  // lag·2 terms exist for every candidate
  const lo = Math.max(1, Math.floor(lagMin / 2) - 2)
  const hi = Math.min(n - 2, Math.ceil(lagMax * 2) + 2)
  const cLo = Math.max(2, Math.ceil(lagMin))
  const cHi = Math.min(hi - 2, Math.floor(lagMax))
  if (cHi <= cLo) return { bpm: 0, confidence: 'weak agreement' }
  const acf = new Float64Array(hi + 1)
  for (let lag = lo; lag <= hi; lag++) {
    const lim = n - lag
    let sum = 0
    for (let i = 0; i < lim; i++) sum += env[i] * env[i + lag]
    // normalise by the overlap length so long lags are not penalised
    acf[lag] = sum / lim
  }
  // linear interpolation so the folded lag/2 term also works for odd lags
  const acfAt = (x: number): number => {
    if (x < lo || x >= hi) return 0
    const i0 = Math.floor(x)
    const t = x - i0
    return acf[i0] * (1 - t) + acf[i0 + 1] * t
  }
  const scores = new Float64Array(cHi - cLo + 1)
  let peakIdx = cLo
  let peak = -Infinity
  let total = 0
  for (let lag = cLo; lag <= cHi; lag++) {
    const bpm = (60 * fps) / lag
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / BPM_PRIOR_CENTER) / BPM_PRIOR_SIGMA, 2))
    const s = (acf[lag] + 0.5 * acfAt(lag / 2) + 0.5 * acfAt(lag * 2)) * prior
    scores[lag - cLo] = s
    total += s
    if (s > peak) {
      peak = s
      peakIdx = lag
    }
  }
  // metrical-level preference: walk to the double-time reading while it is
  // nearly as good and its own raw ACF is solid (real onsets, not just the
  // folded harmonic credit). Both floor and ceil of half are checked because
  // the true beat lag can straddle the integer lag grid.
  while (peakIdx >= 2 * cLo) {
    const lo2 = Math.floor(peakIdx / 2)
    let best = -1
    let bestScore = 0
    for (const h of [lo2, lo2 + 1]) {
      if (h < cLo || h > cHi) continue
      if (scores[h - cLo] > bestScore) {
        bestScore = scores[h - cLo]
        best = h
      }
    }
    if (best < 0 || bestScore < BPM_METRIC_TOL * peak) break
    if (acf[best] < 0.4 * acf[peakIdx]) break
    peakIdx = best
    peak = bestScore
  }
  let refined = peakIdx
  if (peakIdx > cLo && peakIdx < cHi) {
    const y1 = scores[peakIdx - 1 - cLo]
    const y2 = scores[peakIdx - cLo]
    const y3 = scores[peakIdx + 1 - cLo]
    const denom = y1 - 2 * y2 + y3
    if (denom < -1e-12) {
      const delta = (0.5 * (y1 - y3)) / denom
      if (Math.abs(delta) < 1) refined = peakIdx + delta
    }
  }
  const mean = total / (cHi - cLo + 1)
  const ratio = mean > 1e-9 ? peak / mean : 1
  return {
    bpm: Math.round(((60 * fps) / refined) * 10) / 10,
    confidence:
      ratio >= BPM_CONF_STRONG ? 'strong agreement' : ratio >= BPM_CONF_MODERATE ? 'moderate agreement' : 'weak agreement',
  }
}

/** In-place iterative radix-2 FFT over split real/imaginary arrays (length must be a power of two). */
export function fftRadix2(re: Float64Array, im: Float64Array): void {
  const n = re.length
  // bit-reversal reordering
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const tr = re[i]
      re[i] = re[j]
      re[j] = tr
      const ti = im[i]
      im[i] = im[j]
      im[j] = ti
    }
  }
  // Cooley–Tukey butterflies
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    const half = len >> 1
    for (let base = 0; base < n; base += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < half; k++) {
        const ar = re[base + k]
        const ai = im[base + k]
        const brf = re[base + k + half]
        const bif = im[base + k + half]
        const br = brf * cr - bif * ci
        const bi = brf * ci + bif * cr
        re[base + k] = ar + br
        im[base + k] = ai + bi
        re[base + k + half] = ar - br
        im[base + k + half] = ai - bi
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

/**
 * 12-bin chroma from the middle excerpt: Hann-windowed 4096-sample windows at
 * 50% hop (capped at KEY_MAX_WINDOWS), pitch classes accumulated from FFT bins
 * between 65 Hz and 2093 Hz weighted by magnitude², then L2-normalised. Yields
 * to the event loop periodically via yieldToUi so the page stays responsive.
 */
export async function chromaFromMono(
  samples: Float32Array,
  sampleRate: number,
  yieldToUi: () => Promise<void>,
): Promise<{ chroma: Float64Array; seconds: number }> {
  const len = Math.min(samples.length, Math.round(KEY_EXCERPT_S * sampleRate))
  const start = Math.floor((samples.length - len) / 2)
  const hop = KEY_FFT_SIZE / 2
  const capped = Math.min(KEY_MAX_WINDOWS, Math.max(0, Math.floor((len - KEY_FFT_SIZE) / hop) + 1))
  const half = KEY_FFT_SIZE / 2
  const hann = new Float64Array(KEY_FFT_SIZE)
  for (let i = 0; i < KEY_FFT_SIZE; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (KEY_FFT_SIZE - 1))
  // map every in-band FFT bin to its pitch class once (A4 = 440 Hz → pc 9)
  const binPc = new Int16Array(half + 1).fill(-1)
  for (let k = 1; k <= half; k++) {
    const f = (k * sampleRate) / KEY_FFT_SIZE
    if (f >= CHROMA_MIN_HZ && f <= CHROMA_MAX_HZ) {
      binPc[k] = (((Math.round(12 * Math.log2(f / 440)) + 9) % 12) + 12) % 12
    }
  }
  const hist = new Float64Array(12)
  const re = new Float64Array(KEY_FFT_SIZE)
  const im = new Float64Array(KEY_FFT_SIZE)
  for (let w = 0; w < capped; w++) {
    const off = start + w * hop
    for (let i = 0; i < KEY_FFT_SIZE; i++) {
      re[i] = samples[off + i] * hann[i]
      im[i] = 0
    }
    fftRadix2(re, im)
    for (let k = 1; k <= half; k++) {
      const pc = binPc[k]
      if (pc >= 0) hist[pc] += re[k] * re[k] + im[k] * im[k]
    }
    if (w % 128 === 127) await yieldToUi()
  }
  let norm = 0
  for (let i = 0; i < 12; i++) norm += hist[i] * hist[i]
  norm = Math.sqrt(norm)
  if (norm > 0) {
    for (let i = 0; i < 12; i++) hist[i] /= norm
  }
  return { chroma: hist, seconds: capped > 0 ? ((capped - 1) * hop + KEY_FFT_SIZE) / sampleRate : 0 }
}

/** Pearson correlation coefficient (0 when either input is constant). */
export function pearson(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const n = Math.min(a.length, b.length)
  let ma = 0
  let mb = 0
  for (let i = 0; i < n; i++) {
    ma += a[i]
    mb += b[i]
  }
  ma /= n
  mb /= n
  let num = 0
  let da = 0
  let db = 0
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma
    const xb = b[i] - mb
    num += xa * xb
    da += xa * xa
    db += xb * xb
  }
  const den = Math.sqrt(da * db)
  return den > 1e-12 ? num / den : 0
}

/** Best of the 24 Krumhansl–Kessler rotations; alternates carry relative match percentages (best = 100%). */
export function estimateKey(chroma: Float64Array): KeyEstimate {
  const cands: { label: string; corr: number }[] = []
  for (let t = 0; t < 12; t++) {
    const maj = new Float64Array(12)
    const min = new Float64Array(12)
    for (let pc = 0; pc < 12; pc++) {
      const idx = (pc - t + 12) % 12
      maj[pc] = KK_MAJOR[idx]
      min[pc] = KK_MINOR[idx]
    }
    cands.push({ label: `${PITCH_NAMES[t]} major`, corr: pearson(chroma, maj) })
    cands.push({ label: `${PITCH_NAMES[t]} minor`, corr: pearson(chroma, min) })
  }
  cands.sort((x, y) => y.corr - x.corr)
  const best = cands[0]
  const alternates = cands.slice(1, 4).map((c) => ({
    label: c.label,
    pct: best.corr > 1e-9 ? Math.max(0, Math.round((c.corr / best.corr) * 100)) : 0,
  }))
  return { best: best.label, alternates }
}

export function AudioTool() {
  const [clips, setClips] = useState<Clip[]>([])
  const [decoding, setDecoding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selStart, setSelStart] = useState(0)
  const [selEnd, setSelEnd] = useState(0)
  // Start/End fields hold raw keystrokes; the number is clamped and committed
  // on blur or Enter. Clamping on every keystroke made multi-digit entry
  // impossible — typing "12" against a 1.0 s end committed 0.9 after the "1"
  // and the "2" never landed. External selection changes resync the text in
  // the effect below; while typing, the selection does not move, so the
  // fields are never clobbered mid-edit.
  const [startText, setStartText] = useState('0.0')
  const [endText, setEndText] = useState('0.0')
  const [rendering, setRendering] = useState(false)
  const [result, setResult] = useState<RenderResult | null>(null)

  // panel settings, persisted in this browser (sow-audio-settings-v1) and
  // restored on mount — a second render never re-enters its controls. The
  // loaded file and the selection range stay per-session by design.
  const [settings, set] = useToolSettings('audio', DEFAULTS)
  const { toolMode, speed, normMode, targetDb, fadeIn, fadeOut, format, mp3Kbps, mono, semitones, vocalReduce } = settings

  // proof channel for the rendered result: the exact blob the download hands
  // over, minted as an object URL so it can be played BEFORE the download
  // click (hearing the result is the proof; the waveform selection highlight
  // is the proof the trim range is real)
  const [resultUrl, setResultUrl] = useState<string | null>(null)

  // mode system — 'trim' is the classic toolkit exactly as it was; 'pitch' and
  // 'karaoke' route the selection through the self-hosted ffmpeg engine
  const [previewBusy, setPreviewBusy] = useState(false)
  const [renderPct, setRenderPct] = useState(0)
  // tempo & key analysis — pure Web Audio DSP over the first loaded file's
  // already-decoded samples; no ffmpeg, no export, nothing persisted
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [analyzing, setAnalyzing] = useState(false)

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
  const resultUrlRef = useRef<string | null>(null)
  const builtKeyRef = useRef('')
  const playingRef = useRef(false)
  const previewBusyRef = useRef(false)
  // analysis guards: the ref blocks re-entry, the token discards results from
  // a run whose file set changed underneath it
  const analyzingRef = useRef(false)
  const analysisTokenRef = useRef(0)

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

  // release the preview and result object URLs when the tool unmounts; drop
  // the ffmpeg progress sink so a pending engine job cannot setState on a
  // dead component
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      progressSink = null
    },
    [],
  )

  // ------------------------------------------------------------- waveform
  // Waveform source, memoized on the clip set only: the draw effect below
  // re-runs on every selection drag, and re-concatenating every clip's PCM
  // there re-copied potentially hundreds of MB per frame. A single clip reads
  // its own samples — nothing is copied for that case.
  const waveData = useMemo(() => {
    if (!clips.length) return null
    return clips.length > 1
      ? concatBuffers(clips.map((c) => c.buffer)).getChannelData(0)
      : clips[0].buffer.getChannelData(0)
  }, [clips])
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !waveData) return
    const data = waveData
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
  }, [waveData, selStart, selEnd, total])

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

  // keep the field text in step with the real selection (commit, waveform
  // click, freshly loaded files)
  useEffect(() => {
    setStartText(selStart.toFixed(1))
    setEndText(selEnd.toFixed(1))
  }, [selStart, selEnd])

  // commit-on-blur/Enter helpers: clamp against the other edge and the
  // timeline, then let the sync effect reformat; an unparseable field snaps
  // back to the current selection
  const commitSelStart = useCallback(() => {
    const v = Number.parseFloat(startText)
    if (Number.isFinite(v)) {
      const next = Math.max(0, Math.min(v, selEnd - 0.1))
      if (next !== selStart) setSelStart(next)
      else setStartText(next.toFixed(1))
    } else {
      setStartText(selStart.toFixed(1))
    }
  }, [startText, selStart, selEnd])

  const commitSelEnd = useCallback(() => {
    const v = Number.parseFloat(endText)
    if (Number.isFinite(v)) {
      const next = Math.max(selStart + 0.1, Math.min(v, total))
      if (next !== selEnd) setSelEnd(next)
      else setEndText(next.toFixed(1))
    } else {
      setEndText(selEnd.toFixed(1))
    }
  }, [endText, selStart, selEnd, total])

  // --------------------------------------------------------------- ingest
  const onFiles = useCallback(async (files: File[]) => {
    setError(null)
    setResult(null)
    setAnalysis(null)
    analysisTokenRef.current++ // invalidate any in-flight tempo & key run
    stopPreview()
    setPreviewNote(null)
    setLoopSel(false)
    setPreviewRate(1)
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = null
    }
    setResultUrl(null)
    builtKeyRef.current = ''
    setDecoding(true)
    try {
      const ctx = new AudioContext()
      const next: Clip[] = []
      try {
        for (const f of files) {
          if (f.size > MAX_INGEST_BYTES) {
            setError(`"${f.name}" is ${formatBytes(f.size)} — over the 200 MB this tab decodes in one go.`)
            continue
          }
          try {
            const buf = await ctx.decodeAudioData(await f.arrayBuffer())
            // decoded PCM is the real memory cost — a file can fit the size
            // cap and still decode past what the tab can hold
            if (buf.duration > MAX_DECODED_MINUTES * 60) {
              setError(
                `"${f.name}" decodes to ${Math.round(buf.duration / 60)} minutes of raw audio — over the ${MAX_DECODED_MINUTES}-minute decoded limit this tab holds. Split it into shorter parts first.`,
              )
              continue
            }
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
    // Hand a finished render to both the result state and the proof channel:
    // the previous result's URL is revoked only after the new blob exists, so
    // the player never flashes empty between renders.
    const publish = (r: RenderResult) => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      const url = URL.createObjectURL(r.blob)
      resultUrlRef.current = url
      setResultUrl(url)
      setResult(r)
    }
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
      // 2.75 mono downmix — average every channel into one, BEFORE normalize
      // is measured: the loudness target must apply to the channel count that
      // actually ships, and normalizing stereo then averaging would land the
      // mono file quiet.
      let encoded = sliced
      if (mono && sliced.numberOfChannels > 1) {
        const monoBuf = new AudioBuffer({ length: sliced.length, numberOfChannels: 1, sampleRate: sliced.sampleRate })
        const dst = monoBuf.getChannelData(0)
        const chans = sliced.numberOfChannels
        for (let c = 0; c < chans; c++) {
          const d = sliced.getChannelData(c)
          for (let i = 0; i < dst.length; i++) dst[i] += d[i] / chans
        }
        encoded = monoBuf
      }
      // 3. normalize the rendered clip, then fade. Gain is multiplicative, so
      // the order relative to the fades is mathematically irrelevant; the
      // encoder's clamp (encodeWav16 / the MP3 int16 path) still catches any
      // overshoot, though peak/RMS targets ≤ −1 dBFS never exceed full scale.
      if (normMode !== 'off') {
        const norm = normalizeGain(encoded, normMode, targetDb)
        for (let c = 0; c < encoded.numberOfChannels; c++) {
          const d = encoded.getChannelData(c)
          for (let i = 0; i < d.length; i++) d[i] *= norm
        }
      }
      // 4. fades
      applyFades(encoded, fadeIn, fadeOut)
      // 5. encode
      const base = (clips[0].name.replace(/\.[^.]+$/, '') || 'clip') + '-shareonweb'
      if (format === 'wav') {
        const blob = encodeWav16(encoded)
        publish({
          name: `${base}.wav`,
          blob,
          seconds: encoded.duration,
          sampleRate: encoded.sampleRate,
          channels: encoded.numberOfChannels,
          note: modeNote,
        })
      } else {
        const { Mp3Encoder } = await import('@breezystack/lamejs')
        const enc = new Mp3Encoder(Math.min(encoded.numberOfChannels, 2), encoded.sampleRate, mp3Kbps)
        const left = encoded.getChannelData(0)
        const right = encoded.numberOfChannels > 1 ? encoded.getChannelData(1) : null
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
        publish({
          name: `${base}.mp3`,
          blob,
          seconds: encoded.duration,
          sampleRate: encoded.sampleRate,
          channels: encoded.numberOfChannels,
          note: modeNote,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rendering failed in this browser.')
    } finally {
      setRendering(false)
    }
  }, [clips, selStart, selEnd, normMode, targetDb, fadeIn, fadeOut, format, mp3Kbps, mono, toolMode, semitones, vocalReduce, effSpeed])

  // --------------------------------------------------- tempo & key analysis
  // Runs on the FIRST loaded file's already-decoded samples (the ingest
  // decodeAudioData path — never a second decode). Each heavy stage yields to
  // the event loop so the spinner paints and the page stays responsive; the
  // FFT window loop yields every 128 windows inside chromaFromMono.
  const runAnalysis = useCallback(async () => {
    if (!clips.length || analyzingRef.current) return
    const token = ++analysisTokenRef.current
    analyzingRef.current = true
    setAnalyzing(true)
    setError(null)
    setAnalysis(null)
    try {
      await new Promise((r) => setTimeout(r, 20)) // let the spinner paint
      const buffer = clips[0].buffer
      const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0))
      // tempo: mono middle excerpt → onset envelope → folded autocorrelation
      const bpmSpan = monoMiddle(buffer, BPM_EXCERPT_S)
      const { env, fps, peak } = onsetEnvelope(bpmSpan.data, buffer.sampleRate)
      if (peak < 1e-9) throw new Error('This audio looks silent — there is nothing to measure.')
      await yieldToUi()
      const bpmEst = estimateBpm(env, fps)
      if (bpmEst.bpm <= 0) {
        throw new Error('This file is too short for a tempo estimate — it needs at least a few seconds of audio.')
      }
      await yieldToUi()
      // key: mono middle excerpt → FFT chroma → Krumhansl–Kessler profiles
      const { chroma, seconds: keySeconds } = await chromaFromMono(bpmSpan.data, buffer.sampleRate, yieldToUi)
      if (chroma.every((v) => v === 0)) {
        throw new Error('This audio looks silent — there is nothing to measure.')
      }
      const keyEst = estimateKey(chroma)
      if (token !== analysisTokenRef.current) return // a file change superseded this run
      setAnalysis({
        bpm: bpmEst.bpm,
        bpmConfidence: bpmEst.confidence,
        bpmSeconds: bpmSpan.seconds,
        key: keyEst.best,
        keyAlternates: keyEst.alternates,
        keySeconds,
      })
    } catch (err) {
      if (token === analysisTokenRef.current) {
        setError(err instanceof Error ? err.message : 'Analysis failed in this browser.')
      }
    } finally {
      analyzingRef.current = false
      setAnalyzing(false)
    }
  }, [clips])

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
                if (resultUrlRef.current) {
                  URL.revokeObjectURL(resultUrlRef.current)
                  resultUrlRef.current = null
                }
                setResultUrl(null)
                builtKeyRef.current = ''
                setClips([])
                setResult(null)
                setAnalysis(null)
                analysisTokenRef.current++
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
              was; pitch & key and karaoke route through the ffmpeg engine;
              tempo & key is read-only Web Audio analysis */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex w-fit flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Audio mode">
              <button
                type="button"
                aria-pressed={toolMode === 'trim'}
                data-testid="audio-mode-trim"
                onClick={() => set({ toolMode: 'trim' })}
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
                onClick={() => set({ toolMode: 'pitch' })}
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
                onClick={() => set({ toolMode: 'karaoke' })}
                className={
                  toolMode === 'karaoke'
                    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                <Mic className="size-3.5" aria-hidden="true" />
                Karaoke
              </button>
              <button
                type="button"
                aria-pressed={toolMode === 'analyze'}
                data-testid="audio-mode-analyze"
                onClick={() => set({ toolMode: 'analyze' })}
                className={
                  toolMode === 'analyze'
                    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                <Activity className="size-3.5" aria-hidden="true" />
                Tempo & key
              </button>
            </div>
            {(toolMode === 'pitch' || toolMode === 'karaoke') && (
              <span className="text-xs text-muted-foreground">
                Runs on the ffmpeg engine — first use fetches it once (~32 MB) from this site, then it is cached on this device.
              </span>
            )}
            {toolMode === 'analyze' && (
              <span className="text-xs text-muted-foreground">
                Runs on this device with Web Audio only — no ffmpeg, nothing uploaded.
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
                onValueChange={(v) => set({ semitones: v[0] ?? 0 })}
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
                onValueChange={(v) => set({ vocalReduce: v[0] ?? 50 })}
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

          {toolMode === 'analyze' && (
            <div className="mt-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button onClick={runAnalysis} disabled={analyzing} data-testid="audio-analyze-run">
                  {analyzing ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Activity className="size-4" aria-hidden="true" />
                  )}
                  {analyzing ? 'Analyzing…' : 'Analyze'}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {clips.length > 1
                    ? `Reads ${clips[0].name} — the first loaded file, not the merge — up to two minutes from the middle for tempo and up to one minute for key.`
                    : `Reads up to two minutes from the middle of ${clips[0].name} for tempo, up to one minute for key.`}
                </span>
              </div>
              <div aria-live="polite" data-testid="audio-analysis-result">
                {analyzing && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    Measuring tempo and key on this device…
                  </p>
                )}
                {analysis && (
                  <div className="mt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border bg-card p-3" data-testid="audio-bpm-card">
                        <p className="text-xs font-medium text-muted-foreground">Tempo (BPM)</p>
                        <p className="mt-1 font-mono text-2xl text-foreground" data-testid="audio-bpm-value">
                          {analysis.bpm.toFixed(1)} BPM
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {BPM_CONF_TEXT[analysis.bpmConfidence]} · read {fmtTime(analysis.bpmSeconds)} from the middle
                        </p>
                      </div>
                      <div className="rounded-lg border bg-card p-3" data-testid="audio-key-card">
                        <p className="text-xs font-medium text-muted-foreground">Key</p>
                        <p className="mt-1 font-mono text-2xl text-foreground" data-testid="audio-key-value">
                          {analysis.key}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Best of 24 major/minor matches · read {fmtTime(analysis.keySeconds)} from the middle
                        </p>
                        {analysis.keyAlternates.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                            {analysis.keyAlternates.map((alt) => (
                              <li key={alt.label}>
                                {alt.label} — {alt.pct}% match
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Tempo: an estimate from the audio itself — half- and double-time confusions are common in dance music. Key: a
                      statistical estimate — no metadata is read; closely related keys (relative major/minor) can score near each other.
                    </p>
                  </div>
                )}
              </div>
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
                ? toolMode === 'trim' || toolMode === 'analyze' || (toolMode === 'pitch' && semitones === 0)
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
                value={startText}
                onChange={(e) => setStartText(e.target.value)}
                onBlur={commitSelStart}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitSelStart()
                }}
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
                value={endText}
                onChange={(e) => setEndText(e.target.value)}
                onBlur={commitSelEnd}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitSelEnd()
                }}
              />
            </label>
            {toolMode === 'trim' && (
              <label className="text-xs font-medium text-muted-foreground">
                Speed ({speed}×, pitch shifts)
                <select
                  className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  value={speed}
                  onChange={(e) => set({ speed: Number(e.target.value) })}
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
                onChange={(e) => set({ normMode: e.target.value as AudioSettings['normMode'] })}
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
                onChange={(e) => set({ targetDb: Number(e.target.value) })}
                aria-valuetext={`${targetDb} dBFS`}
              />
            </label>
          )}

          {/* quality presets — one click sets format, bitrate and channels
              together; names describe the output size/quality, nothing else */}
          <div className="mt-3">
            <span className="text-xs font-medium text-muted-foreground">Quality preset — sets format, bitrate and channels together</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Quality preset" data-testid="audio-qpreset">
              {AUDIO_QPRESETS.map((p) => {
                const active = format === p.format && mp3Kbps === p.mp3Kbps && mono === p.mono
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => set({ format: p.format, mp3Kbps: p.mp3Kbps, mono: p.mono })}
                    data-testid={`audio-qpreset-${p.id}`}
                    className={cn(
                      'min-h-11 rounded-md border px-4 text-sm font-medium transition-colors',
                      active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
            <label className="text-xs font-medium text-muted-foreground">
              Fade in (s)
              <Input
                type="number"
                className="mt-1 h-9"
                step={0.1}
                min={0}
                value={fadeIn}
                onChange={(e) => set({ fadeIn: Math.max(0, Number(e.target.value)) })}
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
                onChange={(e) => set({ fadeOut: Math.max(0, Number(e.target.value)) })}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Format
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={format}
                onChange={(e) => set({ format: e.target.value as AudioSettings['format'] })}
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
                  onChange={(e) => set({ mp3Kbps: Number(e.target.value) })}
                >
                  {[96, 128, 192, 320].map((v) => (
                    <option key={v} value={v}>
                      {v} kbps
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-xs font-medium text-muted-foreground">
              Channels
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={mono ? 'mono' : 'keep'}
                onChange={(e) => set({ mono: e.target.value === 'mono' })}
              >
                <option value="keep">Keep source</option>
                <option value="mono">Mono downmix</option>
              </select>
            </label>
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
            <div role="status" className="mt-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <p className="flex items-center gap-2">
                <Waves className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Ready: {result.name} — {result.seconds.toFixed(1)} s ·{' '}
                  {(result.sampleRate / 1000).toFixed(1)} kHz ·{' '}
                  {result.channels === 1 ? 'mono' : 'stereo'} · {formatBytes(result.blob.size)}
                  {result.note && <span className="text-muted-foreground"> — {result.note}</span>}
                </span>
              </p>
              {/* proof: the rendered blob itself, playable before the download
                  click — what you hear here is the file the download button
                  hands over */}
              {resultUrl && (
                <div className="mt-2">
                  <audio
                    controls
                    src={resultUrl}
                    className="w-full"
                    aria-label="Play the rendered result"
                    data-testid="audio-result-playback"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    This player decodes the rendered file itself — hear it before you download it.
                  </p>
                </div>
              )}
            </div>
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

      <PrivacyStrip detail="Your settings stay in this browser (sow-audio-settings-v1); your audio never does." />
    </div>
  )
}
