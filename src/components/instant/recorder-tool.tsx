'use client'

// Screen, Camera & Mic Recorder — the browser's own capture and MediaRecorder,
// wired to an honest local lifecycle: pick a surface (screen, camera or mic),
// optionally count down 3-2-1, record with pause/resume, see the live input
// level on a 20-segment meter and a small self-view of the capture, stop,
// keep or discard the WebM. Screen takes can include the system or tab audio
// (mixed with the narration mic through one AudioContext when both are on);
// camera takes mirror the preview only and can switch front/back cameras.
// Nothing is ever uploaded; there is no upload code on this page.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CircleDot, Download, Mic, Monitor, Pause, Play, Square, SwitchCamera, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Phase = 'idle' | 'recording' | 'paused' | 'done'
type Surface = 'screen' | 'mic' | 'camera'
type VideoQuality = 'standard' | 'high'

const METER_SEGMENTS = 20
// Meter segment bands: green through ~70%, amber to ~90%, red near clipping
// — the same calibration as the device-test tool's microphone meter.
const meterBand = (i: number): string =>
  i < 14 ? 'bg-emerald-600' : i < 18 ? 'bg-amber-600' : 'bg-destructive'

const COUNTDOWN_STEPS = 3
// Bitrates handed to MediaRecorder as hints — the browser adapts the encoding
// to the surface it actually captures, so these shape file size more than
// they command quality.
const VIDEO_BITRATES: Record<VideoQuality, number> = { standard: 2_500_000, high: 8_000_000 }
const AUDIO_BITRATE = 128_000

/** The recorder's setup panel, persisted between visits (sow-recorder-settings-v1):
 *  surface choice, mixing, capture quality and the mic processing toggles all
 *  restore where they were left so the next take never needs re-entry. The
 *  takes themselves are never persisted — a recorder page keeps no recordings,
 *  only its setup. The container stays WebM (the browser's best supported
 *  codec is picked at start time; a fake format menu would overpromise). */
interface RecorderSettings {
  surface: Surface
  mixMic: boolean
  systemAudio: boolean
  facing: 'user' | 'environment'
  countdownEnabled: boolean
  showPreview: boolean
  quality: VideoQuality
  echoCancel: boolean
  noiseSuppress: boolean
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: RecorderSettings = {
  surface: 'screen',
  mixMic: true,
  systemAudio: false,
  facing: 'user',
  countdownEnabled: true,
  showPreview: true,
  quality: 'standard',
  // the browser's own defaults for these capture constraints — the toggles
  // exist to turn processing OFF (musicians, screen readers, comparison tests)
  echoCancel: true,
  noiseSuppress: true,
}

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
  const [switchingCamera, setSwitchingCamera] = useState(false)

