'use client'

// Device Check Studio — camera and microphone checks with honest readouts,
// plus a device info card for support tickets. There is no MediaRecorder on
// this page (nothing is recorded) and every stream stops when its panel
// closes. Permissions are requested only when you press a Start button.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Copy, Mic, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// Ranges the browser reports for a video track. Chromium fills width/height/
// frameRate with {min, max, step}; Firefox and Safari may return nothing.
interface RangeCaps {
  min?: number
  max?: number
  step?: number
}
interface CamCapabilities {
  width?: RangeCaps
  height?: RangeCaps
  frameRate?: RangeCaps
}

const COMMON_MODES: Array<{ w: number; h: number }> = [
  { w: 640, h: 480 },
  { w: 1280, h: 720 },
  { w: 1920, h: 1080 },
  { w: 2560, h: 1440 },
]

const MIC_SEGMENTS = 20

// A mode counts as supported when it sits inside the reported ranges; a
// missing range cannot rule anything out.
const inRange = (r: RangeCaps | undefined, v: number): boolean =>
  !r || ((r.min === undefined || v >= r.min) && (r.max === undefined || v <= r.max))

const rangeLabel = (r: RangeCaps | undefined): string => {
  if (!r || r.min === undefined || r.max === undefined) return 'not reported'
  const step = r.step !== undefined && r.step > 1 ? ` step ${r.step}` : ''
  return `${r.min}–${r.max}${step}`
}

// Meter segment bands: green through ~70%, amber to ~90%, red near clipping.
const segmentBand = (i: number): string =>
  i < 14 ? 'bg-emerald-500' : i < 18 ? 'bg-amber-500' : 'bg-destructive'

interface CamState {
  running: boolean
  error: string
  settings: { width?: number; height?: number; frameRate?: number; aspectRatio?: number } | null
  capabilities: CamCapabilities | null
  measuredFps: number | null
  devices: Array<{ label: string; id: string }>
  activeId: string
}
interface MicState {
  running: boolean
  error: string
  level: number // 0..1 RMS
  peak: number
  sampleRate: number | null
}

// One Space-bar contract for both panels, spelled out identically in each
// hint line so the copy can never lie about what the key will do:
//   • nothing running → Space starts the camera test
//   • camera running  → Space stops the camera
//   • mic running     → Space stops the mic
//   • both running    → Space stops both (the hardware lights go out)
const SPACE_HINT =
  'Keyboard: Space starts the camera test when nothing is running, and stops whichever tests are running — one or both.'

