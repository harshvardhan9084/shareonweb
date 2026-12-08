'use client'

// Screen Sharing workspace.
//
// Presenter: one click starts the browser's screen picker; the chosen surface
// streams directly to every other device in the session (WebRTC, no server in
// the media path). Viewer: streams appear as they arrive, with fullscreen.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RoomClient } from '@/lib/room-client'
import { ScreenRtc } from '@/lib/screen-rtc'
import type { Participant } from '@/lib/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  CircleAlert,
  CircleCheck,
  Highlighter,
  Loader2,
  Maximize2,
  MonitorUp,
  Pencil,
  Square,
  Trash2,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react'

interface ScreenPanelProps {
  client: RoomClient | null
  selfId: string
  participants: Participant[]
  connected: boolean
}

interface RemoteStream {
  peerId: string
  stream: MediaStream
}

function humanizeMediaError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : ''
  if (name === 'NotAllowedError')
    return 'Screen sharing was cancelled or blocked. Pick a screen or tab in your browser\u2019s share picker, or allow it via the icon in the address bar and try again.'
  if (name === 'NotFoundError') return 'There is nothing available to share on this device.'
  if (name === 'NotReadableError')
    return 'Your screen cannot be captured right now. Another app (often protected video) is blocking it.'
  if (err instanceof Error && err.message) return err.message
  return 'Could not start screen sharing, please try again.'
}

// ---------------------------------------------------------- annotation overlay
//
// Screenleap/Zoom-style markup over a shared frame: pen + highlighter, two
// inks (rose / amber), thin or medium stroke. Strokes never leave this tab —
// nothing is broadcast to the room — and the hint below says so in plain
// words. Shared by the screen-share viewer and the co-browse stage.

const ANNOTATE_INKS = [
  { id: 'rose', label: 'Rose ink', value: '#f43f5e' },
  { id: 'amber', label: 'Amber ink', value: '#f59e0b' },
] as const

type AnnotateInk = (typeof ANNOTATE_INKS)[number]['id']
type AnnotateMode = 'pen' | 'highlighter'

interface AnnotateStroke {
  points: Array<[number, number]> // normalized 0..1 against the frame box
  color: string
  width: number
  highlighter: boolean
}

const ANNOTATE_BTN =
  'flex size-9 items-center justify-center rounded-md transition-colors hover:bg-white/15'
const ANNOTATE_BTN_ON = 'bg-white/25'

