'use client'

// ContinueDevice — cross-device continue (Q3). The button lives in the
// ToolActions row, so every tool page can hand the same tool to the phone
// in one scan. Two honest layers:
//
//   1. "Open this tool there" — the QR carries the tool address and nothing
//      else. No file, no settings, no session: scanning opens the tool on
//      the other device and nothing crosses the relay at all.
//
//   2. "Also send the file" (only when the tool published one) — the file
//      travels the same relay path Drop uses (chunked through room memory,
//      50 MB per-file cap, nothing written to disk, room expires with its
//      24 h TTL). The QR becomes the join link; the receiving device opens
//      the session, takes the file from Drop and opens it in the matching
//      tool with the same "open in" handoff Drop rows already carry.
//
// The relay only ever holds what an explicit send puts in it — the QR line
// is metadata-free, and the file line says so in the same breath.

import { useCallback, useEffect, useRef, useState } from 'react'
import QrCode from 'react-qr-code'
import { Smartphone, LoaderCircle, CircleX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { createSession } from '@/lib/api'
import { joinUrl } from '@/lib/code'
import { detectDevice, RoomClient } from '@/lib/room-client'
import { clearContinueFile, getContinueFile } from '@/lib/continue-file'
import { loadProfileName } from '@/lib/store'

/** Same cap the relay enforces per file (room-client + relay constants). */
const MAX_FILE_BYTES = 50 * 1024 * 1024

type Phase =
  | { step: 'idle' }
  | { step: 'sending'; sent: number; total: number }
  | { step: 'waiting' }
  | { step: 'error'; message: string }

export function ContinueDevice({ appId }: { appId: string }) {
  const [open, setOpen] = useState(false)
  const [hasFile, setHasFile] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [sessionUrl, setSessionUrl] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>({ step: 'idle' })
  const clientRef = useRef<RoomClient | null>(null)

  // The tool publishes its current file into the continue store; the probe
  // is deferred so a server-rendered page never reads client state during
  // render (the repo's deferred-check pattern).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = getContinueFile()
      setHasFile(Boolean(f))
      setFileName(f?.name ?? null)
    }, 0)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    return () => {
      // Leaving the page (or closing while mid-send) takes the room socket
      // down with it — an abandoned relay room sweeps itself via the TTL.
      clientRef.current?.disconnect()
      clientRef.current = null
    }
  }, [])

  const stopRoom = useCallback(() => {
    clientRef.current?.disconnect()
    clientRef.current = null
  }, [])

  async function sendAlong() {
    const file = getContinueFile()
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setPhase({
        step: 'error',
        message:
          'the file is over 50 MB — the relay room cap for a transfer. Send it from the Share tab instead.',
      })
      return
    }
    setPhase({ step: 'sending', sent: 0, total: 1 })
    try {
      const session = await createSession('share')
      const client = new RoomClient(session.code, {
        name: loadProfileName() || 'this device',
        device: detectDevice(),
      })
      clientRef.current = client
      const fileId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`
      const onConn = (payload: unknown) => {
        if (payload !== 'connected') return
        cleanup()
        void client
          .sendFile(file, fileId, (sent, total) => {
            setPhase({ step: 'sending', sent, total })
            if (sent >= total) {
              setPhase({ step: 'waiting' })
              setSessionUrl(
                `${window.location.origin}${joinUrl(session.code)}`,
              )
            }
          })
          .catch((err: unknown) => {
            setPhase({
              step: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'the transfer didn\u2019t finish — try again.',
            })
          })
      }
      const unsub = client.on('conn', onConn)
      const cleanup = () => unsub()
    } catch (err) {
      setPhase({
        step: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'could not open the handoff room — try again.',
      })
    }
  }

  function close() {
    stopRoom()
    setSessionUrl(null)
    setPhase({ step: 'idle' })
    setOpen(false)
  }

  const toolUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/${appId}` : `/${appId}`

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        if (!v) close()
        else setOpen(true)
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-11 md:h-9 gap-1.5 bg-transparent"
          title="Continue on your phone"
          aria-label="Continue on your phone — show a QR"
          data-testid="continue-device-open"
        >
          <Smartphone className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Continue on your phone</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div className="text-sm font-medium">Continue on another device</div>
        <div className="flex justify-center rounded-lg border bg-background p-3">
          <div
            role="img"
            aria-label={
              sessionUrl
                ? 'QR code — scan to open the session and pick up the file'
                : 'QR code — scan to open this tool on the other device'
            }
          >
            <QrCode value={sessionUrl ?? toolUrl} size={160} />
          </div>
        </div>
        {sessionUrl ? (
          <p className="text-xs text-muted-foreground" role="status">
            Scan this on the other device to open the session — the file is
            waiting in its Drop tab, with an &quot;open in {appId}&quot; handoff on
            the row.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Scan to open {appId} on your phone or tablet. The QR carries the
            tool address only — nothing about this device crosses the relay.
          </p>
        )}
        {hasFile && !sessionUrl && (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="text-xs font-medium">
              Also send the file
              {fileName ? (
                <span className="font-normal text-muted-foreground"> — {fileName}</span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              The file rides the relay in room memory only — 50 MB cap, nothing
              written to disk, the room expires after 24 h.
            </p>
            {phase.step === 'sending' ? (
              <div className="flex items-center gap-2 text-xs" role="status">
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                <span>
                  sending {phase.sent}/{phase.total} chunks — keep this tab open
                </span>
              </div>
            ) : phase.step === 'error' ? (
              <p className="text-xs text-destructive" role="alert">
                {phase.message}
              </p>
            ) : (
              <Button
                size="sm"
                className="h-11 md:h-9 w-full gap-1.5"
                onClick={() => void sendAlong()}
                data-testid="continue-device-send"
              >
                <Smartphone className="size-4" aria-hidden="true" />
                Open the handoff room
              </Button>
            )}
          </div>
        )}
        {phase.step === 'waiting' && (
          <p className="text-xs" role="status">
            <span className="font-medium">File is waiting.</span> The transfer
            holds while this tab stays open; closing it frees the room early.
          </p>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-11 md:h-9 w-full gap-1.5 text-muted-foreground"
          onClick={close}
          data-testid="continue-device-close"
        >
          <CircleX className="size-4" aria-hidden="true" />
          Close
        </Button>
      </PopoverContent>
    </Popover>
  )
}
