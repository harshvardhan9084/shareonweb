'use client'

// Screen & Mic Recorder — the browser's own capture and MediaRecorder, wired
// to an honest local lifecycle: pick a surface, optionally count down 3-2-1,
// record with pause/resume, see the live input level on a 20-segment meter
// and a small self-view of the capture, stop, keep or discard the WebM.
// Nothing is ever uploaded; there is no upload code on this page.

import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleDot, Download, Mic, Monitor, Pause, Play, Square, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'

type Phase = 'idle' | 'recording' | 'paused' | 'done'
type Surface = 'screen' | 'mic'
type VideoQuality = 'standard' | 'high'

const METER_SEGMENTS = 20
// Meter segment bands: green through ~70%, amber to ~90%, red near clipping
// — the same calibration as the device-test tool's microphone meter.
const meterBand = (i: number): string =>
  i < 14 ? 'bg-emerald-500' : i < 18 ? 'bg-amber-500' : 'bg-destructive'

const COUNTDOWN_STEPS = 3
// Bitrates handed to MediaRecorder as hints — the browser adapts the encoding
// to the surface it actually captures, so these shape file size more than
// they command quality.
const VIDEO_BITRATES: Record<VideoQuality, number> = { standard: 2_500_000, high: 8_000_000 }
const AUDIO_BITRATE = 128_000

/** Pick the best recorder mime the browser actually supports. */
function pickMime(withVideo: boolean): string {
  const candidates = withVideo
    ? [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ]
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m
  }
  return ''
}