export function AnnotationOverlay() {
  const [on, setOn] = useState(false)
  const [mode, setMode] = useState<AnnotateMode>('pen')
  const [ink, setInk] = useState<AnnotateInk>('rose')
  const [wide, setWide] = useState(false)
  const [markCount, setMarkCount] = useState(0)

  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const strokesRef = useRef<AnnotateStroke[]>([])
  const drawingRef = useRef<AnnotateStroke | null>(null)

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.width / dpr
    const h = canvas.height / dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of strokesRef.current) {
      if (s.points.length === 0) continue
      ctx.globalAlpha = s.highlighter ? 0.35 : 1
      ctx.strokeStyle = s.color
      ctx.lineWidth = s.width * (s.highlighter ? 4 : 1)
      ctx.beginPath()
      const [x0, y0] = s.points[0]
      ctx.moveTo(x0 * w, y0 * h)
      if (s.points.length === 1) {
        ctx.lineTo(x0 * w + 0.01, y0 * h + 0.01)
      } else {
        for (let i = 1; i < s.points.length; i++) {
          const [x, y] = s.points[i]
          ctx.lineTo(x * w, y * h)
        }
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }, [])

  // Canvas backing store tracks the frame box (DPR aware); re-runs when the
  // overlay is toggled on so a fresh canvas element gets sized + repainted.
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const resize = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      const rect = wrap.getBoundingClientRect()
      canvas.width = Math.max(1, Math.round(rect.width * dpr))
      canvas.height = Math.max(1, Math.round(rect.height * dpr))
      redraw()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [redraw, on])

  function drawSegment(from: [number, number], to: [number, number], s: AnnotateStroke) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.width / dpr
    const h = canvas.height / dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = s.highlighter ? 0.35 : 1
    ctx.strokeStyle = s.color
    ctx.lineWidth = s.width * (s.highlighter ? 4 : 1)
    ctx.beginPath()
    ctx.moveTo(from[0] * w, from[1] * h)
    ctx.lineTo(to[0] * w, to[1] * h)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  function normPoint(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    return [x, y]
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    // setPointerCapture can throw for synthetic/test pointers — drawing must
    // never depend on it succeeding.
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore — moves still fire while the pointer is over the canvas
    }
    const p = normPoint(e)
    const stroke: AnnotateStroke = {
      points: [p],
      color: ANNOTATE_INKS.find((i) => i.id === ink)?.value ?? '#f43f5e',
      width: wide ? 5 : 2,
      highlighter: mode === 'highlighter',
    }
    strokesRef.current.push(stroke)
    drawingRef.current = stroke
    setMarkCount(strokesRef.current.length)
    drawSegment([p[0] - 0.001, p[1] - 0.001], p, stroke)
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const stroke = drawingRef.current
    if (!stroke) return
    const p = normPoint(e)
    const last = stroke.points[stroke.points.length - 1]
    if (Math.abs(last[0] - p[0]) < 0.0015 && Math.abs(last[1] - p[1]) < 0.0015) return
    stroke.points.push(p)
    drawSegment(last, p, stroke)
  }

  function onPointerUp() {
    drawingRef.current = null
  }

  function undo() {
    strokesRef.current.pop()
    setMarkCount(strokesRef.current.length)
    redraw()
  }

  function clearMarks() {
    strokesRef.current = []
    setMarkCount(0)
    redraw()
  }

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 z-30">
      {on && (
        <canvas
          ref={canvasRef}
          aria-label="Annotation layer over the shared frame"
          className="pointer-events-auto absolute inset-0 z-10 h-full w-full cursor-crosshair touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
        />
      )}
      <div
        role="toolbar"
        aria-label="Annotation tools"
        className="pointer-events-auto absolute right-2 top-2 z-20 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-1 rounded-lg border border-white/25 bg-black/65 p-1 text-white shadow-lg backdrop-blur-sm"
      >
        <button
          type="button"
          data-testid="annotate-toggle"
          aria-pressed={on}
          aria-label={on ? 'Turn annotations off' : 'Turn annotations on'}
          title={on ? 'Annotations on — marks stay on your screen only' : 'Annotate this view'}
          onClick={() => setOn((v) => !v)}
          className={cn(
            'flex h-9 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors hover:bg-white/15',
            on && ANNOTATE_BTN_ON,
          )}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Annotate
        </button>
        {on && (
          <>
            <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden="true" />
            <button
              type="button"
              data-testid="annotate-pen"
              aria-pressed={mode === 'pen'}
              aria-label="Pen mode"
              title="Pen — solid strokes"
              onClick={() => setMode('pen')}
              className={cn(ANNOTATE_BTN, mode === 'pen' && ANNOTATE_BTN_ON)}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="annotate-highlighter"
              aria-pressed={mode === 'highlighter'}
              aria-label="Highlighter mode"
              title="Highlighter — translucent wide strokes"
              onClick={() => setMode('highlighter')}
              className={cn(ANNOTATE_BTN, mode === 'highlighter' && ANNOTATE_BTN_ON)}
            >
              <Highlighter className="size-3.5" aria-hidden="true" />
            </button>
            <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden="true" />
            {ANNOTATE_INKS.map((i) => (
              <button
                key={i.id}
                type="button"
                data-testid={`annotate-ink-${i.id}`}
                aria-pressed={ink === i.id}
                aria-label={i.label}
                title={i.label}
                onClick={() => setInk(i.id)}
                className={cn(ANNOTATE_BTN, ink === i.id && ANNOTATE_BTN_ON)}
              >
                <span
                  className="block size-3.5 rounded-full"
                  style={{ backgroundColor: i.value }}
                />
              </button>
            ))}
            <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden="true" />
            <button
              type="button"
              data-testid="annotate-size-small"
              aria-pressed={!wide}
              aria-label="Thin stroke"
              title="Thin stroke"
              onClick={() => setWide(false)}
              className={cn(ANNOTATE_BTN, !wide && ANNOTATE_BTN_ON)}
            >
              <span className="block size-1.5 rounded-full bg-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="annotate-size-medium"
              aria-pressed={wide}
              aria-label="Medium stroke"
              title="Medium stroke"
              onClick={() => setWide(true)}
              className={cn(ANNOTATE_BTN, wide && ANNOTATE_BTN_ON)}
            >
              <span className="block size-3 rounded-full bg-current" aria-hidden="true" />
            </button>
            <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden="true" />
            <button
              type="button"
              data-testid="annotate-undo"
              aria-label="Undo last annotation mark"
              title="Undo last mark"
              onClick={undo}
              disabled={markCount === 0}
              className={cn(ANNOTATE_BTN, 'disabled:opacity-40')}
            >
              <Undo2 className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="annotate-clear"
              aria-label="Clear all annotation marks"
              title="Clear all marks"
              onClick={clearMarks}
              disabled={markCount === 0}
              className={cn(ANNOTATE_BTN, 'disabled:opacity-40')}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {on && (
        <p className="absolute bottom-2 left-2 z-20 max-w-[calc(100%-1rem)] rounded-md bg-black/65 px-2 py-1 text-[10px] leading-snug text-white/90 backdrop-blur-sm">
          Annotations are local to your view — the sharer does not see them.
        </p>
      )}
    </div>
  )
}