export function DeviceTestTool() {
  const [cam, setCam] = useState<CamState>({ running: false, error: '', settings: null, capabilities: null, measuredFps: null, devices: [], activeId: '' })
  const [mic, setMic] = useState<MicState>({ running: false, error: '', level: 0, peak: 0, sampleRate: null })
  const [copied, setCopied] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const camStream = useRef<MediaStream | null>(null)
  const micStream = useRef<MediaStream | null>(null)
  const audioCtx = useRef<AudioContext | null>(null)
  const rafId = useRef(0)
  const meterRaf = useRef(0)
  // The permission prompt is awaited: cleanup can fire before it resolves, and
  // the continuation must not attach a stream to a dead panel.
  const aliveRef = useRef(true)
  useEffect(() => () => { aliveRef.current = false }, [])

  const stopCam = useCallback(() => {
    cancelAnimationFrame(rafId.current)
    camStream.current?.getTracks().forEach((t) => t.stop())
    camStream.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCam((c) => ({ ...c, running: false, capabilities: null, measuredFps: null }))
  }, [])

  const stopMic = useCallback(() => {
    cancelAnimationFrame(meterRaf.current)
    micStream.current?.getTracks().forEach((t) => t.stop())
    micStream.current = null
    void audioCtx.current?.close().catch(() => {})
    audioCtx.current = null
    setMic((m) => ({ ...m, running: false, level: 0, peak: 0 }))
  }, [])

  // The Space handler reads the running flags through refs so a single
  // window-level listener never sees a stale closure mid-stream.
  const camRunningRef = useRef(false)
  const micRunningRef = useRef(false)
  useEffect(() => {
    camRunningRef.current = cam.running
  }, [cam.running])
  useEffect(() => {
    micRunningRef.current = mic.running
  }, [mic.running])

  useEffect(() => {
    return () => {
      // Unmount: stop everything so the hardware light goes out.
      cancelAnimationFrame(rafId.current)
      cancelAnimationFrame(meterRaf.current)
      camStream.current?.getTracks().forEach((t) => t.stop())
      micStream.current?.getTracks().forEach((t) => t.stop())
      void audioCtx.current?.close().catch(() => {})
    }
  }, [])

  const startCam = async (deviceId?: string) => {
    stopCam()
    setCam((c) => ({ ...c, error: '' }))
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      camStream.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      const track = stream.getVideoTracks()[0]
      const settings = track.getSettings()
      // Chromium exposes width/height/frameRate ranges here; Firefox and
      // Safari may return undefined — the panel falls back to live settings.
      const caps = track.getCapabilities?.() as CamCapabilities | undefined
      // enumerate all cameras now that permission exists
      const all = await navigator.mediaDevices.enumerateDevices()
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const cams = all.filter((d) => d.kind === 'videoinput')
      setCam({
        running: true,
        error: '',
        settings: { width: settings.width, height: settings.height, frameRate: settings.frameRate, aspectRatio: settings.aspectRatio },
        capabilities: caps ?? null,
        measuredFps: null,
        devices: cams.map((d) => ({ label: d.label || 'Camera', id: d.deviceId })),
        activeId: settings.deviceId ?? deviceId ?? '',
      })
      // measure real FPS over ~2 seconds of rAF while the video paints
      let frames = 0
      let last = performance.now()
      const count = () => {
        frames++
        const now = performance.now()
        if (now - last >= 2000) {
          const fps = Math.round((frames * 1000) / (now - last))
          setCam((c) => (c.running ? { ...c, measuredFps: fps } : c))
          return
        }
        rafId.current = requestAnimationFrame(count)
      }
      rafId.current = requestAnimationFrame(count)
    } catch (e) {
      const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
      const none = e instanceof DOMException && e.name === 'NotFoundError'
      // Full teardown before reporting: once getUserMedia succeeded, the stream
      // is already in its ref, so a failure here would otherwise leave the
      // camera hot while the UI shows a stopped panel with no Stop control.
      stopCam()
      setCam((c) => ({
        ...c,
        running: false,
        error: denied
          ? 'Permission denied. Click the lock/camera icon in the address bar, allow camera for this site, and press Start again.'
          : none
            ? 'No camera was found on this device.'
            : e instanceof Error ? e.message : 'The camera could not be started.',
      }))
    }
  }

  const startMic = async () => {
    stopMic()
    setMic((m) => ({ ...m, error: '' }))
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      micStream.current = stream
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      audioCtx.current = ctx
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      let peak = 0
      setMic((m) => ({ ...m, running: true, sampleRate: ctx.sampleRate }))
      const meter = () => {
        analyser.getFloatTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        const rms = Math.sqrt(sum / buf.length)
        peak = Math.max(peak, Math.min(1, rms * 3))
        setMic((m) => ({ ...m, level: Math.min(1, rms * 3), peak }))
        meterRaf.current = requestAnimationFrame(meter)
      }
      meterRaf.current = requestAnimationFrame(meter)
    } catch (e) {
      const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
      // Full teardown before reporting: the stream and context are already in
      // their refs after getUserMedia succeeded, so a failure here would
      // otherwise leave the mic hot while the UI shows a stopped panel with
      // no Stop control.
      stopMic()
      setMic((m) => ({
        ...m,
        running: false,
        error: denied
          ? 'Permission denied. Click the lock/microphone icon in the address bar, allow microphone for this site, and press Start again.'
          : e instanceof Error ? e.message : 'The microphone could not be started.',
      }))
    }
  }

  // Space toggles start/stop, webcamtests.com style. Guards copied from the
  // house pattern (color tool): never while typing, never with modifiers,
  // never on key auto-repeat; preventDefault keeps the page from scrolling.
  // When focus sits on a Start/Stop button, preventDefault also cancels the
  // button's own Space activation, so the toggle happens exactly once.
  const toggleFromSpace = useCallback(() => {
    if (camRunningRef.current && micRunningRef.current) {
      stopCam()
      stopMic()
    } else if (camRunningRef.current) {
      stopCam()
    } else if (micRunningRef.current) {
      stopMic()
    } else {
      // Nothing runs: Space starts the camera test. It never fires two
      // permission prompts at once by starting both panels blind.
      void startCam()
    }
    // startCam is intentionally omitted: it closes only over refs and state
    // setters, so the first-render instance is already correct, and it is
    // re-created every render — adding it would churn the keydown listener.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startCam is unstable-by-design; the first-render instance only closes over refs and setters
  }, [stopCam, stopMic])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return
      e.preventDefault()
      toggleFromSpace()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleFromSpace])

  // Browser-only readout: every value here comes from window/navigator, so
  // it is gathered after mount — server rendering would crash on `screen`.
  const [info, setInfo] = useState<Array<[string, string]>>([])
  useEffect(() => {
    setInfo([
      ['Screen', `${screen.width} × ${screen.height} px`],
      ['Window', `${window.innerWidth} × ${window.innerHeight} px`],
      ['Pixel ratio', `${window.devicePixelRatio}×`],
      ['CPU cores', String(navigator.hardwareConcurrency ?? 'unknown')],
      ['Device memory', (navigator as unknown as { deviceMemory?: number }).deviceMemory ? `≥ ${(navigator as unknown as { deviceMemory: number }).deviceMemory} GB` : 'not reported'],
      ['Touch', 'ontouchstart' in window || navigator.maxTouchPoints > 0 ? `yes (${navigator.maxTouchPoints} points)` : 'no'],
      ['Languages', navigator.languages?.join(', ') || navigator.language || 'unknown'],
      ['Time zone', Intl.DateTimeFormat().resolvedOptions().timeZone],
      ['Platform', navigator.userAgent],
      ['Online', navigator.onLine ? 'yes' : 'no'],
      ['Cookies', navigator.cookieEnabled ? 'enabled' : 'disabled'],
      ['Secure context', window.isSecureContext ? 'yes (https or localhost)' : 'no — some APIs (camera, mic) will refuse'],
    ])
  }, [])

  const copyInfo = async () => {
    try {
      await navigator.clipboard.writeText(info.map(([k, v]) => `${k}: ${v}`).join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* manual selection still possible */
    }
  }

  // 20-segment VU meter: how many blocks the current level lights, and
  // which block carries the held-peak tick (none at 0).
  const litSegments = Math.round(Math.min(1, Math.max(0, mic.level)) * MIC_SEGMENTS)
  const peakSegment = Math.min(MIC_SEGMENTS - 1, Math.round(Math.min(1, Math.max(0, mic.peak)) * MIC_SEGMENTS) - 1)

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* -------------------------------------------------- camera panel */}
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Camera className="size-4 text-primary" aria-hidden="true" /> Camera test
            </h2>
            {cam.running ? (
              <Button type="button" variant="outline" size="sm" onClick={stopCam}>
                <Square className="size-3.5" aria-hidden="true" /> Stop
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => startCam()}>
                Start camera test
              </Button>
            )}
          </div>

          <div className="mt-3 overflow-hidden rounded-lg border bg-muted/30">
            {cam.running ? (
              <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full object-cover" />
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 text-center">
                <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  {cam.error ? cam.error : 'Press Start camera test — the browser will ask for permission. Nothing is recorded.'}
                </p>
              </div>
            )}
          </div>

          {cam.running && (
            <>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border bg-background px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Track resolution</dt>
                  <dd className="mt-0.5 font-mono">{cam.settings?.width ?? '?'} × {cam.settings?.height ?? '?'}</dd>
                </div>
                <div className="rounded-lg border bg-background px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Track frame rate</dt>
                  <dd className="mt-0.5 font-mono">{cam.settings?.frameRate ? `${Math.round(cam.settings.frameRate)} fps` : '?'}</dd>
                </div>
                <div className="rounded-lg border bg-background px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Measured FPS (2 s)</dt>
                  <dd className="mt-0.5 font-mono">{cam.measuredFps === null ? 'measuring…' : `${cam.measuredFps} fps`}</dd>
                </div>
                <div className="rounded-lg border bg-background px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Aspect</dt>
                  <dd className="mt-0.5 font-mono">{cam.settings?.aspectRatio ? (Math.round(cam.settings.aspectRatio * 100) / 100).toFixed(2) : '?'}</dd>
                </div>
              </dl>
              <div data-testid="cam-capabilities" className="mt-3 rounded-lg border bg-background px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">Supported modes</p>
                {cam.capabilities ? (
                  <>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Width</p>
                        <p className="font-mono">{rangeLabel(cam.capabilities.width)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Height</p>
                        <p className="font-mono">{rangeLabel(cam.capabilities.height)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Frame rate</p>
                        <p className="font-mono">{rangeLabel(cam.capabilities.frameRate)}</p>
                      </div>
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Common modes checked against the reported ranges">
                      {COMMON_MODES.map((m) => {
                        const ok = inRange(cam.capabilities?.width, m.w) && inRange(cam.capabilities?.height, m.h)
                        return (
                          <li
                            key={`${m.w}x${m.h}`}
                            className={cn(
                              'rounded-md border px-2 py-1 text-xs',
                              ok
                                ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                                : 'border-border bg-muted/50 text-muted-foreground',
                            )}
                          >
                            <span className="font-mono">{m.w}×{m.h}</span> · {ok ? 'supported' : 'out of range'}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    This browser does not expose the camera&apos;s capability list — showing live settings instead.
                  </p>
                )}
              </div>
              {cam.devices.length > 1 && (
                <div className="mt-3 space-y-1.5">
                  <label htmlFor="dt-cam" className="text-xs font-medium text-muted-foreground">Switch camera</label>
                  <select
                    id="dt-cam"
                    value={cam.activeId}
                    onChange={(e) => startCam(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    {cam.devices.map((d) => (
                      <option key={d.id} value={d.id}>{d.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
          {cam.error && <p className="mt-3 text-sm text-destructive" role="alert">{cam.error}</p>}
          <p data-testid="cam-space-hint" className="mt-3 text-xs text-muted-foreground">
            <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Space</kbd>{' '}
            {SPACE_HINT}
          </p>
        </div>

        {/* ----------------------------------------------------- mic panel */}
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Mic className="size-4 text-primary" aria-hidden="true" /> Microphone test
            </h2>
            {mic.running ? (
              <Button type="button" variant="outline" size="sm" onClick={stopMic}>
                <Square className="size-3.5" aria-hidden="true" /> Stop
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={startMic}>
                Start microphone test
              </Button>
            )}
          </div>

          <div className="mt-3 rounded-lg border bg-background p-4">
            {mic.running ? (
              <>
                <p className="text-sm text-muted-foreground">Speak normally — the segments track your voice level.</p>
                <div
                  data-testid="mic-segments"
                  role="meter"
                  aria-label="Microphone level"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(mic.level * 100)}
                  className="mt-3 flex h-4 w-full gap-0.5"
                >
                  {Array.from({ length: MIC_SEGMENTS }, (_, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex-1 rounded-[2px]',
                        i < litSegments ? segmentBand(i) : i === peakSegment ? 'bg-foreground/70' : 'bg-muted',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Green below 70% · amber to 90% · red above — the grey block marks the held peak.
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Level (RMS)</dt>
                    <dd className="font-mono">{Math.round(mic.level * 100)}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Peak held</dt>
                    <dd className="font-mono">{Math.round(mic.peak * 100)}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Sample rate</dt>
                    <dd className="font-mono">{mic.sampleRate ? `${(mic.sampleRate / 1000).toFixed(1)} kHz` : '?'}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {mic.error ? mic.error : 'Press Start microphone test — the browser will ask for permission. Nothing is recorded.'}
              </p>
            )}
          </div>
          {mic.error && mic.running && <p className="mt-3 text-sm text-destructive" role="alert">{mic.error}</p>}
          <p data-testid="mic-space-hint" className="mt-3 text-xs text-muted-foreground">
            <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Space</kbd>{' '}
            {SPACE_HINT}
          </p>
        </div>
      </div>

      {/* ------------------------------------------------- device info card */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">This device, for the support ticket</h2>
          <Button type="button" variant="outline" size="sm" onClick={copyInfo}>
            <Copy className="size-3.5" aria-hidden="true" /> {copied ? 'Copied' : 'Copy all'}
          </Button>
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {info.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-border/60 py-1 last:border-0">
              <dt className="shrink-0 text-muted-foreground">{k}</dt>
              <dd className={cn('truncate text-right font-mono text-xs leading-5', k === 'Platform' && 'max-w-[28ch] sm:max-w-[36ch]')} title={v}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <PrivacyStrip detail="This page contains no recording code — there is no MediaRecorder anywhere — and it never sends a byte: camera and mic streams exist only inside this tab and stop the moment you press Stop or close the page." />
      </div>
    </div>
  )
}