function fmtClock(s: number): string {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s - m * 60)
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function RecorderTool() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [surface, setSurface] = useState<Surface>('screen')
  const [mixMic, setMixMic] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<{ blob: Blob; seconds: number; mime: string; withVideo: boolean } | null>(null)
  // Two-step discard: the take is the only copy of the recording, so the
  // first click only arms the confirm; a second click — or "Keep it", or
  // ~4 s of silence — decides.
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const discardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // session-only setup options — a recorder page keeps no history, so none of
  // these persist across visits
  const [countdownEnabled, setCountdownEnabled] = useState(true)
  const [showPreview, setShowPreview] = useState(true)
  const [quality, setQuality] = useState<VideoQuality>('standard')
  // 3-2-1 countdown: null unless one is running, then the second on screen
  const [countdown, setCountdown] = useState<number | null>(null)
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // live input level — AnalyserNode over the capture's audio track, mirrored
  // from the device-test tool's mic meter (read-only reference there)
  const [meter, setMeter] = useState<{ level: number; peak: number }>({ level: 0, peak: 0 })
  const [meterNote, setMeterNote] = useState<string | null>(null)
  const meterRafRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const recorderRef = useRef<MediaRecorder | null>(null)
  // startRecording is rebuilt whenever the setup options change, and the
  // countdown timer fires it later — reach the newest closure through a ref
  const startRecordingRef = useRef<(() => Promise<void>) | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const videoRef = useRef<HTMLVideoElement>(null)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // elapsed is read inside the onstop closure, so keep a ref in sync
  const elapsedRef = useRef(0)
  // Liveness for the async start flow: cleanup can fire while the browser's
  // capture picker is still open, and the continuation must not assign the
  // stream or start recording on a dead tree.
  const aliveRef = useRef(true)
  useEffect(() => () => { aliveRef.current = false }, [])

  // timer only counts recorded time — pause stops the clock
  useEffect(() => {
    if (phase === 'recording') {
      tickRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
    } else if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [phase])

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    // metering rides on the stream, so it stops with it
    if (meterRafRef.current != null) {
      cancelAnimationFrame(meterRafRef.current)
      meterRafRef.current = null
    }
    void audioCtxRef.current?.close().catch(() => undefined)
    audioCtxRef.current = null
    setMeter({ level: 0, peak: 0 })
  }, [])

  /** Start the RMS level meter over a capture that actually has audio. */
  const startMetering = useCallback((stream: MediaStream) => {
    if (!stream.getAudioTracks().length) {
      setMeterNote('This capture has no audio track (screen-only) — the meter has nothing to read.')
      return
    }
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      audioCtxRef.current = ctx
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      setMeterNote(null)
      const tick = () => {
        analyser.getFloatTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        const level = Math.min(1, Math.sqrt(sum / buf.length) * 3)
        setMeter((m) => ({ level, peak: Math.max(m.peak, level) }))
        meterRafRef.current = requestAnimationFrame(tick)
      }
      meterRafRef.current = requestAnimationFrame(tick)
    } catch {
      setMeterNote('This browser would not open an audio analyser for the input — the recording itself is unaffected.')
    }
  }, [])

  const startRecording = useCallback(async () => {
    setError(null)
    setNotice(null)
    setResult(null)
    setElapsed(0)
    chunksRef.current = []
    const withVideo = surface === 'screen'
    try {
      let stream: MediaStream
      if (surface === 'screen') {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('This browser does not support screen capture.')
        }
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 30 },
          audio: false,
        })
        if (!aliveRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        if (mixMic && navigator.mediaDevices?.getUserMedia) {
          try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
            if (!aliveRef.current) {
              mic.getTracks().forEach((t) => t.stop())
              stream.getTracks().forEach((t) => t.stop())
              return
            }
            for (const track of mic.getAudioTracks()) stream.addTrack(track)
          } catch {
            setNotice('Microphone permission was refused — recording continues with screen only.')
          }
        }
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (!aliveRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
      }
      streamRef.current = stream
      startMetering(stream)
      // the self-view preview attaches itself from streamRef once this take
      // renders (see the preview effect below)

      // if the user ends sharing from the browser UI, stop the take gracefully
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorderRef.current?.state === 'recording' || recorderRef.current?.state === 'paused') {
          recorderRef.current.stop()
        }
      })

      const mime = pickMime(withVideo)
      const rec = mime
        ? new MediaRecorder(stream, {
            mimeType: mime,
            videoBitsPerSecond: withVideo ? VIDEO_BITRATES[quality] : undefined,
            audioBitsPerSecond: AUDIO_BITRATE,
          })
        : new MediaRecorder(stream)
      recorderRef.current = rec
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      rec.onstop = () => {
        const type = rec.mimeType || (withVideo ? 'video/webm' : 'audio/webm')
        const blob = new Blob(chunksRef.current, { type })
        stopTracks()
        if (blob.size > 0) {
          setResult({ blob, seconds: elapsedRef.current, mime: type, withVideo })
          setPhase('done')
        } else {
          setError('The take came back empty — nothing was captured.')
          setPhase('idle')
        }
      }
      rec.start(1000)
      elapsedRef.current = 0
      setPhase('recording')
    } catch (err) {
      stopTracks()
      const e = err as DOMException
      if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
        setError(
          surface === 'screen'
            ? 'Screen capture permission was refused (or the chooser was cancelled). Nothing was recorded — pick a surface and try again.'
            : 'Microphone permission was refused. Nothing was recorded — grant access and try again.',
        )
      } else if (e?.name === 'NotFoundError') {
        setError('No capture surface or microphone was found on this device.')
      } else {
        setError(e?.message || 'The recorder could not start in this browser.')
      }
      setPhase('idle')
    }
  }, [surface, mixMic, quality, stopTracks, startMetering])

  // keep the ref in sync with the visible timer
  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])

  // the countdown fires startRecording from a timer, so it must reach the
  // closure built from the current setup options, never a stale one
  useEffect(() => {
    startRecordingRef.current = startRecording
  }, [startRecording])

  // self-view preview: (re)attach the capture whenever the small preview is or
  // becomes visible mid-take — flipping the switch on while recording lights
  // it up instead of leaving a dead element behind
  useEffect(() => {
    const v = videoRef.current
    const stream = streamRef.current
    if (!v || !stream) return
    if (!showPreview || (phase !== 'recording' && phase !== 'paused')) return
    if (v.srcObject !== stream) v.srcObject = stream
    v.muted = true
    void v.play().catch(() => undefined)
  }, [showPreview, phase])

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
  }, [])

  // 3-2-1 before the capture: the whole count runs before any permission
  // prompt opens, so cancelling it strands no recorder and no tracks
  const beginCountdown = useCallback(() => {
    setError(null)
    setNotice(null)
    setResult(null)
    setElapsed(0)
    chunksRef.current = []
    setConfirmDiscard(false)
    clearCountdownTimer()
    let remaining = COUNTDOWN_STEPS
    setCountdown(remaining)
    countdownTimerRef.current = setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        clearCountdownTimer()
        setCountdown(null)
        void startRecordingRef.current?.()
      } else {
        setCountdown(remaining)
      }
    }, 1000)
  }, [clearCountdownTimer])

  const cancelCountdown = useCallback(() => {
    clearCountdownTimer()
    setCountdown(null)
    // nothing has been captured during the count — stopTracks is a defensive
    // no-op here, kept so a cancel can never outlive a track
    stopTracks()
  }, [clearCountdownTimer, stopTracks])

  const handleRecord = useCallback(() => {
    if (countdownEnabled) beginCountdown()
    else void startRecording()
  }, [countdownEnabled, beginCountdown, startRecording])

  // the armed discard reverts on its own; its timer must not outlive the panel
  // — and a mid-countdown unmount must not leave a timer behind to fire a
  // capture on a dead tree
  useEffect(() => () => {
    if (discardTimerRef.current) clearTimeout(discardTimerRef.current)
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current)
  }, [])

  // unmount mid-capture: stop the recorder, then release every track of the
  // active stream — mirrors how screen-rtc.ts destroy() stops tracks, so
  // navigating away never leaves a camera, mic or screen share hot
  useEffect(() => () => {
    try {
      if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop()
    } catch {
      /* recorder already gone — the track release below still runs */
    } finally {
      stopTracks()
    }
  }, [stopTracks])

  const togglePause = useCallback(() => {
    const rec = recorderRef.current
    if (!rec) return
    if (rec.state === 'recording') {
      rec.pause()
      setPhase('paused')
    } else if (rec.state === 'paused') {
      rec.resume()
      setPhase('recording')
    }
  }, [])

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current
    if (rec && (rec.state === 'recording' || rec.state === 'paused')) rec.stop()
  }, [])

  const reset = useCallback(() => {
    // switching surfaces mid-countdown aborts the count too — a fresh mode
    // must never inherit a timer aimed at the old one
    clearCountdownTimer()
    setCountdown(null)
    setResult(null)
    setError(null)
    setNotice(null)
    setElapsed(0)
    setPhase('idle')
    chunksRef.current = []
    if (discardTimerRef.current) {
      clearTimeout(discardTimerRef.current)
      discardTimerRef.current = null
    }
    setConfirmDiscard(false)
  }, [clearCountdownTimer])

  const armDiscard = useCallback(() => {
    setConfirmDiscard(true)
    if (discardTimerRef.current) clearTimeout(discardTimerRef.current)
    // ~4 s to change your mind, then the button quietly goes back to normal
    discardTimerRef.current = setTimeout(() => setConfirmDiscard(false), 4000)
  }, [])

  const cancelDiscard = useCallback(() => {
    if (discardTimerRef.current) {
      clearTimeout(discardTimerRef.current)
      discardTimerRef.current = null
    }
    setConfirmDiscard(false)
  }, [])

  const ext = 'webm'

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Recording surface">
          <button
            aria-pressed={surface === 'screen'}
            onClick={() => {
              setSurface('screen')
              reset()
            }}
            disabled={phase === 'recording' || phase === 'paused'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary disabled:opacity-50"
          >
            <Monitor className="size-4" aria-hidden="true" /> Screen
          </button>
          <button
            aria-pressed={surface === 'mic'}
            onClick={() => {
              setSurface('mic')
              reset()
            }}
            disabled={phase === 'recording' || phase === 'paused'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary disabled:opacity-50"
          >
            <Mic className="size-4" aria-hidden="true" /> Microphone
          </button>
        </div>

        {/* pre-record setup — narration mix, countdown, self-view, quality */}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {surface === 'screen' && phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={mixMic}
                onCheckedChange={setMixMic}
                aria-label="Mix in microphone (narration)"
                data-testid="recorder-mix-mic"
              />
              Mix in microphone (narration)
            </label>
          )}
          {phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={countdownEnabled}
                onCheckedChange={setCountdownEnabled}
                disabled={countdown !== null}
                aria-label="Countdown before start"
                data-testid="recorder-countdown-toggle"
              />
              Countdown before start
            </label>
          )}
          {surface === 'screen' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={showPreview}
                onCheckedChange={setShowPreview}
                aria-label="Show live preview"
                data-testid="recorder-preview-toggle"
              />
              Show live preview
            </label>
          )}
          {surface === 'screen' && phase !== 'recording' && phase !== 'paused' && (
            <div className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <span>Video quality</span>
              <Select value={quality} onValueChange={(v) => setQuality(v as VideoQuality)}>
                <SelectTrigger
                  aria-label="Video quality"
                  data-testid="recorder-quality"
                  className="data-[size=default]:h-11 w-44"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard (2.5 Mbps)</SelectItem>
                  <SelectItem value="high">High (8 Mbps)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {phase === 'idle' && countdown === null && (
            <Button onClick={handleRecord} className="h-11">
              <CircleDot className="size-4" aria-hidden="true" />
              {surface === 'screen' ? 'Record screen' : 'Record voice'}
            </Button>
          )}
          {phase === 'idle' && countdown !== null && (
            <Button
              variant="outline"
              onClick={cancelCountdown}
              className="h-11"
              data-testid="recorder-cancel-countdown"
            >
              <X className="size-4" aria-hidden="true" />
              Cancel countdown
            </Button>
          )}
          {(phase === 'recording' || phase === 'paused') && (
            <>
              <Button variant="destructive" onClick={stopRecording} data-testid="recorder-stop">
                <Square className="size-4" aria-hidden="true" />
                Stop
              </Button>
              <Button variant="outline" onClick={togglePause} data-testid="recorder-pause">
                {phase === 'recording' ? (
                  <>
                    <Pause className="size-4" aria-hidden="true" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="size-4" aria-hidden="true" /> Resume
                  </>
                )}
              </Button>
              <span
                className="flex items-center gap-2 font-mono text-lg tabular-nums"
                aria-live="polite"
              >
                <span
                  className={`inline-block size-2.5 rounded-full ${phase === 'recording' ? 'animate-pulse bg-destructive' : 'bg-muted-foreground'}`}
                  aria-hidden="true"
                />
                {fmtClock(elapsed)}
                {phase === 'paused' && <span className="font-sans text-sm text-muted-foreground">(paused)</span>}
              </span>
            </>
          )}
        </div>

        {/* live input level — same 20-segment calibration as the device-test mic meter */}
        {(phase === 'recording' || phase === 'paused') && (
          <div className="mt-4" data-testid="recorder-vu">
            <div
              role="meter"
              aria-label="Live input level"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(meter.level * 100)}
              className="flex h-4 w-full gap-0.5"
            >
              {Array.from({ length: METER_SEGMENTS }, (_, i) => {
                const lit = Math.round(Math.min(1, Math.max(0, meter.level)) * METER_SEGMENTS)
                const peakSeg = Math.min(METER_SEGMENTS - 1, Math.round(Math.min(1, Math.max(0, meter.peak)) * METER_SEGMENTS) - 1)
                return (
                  <div
                    key={i}
                    className={cn(
                      'flex-1 rounded-[2px]',
                      i < lit ? meterBand(i) : i === peakSeg && meter.peak > 0 ? 'bg-foreground/70' : 'bg-muted',
                    )}
                  />
                )
              })}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {meterNote ??
                `Input level ${Math.round(meter.level * 100)}% (RMS) — green below 70% · amber to 90% · red near clipping. The grey block marks the held peak.`}
            </p>
          </div>
        )}

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Pause keeps one take: on resume, most browsers continue the same file, so you get a single
          merged clip — the paused stretch simply is not in it. Trim leftovers afterwards in the audio tool.
        </p>

        {/* 3-2-1 over the preview area — assertive so each second is announced;
            the count runs before any prompt opens, so cancelling strands nothing */}
        {countdown !== null && (
          <div
            className="mt-4 flex h-56 flex-col items-center justify-center gap-2 rounded-lg border bg-black"
            role="status"
            aria-live="assertive"
            data-testid="recorder-countdown"
          >
            <span
              aria-hidden="true"
              className="font-mono text-8xl font-semibold leading-none tabular-nums text-white"
            >
              {countdown}
            </span>
            <span aria-hidden="true" className="text-xs text-white/60">
              Capture starts when the count ends — the browser's prompt appears then
            </span>
            <span className="sr-only">Recording starts in {countdown}</span>
          </div>
        )}

        {/* small self-view of the screen take — muted, so no feedback loop;
            skipped entirely in mic mode, which has no video to show */}
        {(phase === 'recording' || phase === 'paused') && surface === 'screen' && showPreview && (
          <div className="mt-4 flex justify-end">
            <video
              ref={videoRef}
              className="max-h-40 w-56 rounded-lg border bg-black object-contain"
              autoPlay
              muted
              playsInline
              aria-label="Recording preview"
              data-testid="recorder-preview"
            />
          </div>
        )}

        {/* the take */}
        {phase === 'done' && result && (
          <div className="mt-4 rounded-lg border bg-muted/40 p-3">
            <p className="text-sm font-medium">
              Take ready — {fmtClock(result.seconds)} · {formatBytes(result.blob.size)} ·{' '}
              {result.withVideo ? 'WebM video+audio' : 'WebM audio'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                onClick={() => downloadBlob(result.blob, `shareonweb-take.${ext}`)}
              >
                <Download className="size-4" aria-hidden="true" />
                Download {result.withVideo ? 'video' : 'voice'}
              </Button>
              {confirmDiscard ? (
                <>
                  <Button variant="destructive" onClick={reset}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    Really discard this take? Click again
                  </Button>
                  <Button variant="outline" onClick={cancelDiscard}>
                    Keep it
                  </Button>
                </>
              ) : (
                <Button variant="outline" onClick={armDiscard}>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Discard and record again
                </Button>
              )}
            </div>
          </div>
        )}

        {notice && (
          <p className="mt-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">{notice}</p>
        )}
        {error && (
          <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {phase === 'idle' && !error && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            The browser will ask which screen, window or tab to capture (or for microphone access on voice
            mode) — that prompt is the browser's own, and nothing records until you confirm it.
          </p>
        )}
      </div>

      <PrivacyStrip detail="Captured with this browser's own recorder straight to a download — there is no upload step, no cloud copy and no account. What you record stays on this device." />
    </div>
  )
}