export function ScreenPanel({ client, selfId, participants, connected }: ScreenPanelProps) {
  const rtcRef = useRef<ScreenRtc | null>(null)
  const [ready, setReady] = useState(false)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([])
  const [peerStates, setPeerStates] = useState<Map<string, RTCPeerConnectionState>>(new Map())
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  // Always-current handle so the native "Stop sharing" 'ended' event releases
  // the tracks even though it captured stopSharing at start time.
  const localStreamRef = useRef<MediaStream | null>(null)
  useEffect(() => {
    localStreamRef.current = localStream
  }, [localStream])
  // The share picker is awaited: cleanup can destroy the rtc before it
  // resolves, and the continuation must not attach tracks to a dead panel.
  const aliveRef = useRef(true)
  useEffect(() => () => { aliveRef.current = false }, [])

  // ------------------------------------------------------------ rtc lifecycle
  useEffect(() => {
    if (!client) return
    const rtc = new ScreenRtc(client)
    rtcRef.current = rtc
    setReady(true)

    const offs = [
      rtc.on('stream', (payload) => {
        const { peerId, stream } = payload as { peerId: string; stream: MediaStream }
        setRemoteStreams((prev) =>
          prev.some((s) => s.stream.id === stream.id)
            ? prev
            : [...prev.filter((s) => s.peerId !== peerId), { peerId, stream }],
        )
        toast.success('A screen share just went live.')
      }),
      rtc.on('streamended', (payload) => {
        const { streamId } = payload as { peerId: string; streamId: string }
        setRemoteStreams((prev) => prev.filter((s) => s.stream.id !== streamId))
      }),
      rtc.on('peerleft', (payload) => {
        const { peerId } = payload as { peerId: string }
        setRemoteStreams((prev) => prev.filter((s) => s.peerId !== peerId))
        setPeerStates((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
      }),
      rtc.on('peerstate', (payload) => {
        const { peerId, state } = payload as { peerId: string; state: RTCPeerConnectionState }
        setPeerStates((prev) => {
          const next = new Map(prev)
          next.set(peerId, state)
          return next
        })
      }),
    ]

    return () => {
      offs.forEach((off) => off())
      rtc.destroy()
      rtcRef.current = null
      setReady(false)
    }
  }, [client])

  // Attach the local preview.
  useEffect(() => {
    const video = localVideoRef.current
    if (video && localStream) {
      video.srcObject = localStream
      video.play().catch(() => undefined)
    }
  }, [localStream])

  const nameFor = useCallback(
    (peerId: string) => participants.find((p) => p.id === peerId)?.name ?? 'Someone',
    [participants],
  )

  // ---------------------------------------------------------------- presenter
  const stopSharing = useCallback(() => {
    // Tracks are released even when the rtc is already destroyed (the native
    // "Stop sharing" handler can fire after unmount) — only the rtc calls
    // need the instance.
    const stream = localStreamRef.current
    localStreamRef.current = null
    setLocalStream(null)
    if (stream) {
      for (const track of stream.getTracks()) track.stop()
    }
    const rtc = rtcRef.current
    rtc?.setLocalStream(null)
    rtc?.broadcast({ sharing: { active: false } })
  }, [])

  const startSharing = useCallback(async () => {
    const rtc = rtcRef.current
    if (!rtc || !connected) return
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      setError('This browser or connection cannot share a screen; a secure (https) window is required.')
      return
    }
    setStarting(true)
    setError(null)
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: true,
      })
      if (!aliveRef.current || rtcRef.current !== rtc) {
        // the panel died while the picker was open — release the picked surface
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      // The browser fires 'ended' when the user presses its native "Stop sharing".
      stream.getVideoTracks()[0]?.addEventListener('ended', () => stopSharing())
      rtc.setLocalStream(stream)
      rtc.broadcast({ sharing: { active: true } })
      localStreamRef.current = stream
      setLocalStream(stream)
    } catch (err) {
      // the pick may have succeeded but a later step failed — do not keep it live
      if (stream) stream.getTracks().forEach((t) => t.stop())
      setError(humanizeMediaError(err))
    } finally {
      setStarting(false)
    }
  }, [connected, stopSharing])

  const viewers = useMemo(
    () => participants.filter((p) => p.id !== selfId),
    [participants, selfId],
  )

  // ------------------------------------------------------------------ render
  if (!ready) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Preparing the connection…
        </CardContent>
      </Card>
    )
  }

  const isPresenter = Boolean(localStream)

  return (
    <div className="space-y-4">
      {!connected && (
        <Card>
          <CardContent className="flex items-center gap-2.5 p-4 text-sm text-muted-foreground">
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
            Establishing the live connection. The share controls appear the moment it is up.
          </CardContent>
        </Card>
      )}

      {connected && !isPresenter && remoteStreams.length === 0 && (
        <Card>
          <CardContent className="p-5">
            {/* Presenter action — the do-it surface, always first */}
            <Button
              size="lg"
              className="h-13 w-full text-base sm:w-auto sm:min-w-72"
              onClick={startSharing}
              disabled={starting}
            >
              {starting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Waiting for your
                  pick…
                </>
              ) : (
                <>
                  <MonitorUp className="size-5" aria-hidden="true" /> Share my screen
                </>
              )}
            </Button>
            <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
              Your browser asks which screen, window or tab to share. Nothing is shared before
              you pick. Optional system audio comes through too.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col items-center border-t pt-6 text-center">
              <p className="text-sm font-medium">
                {viewers.length === 0
                  ? 'Waiting for another device to join'
                  : 'Nobody is sharing yet'}
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                {viewers.length === 0
                  ? 'Scan the QR or type the code on the other device; it appears here the second it joins.'
                  : `Open this session on the other device, or press “Share my screen” here, and the live view appears instantly for ${viewers.length === 1 ? nameFor(viewers[0].id) : 'everyone'}.`}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" />
                {viewers.length === 0
                  ? 'You are the first device in this session'
                  : `${viewers.length} other device${viewers.length === 1 ? '' : 's'} connected`}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* presenter preview */}
      {isPresenter && localStream && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge className="gap-1 border-0 bg-primary/15 text-primary hover:bg-primary/15">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-2 animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                Live
              </Badge>
              <p className="text-sm font-semibold">You are sharing</p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Wifi className="size-3.5" aria-hidden="true" />
                {viewers.length} device{viewers.length === 1 ? '' : 's'} watching
              </p>
              <Button
                variant="outline"
                size="sm"
                className="ml-auto h-9 gap-1.5 text-destructive hover:text-destructive"
                onClick={() => void stopSharing()}
              >
                <Square className="size-3.5" aria-hidden="true" /> Stop sharing
              </Button>
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border bg-black">
              <video
                ref={localVideoRef}
                muted
                autoPlay
                playsInline
                className="aspect-video w-full"
                aria-label="Your shared screen preview"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              The stream ends when you stop it, close the tab, or when the session ends. Viewers
              see the share in real time; nothing is recorded.
            </p>
          </CardContent>
        </Card>
      )}

      {/* remote streams */}
      {remoteStreams.map(({ peerId, stream }) => {
        const st = peerStates.get(peerId)
        const dropped = st === 'disconnected' || st === 'failed' || st === 'closed'
        return (
          <RemoteVideo
            key={stream.id}
            stream={stream}
            label={nameFor(peerId)}
            dropped={dropped}
          />
        )
      })}
    </div>
  )
}

