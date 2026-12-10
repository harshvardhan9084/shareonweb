'use client'

// ffmpeg-client — the shared ffmpeg.wasm client for the video tool family (Q2).
//
// Extracted from video-studio-tool.tsx so every video tool shares ONE engine
// singleton, ONE honest progress sink, ONE memory cap and ONE cancel path.
// The engine (~32 MB) self-hosts from /ffmpeg and loads on first use; after
// that the browser cache serves it. Files never leave the tab — decoding,
// re-encoding and remuxing run on the user's CPU inside this tab.
//
// Single-thread build, no SharedArrayBuffer requirement.

/* ------------------------------ engine types ------------------------------ */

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

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'working' | 'error'

/* --------------------------- engine singleton ----------------------------- */

let enginePromise: Promise<FFmpegInstance> | null = null
let progressSink: ((p: number) => void) | null = null
let activeRunner: FFmpegInstance | null = null
let cancelledFlag = false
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

/** Load (or reuse) the shared engine. A failed load resets the singleton so
 *  the next call tries again instead of returning the same rejection. */
export async function getEngine(): Promise<FFmpegInstance> {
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
  try {
    return await enginePromise
  } catch (e) {
    // A failed load must not poison the singleton — allow a retry.
    enginePromise = null
    throw e
  }
}

/* ------------------------------ cancel path ------------------------------- */

/** Cancel the running job. The wasm execution is terminated and the engine
 *  singleton is dropped, so the next run reloads it from cache (a second or
 *  two). Returns true when there was actually something to cancel. */
export function cancelFfmpeg(): boolean {
  if (!activeRunner) return false
  cancelledFlag = true
  try {
    activeRunner.terminate()
  } catch {
    /* terminating a dying job is best-effort */
  }
  activeRunner = null
  enginePromise = null
  progressSink = null
  return true
}

/** Read-and-clear the cancel flag: a run's catch block calls this to decide
 *  whether the failure was a user cancel (honest "canceled" message) or a
 *  real error. */
export function consumeCancelled(): boolean {
  const was = cancelledFlag
  cancelledFlag = false
  return was
}

/* --------------------------------- run ------------------------------------ */

export interface FfmpegInput {
  /** MEMFS file name, e.g. 'input.mp4', 'list.txt', 'wm.png'. */
  name: string
  bytes: Uint8Array
}

export interface RunFfmpegOptions {
  /** Every MEMFS input the args vector references (media, lists, overlays). */
  files: FfmpegInput[]
  /** The complete argument vector, including the output file name. */
  args: string[]
  /** The output file name inside MEMFS (also the cleanup list's tail). */
  outputName: string
  /** MIME type of the produced blob, e.g. 'video/mp4', 'audio/mpeg'. */
  mime: string
  onProgress?: (p: number) => void
}

export interface FfmpegResult {
  blob: Blob
  bytes: number
}

/** Write the inputs into MEMFS, exec ffmpeg, read the output back out and
 *  clean the workspace up (best-effort) no matter how the run ends. */
export async function runFfmpeg(opts: RunFfmpegOptions): Promise<FfmpegResult> {
  const ff = await getEngine()
  activeRunner = ff
  try {
    for (const f of opts.files) {
      await ff.writeFile(f.name, f.bytes)
    }
    progressSink = opts.onProgress ?? null
    const code = await ff.exec(opts.args)
    if (code !== 0) {
      throw new Error(logTail.slice(-4).join(' · ') || `ffmpeg exited with code ${code}`)
    }
    const out = await ff.readFile(opts.outputName)
    const bytes = typeof out === 'string' ? new TextEncoder().encode(out) : out
    return {
      blob: new Blob([bytes.buffer as ArrayBuffer], { type: opts.mime }),
      bytes: bytes.length,
    }
  } finally {
    progressSink = null
    activeRunner = null
    void (async () => {
      const names = [...opts.files.map((f) => f.name), opts.outputName]
      for (const n of names) {
        try {
          await ff.deleteFile(n)
        } catch {
          /* cleanup best-effort */
        }
      }
    })()
  }
}

/* ------------------------------- helpers ---------------------------------- */

/** A job holds the video in memory three times over: the File object, the
 *  Uint8Array copied out of it, and ffmpeg's own copy in the wasm heap
 *  (MEMFS). Past this the tab is more likely to die than to finish. */
export const MAX_INPUT_BYTES = 300 * 1024 ** 2

export const MAX_INPUT_LINE =
  'this page caps at 300 MB per video, because the job holds the file in memory three times over: the File, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap. Desktop ffmpeg handles anything bigger.'

export function inputName(file: File): string {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase().match(/^[a-z0-9]{1,5}$/)?.[0]
  return `input.${ext ?? 'mp4'}`
}

export function clampTime(v: number, max: number): number {
  if (!Number.isFinite(v) || v < 0) return 0
  return Math.min(v, Math.max(0, max))
}

/** mm:ss.cs timestamp used across the video family's honest readouts. */
export function formatTimestamp(v: number): string {
  const m = Math.floor(v / 60)
  const s = Math.floor(v % 60)
  const cs = Math.floor((v * 100) % 100)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

export function assertSize(file: File): void {
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`That video is ${file.size} bytes — ${MAX_INPUT_LINE}`)
  }
}