  // setup options, persisted in this browser (sow-recorder-settings-v1) and
  // restored on mount — the surface choice, narration mix, countdown, self-view,
  // quality and mic processing all come back where they were left
  const [settings, set] = useToolSettings('recorder', DEFAULTS)
  const { surface, mixMic, systemAudio, facing, countdownEnabled, showPreview, quality, echoCancel, noiseSuppress } = settings
  // screen mode: ask getDisplayMedia for the surface's own audio (tab or
  // system). Default off — many surfaces have none, and the take says so
  // honestly when the browser does not grant it.
  // camera mode: which side of the device to open; the toggle probes the
  // other side before committing, so a missing camera never silently
  // changes what the next take records
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<{ blob: Blob; seconds: number; mime: string; withVideo: boolean } | null>(null)
  // Two-step discard: the take is the only copy of the recording, so the
  // first click only arms the confirm; a second click — or "Keep it", or
  // ~4 s of silence — decides.
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const discardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // capture setup options live in settings (see DEFAULTS above); nothing else
  // in this block persists — a recorder page keeps no history of its takes
  // 3-2-1 countdown: null unless one is running, then the second on screen
  const [countdown, setCountdown] = useState<number | null>(null)
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // live input level — AnalyserNode over the capture's audio track, mirrored
  // from the device-test tool's mic meter (read-only reference there)
  const [meter, setMeter] = useState<{ level: number; peak: number }>({ level: 0, peak: 0 })
  const [meterNote, setMeterNote] = useState<string | null>(null)
  const meterRafRef = useRef<number | null>(null)
  // meter re-render gate: the analyser loop runs per frame but commits state
  // at ~11 Hz (the tuner's 90 ms gate elsewhere in this codebase); the held
  // peak still sees every frame via pendingPeak between commits
  const meterGateRef = useRef({ last: 0, pendingPeak: 0 })
  const audioCtxRef = useRef<AudioContext | null>(null)
  // the mixing AudioContext (system audio + narration) and any extra hardware
  // streams opened for the current take — stopTracks releases both, so no
  // context or track outlives it
  const mixCtxRef = useRef<AudioContext | null>(null)
  const auxStreamsRef = useRef<MediaStream[]>([])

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
    // side streams (surface audio, mic) opened for mixing — their tracks are
    // not all on the recorded stream, so release them explicitly
    for (const s of auxStreamsRef.current) s.getTracks().forEach((t) => t.stop())
    auxStreamsRef.current = []
    if (videoRef.current) videoRef.current.srcObject = null
    // metering rides on the stream, so it stops with it
    if (meterRafRef.current != null) {
      cancelAnimationFrame(meterRafRef.current)
      meterRafRef.current = null
    }
    void audioCtxRef.current?.close().catch(() => undefined)
    audioCtxRef.current = null
    void mixCtxRef.current?.close().catch(() => undefined)
    mixCtxRef.current = null
    setMeter({ level: 0, peak: 0 })
  }, [])

  // Mic capture constraints from the persisted processing toggles. The
  // browser defaults are echo cancellation and noise suppression ON — these
  // switches let a take record the raw feed instead (music practice, ASMR,
  // honest comparison tests). Applied to every getUserMedia that opens a mic.
  const micAudioConstraints = useCallback(
    (): MediaTrackConstraints => ({ echoCancellation: echoCancel, noiseSuppression: noiseSuppress }),
    [echoCancel, noiseSuppress],
  )

  /** Start the RMS level meter over a capture that actually has audio. When
   *  ctxIn is the take's mixing context the analyser rides on it — a
   *  destination-node track is only reliably re-sourceable in the context
   *  that produced it — and that context's owner closes it. */
  const startMetering = useCallback((stream: MediaStream, ctxIn?: AudioContext) => {
    if (!stream.getAudioTracks().length) {
      setMeterNote('This capture has no audio track — the meter has nothing to read.')
      return
    }
    try {
      let ctx: AudioContext
      if (ctxIn) {
        ctx = ctxIn
      } else {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const created = new Ctx()
        audioCtxRef.current = created
        // created after awaits, away from any gesture — engines that start
        // contexts suspended would leave a dead meter, so resume best-effort.
        // Fire-and-forget: no new async gap in the start flow.
        if (created.state === 'suspended') void created.resume().catch(() => undefined)
        // a mid-take suspend would freeze the meter silently — say so instead
        created.onstatechange = () => {
          if (!aliveRef.current) return
          if (created.state === 'suspended') {
            setMeterNote('The browser suspended the audio engine — the meter is paused until the context runs again.')
          }
        }
        ctx = created
      }
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      setMeterNote(null)
      meterGateRef.current = { last: 0, pendingPeak: 0 }
      const tick = (ts: number) => {
        analyser.getFloatTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        const level = Math.min(1, Math.sqrt(sum / buf.length) * 3)
        const gate = meterGateRef.current
        gate.pendingPeak = Math.max(gate.pendingPeak, level)
        if (ts - gate.last >= 90) {
          gate.last = ts
          const commitPeak = gate.pendingPeak
          gate.pendingPeak = 0
          setMeter((m) => ({ level, peak: Math.max(m.peak, commitPeak) }))
        }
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
    const withVideo = surface === 'screen' || surface === 'camera'
    try {
      let stream: MediaStream
      if (surface === 'screen') {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('This browser does not support screen capture.')
        }
        const notes: string[] = []
        let micAudio = false
        let display: MediaStream
        try {
          display = await navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: 30 },
            audio: systemAudio,
          })
        } catch (err) {
          // A browser or surface that cannot give any audio can reject the
          // whole request — fall back to video-only rather than failing the
          // take. A refusal (chooser cancelled) is the user's decision and
          // is reported, not retried.
          const e = err as DOMException
          if (!systemAudio || e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') throw err
          display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false })
        }
        if (!aliveRef.current) {
          display.getTracks().forEach((t) => t.stop())
          return
        }
        const systemTrack = display.getAudioTracks()[0] ?? null
        if (systemTrack && mixMic && navigator.mediaDevices?.getUserMedia) {
          // system audio + narration: mix both sources through one
          // AudioContext and record its single mixed track with the video
          try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: micAudioConstraints() })
            if (!aliveRef.current) {
              mic.getTracks().forEach((t) => t.stop())
              display.getTracks().forEach((t) => t.stop())
              return
            }
            let mixCtx: AudioContext | null = null
            try {
              const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
              const mixCreated = new Ctx()
              mixCtx = mixCreated
              // created after awaits, away from any gesture — a suspended
              // context would record silence into the mixed track, so resume
              // best-effort. Fire-and-forget: no new async gap in the
              // aliveRef-guarded start flow.
              if (mixCreated.state === 'suspended') void mixCreated.resume().catch(() => undefined)
              // a mid-take suspend would silently mute the mixed narration
              // track — surface it honestly instead
              mixCreated.onstatechange = () => {
                if (!aliveRef.current) return
                if (mixCreated.state === 'suspended' && recorderRef.current?.state !== 'inactive') {
                  setNotice(
                    'The browser suspended the audio engine mid-take — the mixed narration track may be silent from here on. Stop and record a new take if this one matters.',
                  )
                }
              }
              const dest = mixCreated.createMediaStreamDestination()
              mixCreated.createMediaStreamSource(display).connect(dest)
              mixCreated.createMediaStreamSource(mic).connect(dest)
              const videoTrack = display.getVideoTracks()[0]
              const mixedTrack = dest.stream.getAudioTracks()[0]
              if (!videoTrack || !mixedTrack) throw new Error('Audio mixing produced no track.')
              stream = new MediaStream([videoTrack, mixedTrack])
              micAudio = true
              mixCtxRef.current = mixCtx
              // the recorded stream carries the mixed track; the raw surface
              // and mic streams are kept aside for stopTracks to release
              auxStreamsRef.current = [display, mic]
            } catch {
              // nothing strands: a half-built context closes here, the mic
              // tracks stop, and the take continues with the surface audio
              void mixCtx?.close().catch(() => undefined)
              mic.getTracks().forEach((t) => t.stop())
              notes.push('Mixing the microphone with the surface audio failed in this browser — recording continues with the surface audio only.')
              stream = display
            }
          } catch {
            notes.push('Microphone permission was refused — recording continues with the surface audio only.')
            stream = display
          }
        } else if (mixMic && !systemTrack && navigator.mediaDevices?.getUserMedia) {
          try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: micAudioConstraints() })
            if (!aliveRef.current) {
              mic.getTracks().forEach((t) => t.stop())
              display.getTracks().forEach((t) => t.stop())
              return
            }
            for (const track of mic.getAudioTracks()) display.addTrack(track)
            stream = display
            micAudio = true
          } catch {
            notes.push('Microphone permission was refused — recording continues with screen only.')
            stream = display
          }
        } else {
          stream = display
        }
        if (systemAudio && !systemTrack) {
          notes.push(
            micAudio
              ? 'The browser did not grant audio for this surface — the take carries the microphone only.'
              : 'Video only — the browser did not grant audio for this surface.',
          )
        }
        if (notes.length) setNotice(notes.join(' '))
      } else if (surface === 'camera') {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('This browser does not support camera capture.')
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: mixMic ? micAudioConstraints() : false,
        })
        if (!aliveRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: micAudioConstraints() })
        if (!aliveRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
      }
      streamRef.current = stream
      startMetering(stream, mixCtxRef.current ?? undefined)
      // the self-view preview attaches itself from streamRef once this take
      // renders (see the preview effect below)

      // if the user ends sharing from the browser UI — or the input device
      // dies mid-take — stop the take gracefully. Both track kinds carry the
      // listener: a mic-only take has no video track, and a dead microphone
      // must not record silence forever without a signal.
      const onTrackEnded = (): void => {
        if (recorderRef.current?.state === 'recording' || recorderRef.current?.state === 'paused') {
          recorderRef.current.stop()
        }
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', onTrackEnded)
      stream.getAudioTracks()[0]?.addEventListener('ended', onTrackEnded)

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
            : surface === 'camera'
              ? mixMic
                ? 'Camera or microphone permission was refused. Nothing was recorded — allow access in the browser and try again.'
                : 'Camera permission was refused. Nothing was recorded — allow the camera in the browser and try again.'
              : 'Microphone permission was refused. Nothing was recorded — grant access and try again.',
        )
      } else if (e?.name === 'NotFoundError') {
        setError('No capture surface, camera or microphone was found on this device.')
      } else if (e?.name === 'OverconstrainedError') {
        setError('This device has no camera for the requested facing — switch cameras and try again, or pick another surface.')
      } else {
        setError(e?.message || 'The recorder could not start in this browser.')
      }
      setPhase('idle')
    }
  }, [surface, mixMic, systemAudio, facing, quality, micAudioConstraints, stopTracks, startMetering])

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

  // camera mode: flip front/back. The other side is probed before the choice
  // is committed — a side that cannot be opened keeps the current camera and
  // the honest reason is toasted, never silently swallowed. The probe's tracks
  // are stopped immediately, and an unmount during the probe releases them.
  const switchFacing = useCallback(async () => {
    if (switchingCamera || countdown !== null) return
    if (phase === 'recording' || phase === 'paused') return
    const next = facing === 'user' ? 'environment' : 'user'
    setSwitchingCamera(true)
    try {
      // exact facingMode: real phones with both cameras still pass, while a
      // single-camera desktop rejects with OverconstrainedError and keeps the
      // honest toast — an ideal constraint always "succeeds" and would flip
      // the label to a camera the device does not actually have
      const probe = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: { exact: next } }, audio: false })
      if (!aliveRef.current) {
        probe?.getTracks().forEach((t) => t.stop())
        return
      }
      if (!probe) {
        toast.error('This browser does not offer camera selection.')
        return
      }
      probe.getTracks().forEach((t) => t.stop())
      set({ facing: next })
    } catch (err) {
      const e = err as DOMException
      toast.error(
        e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError'
          ? 'No camera was found on that side of this device — staying on the current camera.'
          : e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError'
            ? 'Camera permission was refused — staying on the current camera.'
            : e?.message || 'The other camera could not be opened — staying on the current camera.',
      )
    } finally {
      setSwitchingCamera(false)
    }
  }, [facing, phase, countdown, switchingCamera, set])

  const ext = 'webm'

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Recording surface">
          <button
            aria-pressed={surface === 'screen'}
            onClick={() => {
              set({ surface: 'screen' })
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
              set({ surface: 'mic' })
              reset()
            }}
            disabled={phase === 'recording' || phase === 'paused'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary disabled:opacity-50"
          >
            <Mic className="size-4" aria-hidden="true" /> Microphone
          </button>
          <button
            aria-label="Camera"
            aria-pressed={surface === 'camera'}
            onClick={() => {
              set({ surface: 'camera' })
              reset()
            }}
            disabled={phase === 'recording' || phase === 'paused'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary disabled:opacity-50"
          >
            <Camera className="size-4" aria-hidden="true" /> Camera
          </button>
        </div>

        {/* pre-record setup — narration mix, countdown, self-view, quality */}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {(surface === 'screen' || surface === 'camera') && phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={mixMic}
                onCheckedChange={(v) => set({ mixMic: v })}
                aria-label="Mix in microphone (narration)"
                data-testid="recorder-mix-mic"
              />
              Mix in microphone (narration)
            </label>
          )}
          {surface === 'screen' && phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={systemAudio}
                onCheckedChange={(v) => set({ systemAudio: v })}
                aria-label="Include system or tab audio"
                data-testid="recorder-system-audio"
              />
              Include system or tab audio
            </label>
          )}
          {phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={countdownEnabled}
                onCheckedChange={(v) => set({ countdownEnabled: v })}
                disabled={countdown !== null}
                aria-label="Countdown before start"
                data-testid="recorder-countdown-toggle"
              />
              Countdown before start
            </label>
          )}
          {(surface === 'screen' || surface === 'camera') && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={showPreview}
                onCheckedChange={(v) => set({ showPreview: v })}
                aria-label="Show live preview"
                data-testid="recorder-preview-toggle"
              />
              Show live preview
            </label>
          )}
          {(surface === 'screen' || surface === 'camera') && phase !== 'recording' && phase !== 'paused' && (
            <div className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <span>Video quality</span>
              <Select value={quality} onValueChange={(v) => set({ quality: v as VideoQuality })}>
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
          {/* mic processing toggles — applied to every getUserMedia that opens
              a mic (narration mix, camera audio, voice takes). The live meter
              below is the realtime read on what the mic actually delivers
              with these constraints. */}
          {(surface === 'mic' || mixMic) && phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={echoCancel}
                onCheckedChange={(v) => set({ echoCancel: v })}
                aria-label="Echo cancellation"
                data-testid="recorder-echo-cancel"
              />
              Echo cancellation
            </label>
          )}
          {(surface === 'mic' || mixMic) && phase !== 'recording' && phase !== 'paused' && (
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-muted-foreground">
              <Switch
                checked={noiseSuppress}
                onCheckedChange={(v) => set({ noiseSuppress: v })}
                aria-label="Noise suppression"
                data-testid="recorder-noise-suppress"
              />
              Noise suppression
            </label>
          )}
          {surface === 'camera' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void switchFacing()}
              disabled={phase === 'recording' || phase === 'paused' || countdown !== null || switchingCamera}
              aria-label="Switch camera — front or back"
              data-testid="recorder-switch-camera"
              className="h-9 rounded-full px-3.5"
            >
              <SwitchCamera className="size-4" aria-hidden="true" />
              {switchingCamera ? 'Checking camera…' : facing === 'user' ? 'Front camera' : 'Back camera'}
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {phase === 'idle' && countdown === null && (
            <Button onClick={handleRecord} className="h-11">
              <CircleDot className="size-4" aria-hidden="true" />
              {surface === 'screen' ? 'Record screen' : surface === 'camera' ? 'Record camera' : 'Record voice'}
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

        {/* small self-view of the video take — muted, so no feedback loop;
            skipped entirely in mic mode, which has no video to show. The
            camera preview is mirrored like a mirror is — the file is not. */}
        {(phase === 'recording' || phase === 'paused') && (surface === 'screen' || surface === 'camera') && showPreview && (
          <div className="mt-4 flex flex-col items-end gap-1">
            <video
              ref={videoRef}
              className="max-h-40 w-56 rounded-lg border bg-black object-contain"
              style={surface === 'camera' && facing === 'user' ? { transform: 'scaleX(-1)' } : undefined}
              autoPlay
              muted
              playsInline
              aria-label="Recording preview"
              data-testid="recorder-preview"
            />
            {surface === 'camera' && facing === 'user' && (
              <p className="text-xs text-muted-foreground">Preview is mirrored; the recording is not.</p>
            )}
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
            The browser will ask which screen, window or tab to capture — or for camera and microphone
            access in camera and voice modes. That prompt is the browser's own, and nothing records until
            you confirm it.
          </p>
        )}
      </div>

      <PrivacyStrip detail="Captured with this browser's own recorder straight to a download — there is no upload step, no cloud copy and no account. What you record stays on this device. Your recorder setup (surface, quality, mic processing) persists in this browser (sow-recorder-settings-v1); the recordings themselves never do." />
    </div>
  )
}