function RemoteVideo({
  stream,
  label,
  dropped,
}: {
  stream: MediaStream
  label: string
  dropped: boolean
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  // Remote screen audio plays by default — joining the session was a user
  // gesture, which satisfies autoplay policies. The tile carries a mute
  // toggle for viewers who want silence.
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (video) {
      video.srcObject = stream
      video.play().catch(() => undefined)
    }
  }, [stream])

  function fullscreen() {
    videoRef.current?.requestFullscreen?.().catch(() => undefined)
  }

  const hasAudio = stream.getAudioTracks().length > 0

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {dropped ? (
            <Badge className="gap-1 border-0 bg-warning/15 text-warning-foreground hover:bg-warning/15">
              <WifiOff className="size-3 animate-pulse" aria-hidden="true" /> Reconnecting…
            </Badge>
          ) : (
            <Badge className="gap-1 border-0 bg-primary/15 text-primary hover:bg-primary/15">
              <CircleCheck className="size-3" aria-hidden="true" /> Live
            </Badge>
          )}
          <p className="text-sm font-semibold">{label}&rsquo;s screen</p>
          {hasAudio && (
            <span className="text-xs text-muted-foreground">with sound</span>
          )}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-9 gap-1.5"
            onClick={fullscreen}
          >
            <Maximize2 className="size-3.5" aria-hidden="true" /> Fullscreen
          </Button>
        </div>
        <div className="group relative mt-3 overflow-hidden rounded-xl border bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={muted}
            className="aspect-video w-full"
            aria-label={`Live screen shared by ${label}`}
          />
          {dropped && (
            <div
              role="status"
              className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-stage/70 text-center backdrop-blur-[3px]"
            >
              <span className="flex size-11 items-center justify-center rounded-full border border-warning/40 bg-warning/15 text-warning">
                <WifiOff className="size-5 animate-pulse" aria-hidden="true" />
              </span>
              <p className="px-4 text-sm font-semibold text-warning">
                The link to {label} dropped. Bringing the screen back…
              </p>
              <p className="max-w-xs px-4 text-xs leading-snug text-stage-muted">
                The connection re-establishes itself automatically; this overlay
                clears the moment the picture returns.
              </p>
            </div>
          )}
          <AnnotationOverlay />
          {hasAudio && (
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              aria-pressed={muted}
              aria-label="Mute/unmute screen sound"
              title={muted ? 'Unmute screen sound' : 'Mute screen sound'}
              className="absolute bottom-2 right-2 z-40 inline-flex size-9 items-center justify-center rounded-full bg-black/60 text-white opacity-100 backdrop-blur transition-opacity hover:bg-black/80 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            >
              {muted ? (
                <VolumeX className="size-4" aria-hidden="true" />
              ) : (
                <Volume2 className="size-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
