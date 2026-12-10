'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { format } from 'date-fns'
import {
  CircleAlert,
  CircleCheck,
  ClipboardPaste,
  Download,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  ArrowUpRight,
  Monitor,
  Music,
  RotateCcw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { chunksAreComplete, chunksToBlob, formatBytes } from '@/lib/file-blob'
import { CHUNK_SIZE } from '@/lib/room-client'
import { peekIncoming, setIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'
import { appForFile } from '@/lib/file-handoff'
import { usePlatform } from '@/lib/store'
import { toast } from 'sonner'

export interface RoomFile {
  fileId: string
  name: string
  /** Relative path incl. root folder (Folder Share only). */
  relPath?: string
  /** Logical bucket (e.g. "presentation") — filtered out of general file lists. */
  slot?: string
  /** Stable per-tab sender id (attribution of "mine"). */
  ownerId?: string
  size: number
  type: string
  chunkCount: number
  chunks: (string | null)[]
  received: number
  complete: boolean
  from: string
  device: string
  at: string
  mine: boolean
  sendProgress?: number
  error?: string
  /** Lean snapshots only: payload bytes the relay already stores (base64
   *  lengths — roughly 4/3 of the file size, so never compared to `size`.
   *  `complete` is the authoritative "sender finished" signal; this is a
   *  corroboration that a full copy sits on the relay, ready to pull). */
  receivedBytes?: number
}

/**
 * Kicks the lean-snapshot download for one file (RoomClient.pullFile's pull
 * loop). The panel never touches the socket itself — the session view owns
 * the client and mounts the provider around it; rows only trigger a pull
 * and then read progress off the same chunk state live transfers update.
 */
export type PullFileFn = (fileId: string) => Promise<void>

const PullFileContext = createContext<PullFileFn | null>(null)

export function PullFileProvider({ value, children }: { value: PullFileFn; children: ReactNode }) {
  return <PullFileContext.Provider value={value}>{children}</PullFileContext.Provider>
}

function usePullFile(): PullFileFn | null {
  return useContext(PullFileContext)
}

/**
 * A row whose chunks this device never received: metadata-only snapshot
 * rows (lean join), and rows that finished a transfer this device joined
 * mid-way — live chunks covered only the tail, so Save must stay blocked
 * until a pull fills the rest. The sender's own completed sends are
 * excluded: sendProgress reached 1 here, the file lives on the sender's
 * disk, and the row keeps its historical "Delivered" state (chunk payloads
 * never route back through the sender).
 */
function isPullNeeded(file: RoomFile): boolean {
  if (!file.complete) return false
  if (file.mine && (file.sendProgress ?? 0) >= 1) return false
  return !chunksAreComplete(file.chunks, file.chunkCount)
}

function typeIcon(type: string) {
  const cls = 'size-5 text-muted-foreground'
  if (type.startsWith('image/')) return <ImageIcon className={cls} />
  if (type.startsWith('audio/')) return <Music className={cls} />
  if (type.startsWith('text/') || type.includes('pdf') || type.includes('document')) return <FileText className={cls} />
  return <FileIcon className={cls} />
}

/** Type → file name for clipboard payloads, which arrive nameless. */
function clipboardFileName(type: string): string {
  const ext = type.split('/')[1]?.replace(/[^a-z0-9]/g, '') || 'bin'
  return `pasted-${Date.now()}.${ext}`
}

interface DropPanelProps {
  files: RoomFile[]
  onSendFiles: (files: FileList | File[]) => Promise<void>
  onRemove: (fileId: string) => Promise<void>
  /** Re-send one failed transfer from this device's retry queue. */
  onRetry?: (fileId: string) => Promise<void>
  /** Retry every failed transfer that originated here. */
  onRetryAll?: () => Promise<void>
  connected: boolean
}

export function DropPanel({ files, onSendFiles, onRemove, onRetry, onRetryAll, connected }: DropPanelProps) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  // Count of files adopted from the share mailbox in the most recent
  // hand-off — surfaced as a quiet status line (drop-adopt-shared) so the
  // moment is real in the DOM, not just a toast that disappears.
  const [adoptedCount, setAdoptedCount] = useState<number | null>(null)

  // Q3 share handoff — files that arrived from outside the app (OS share
  // target, PWA file launch) are adopted on mount and on every mailbox
  // change, and routed through the SAME onSendFiles path the dropzone uses:
  // the 50 MB per-file check and every other pre-send rule in the session
  // view apply unchanged. The panel does not own the send list (the session
  // view does), so adoption is only possible while a Share session is open;
  // a payload that lands on a tool page waits in the mailbox until then.
  const sendRef = useRef(onSendFiles)
  useEffect(() => {
    sendRef.current = onSendFiles
  }, [onSendFiles])
  useEffect(() => {
    const adoptShared = () => {
      const incoming = peekIncoming()
      if (!incoming?.files?.length) return
      const payload = takeIncoming()
      const shared = payload?.files ?? []
      if (!shared.length) return
      queueMicrotask(() => {
        void sendRef.current(shared)
        setAdoptedCount(shared.length)
        toast.info(
          shared.length === 1
            ? '1 file added from your share'
            : `${shared.length} files added from your share`,
        )
        // A share can carry text alongside files; the Files tab took the
        // whole payload, so the text part is re-queued for the text panel.
        const rest = { text: payload?.text, title: payload?.title, url: payload?.url }
        if (rest.text || rest.title || rest.url) setIncoming(rest)
      })
    }
    adoptShared()
    return subscribeIncoming(adoptShared)
  }, [])

  const totalBytes = useMemo(() => files.reduce((sum, f) => sum + f.size, 0), [files])
  // "Delivered" means the row reached its final state for this device:
  // every chunk merged locally — or a transfer this device itself sent to
  // completion (the sender's copy is the source; the chunks never route
  // back through the sender). Metadata-only lean rows are honest about not
  // being here yet.
  const isLocallyReady = useCallback(
    (f: RoomFile) =>
      f.complete &&
      (chunksAreComplete(f.chunks, f.chunkCount) || (f.mine && (f.sendProgress ?? 0) >= 1)),
    [],
  )
  const doneCount = useMemo(() => files.filter(isLocallyReady).length, [files, isLocallyReady])
  // Failed OUTGOING transfers only — a failed pull keeps its own Download
  // trigger and must not be swept into the send-retry queue.
  const failedMine = useMemo(
    () => files.filter((f) => f.error && f.mine && !isPullNeeded(f)),
    [files],
  )

  // Done-state summary: first transfer start → last completion, measured
  // locally. Completion times are sampled when a row flips complete (the
  // effect runs a tick later, so the figure is honest "~" seconds).
  const doneAtRef = useRef<Map<string, number>>(new Map())
  const [doneElapsed, setDoneElapsed] = useState<string | null>(null)
  useEffect(() => {
    // Deferred to a microtask (house pattern for snapshot-style hydration):
    // keeps the lint clean on synchronous setState inside the effect body.
    queueMicrotask(() => {
      if (files.length === 0 || !files.every(isLocallyReady)) {
        setDoneElapsed(null)
        return
      }
      const present = new Set(files.map((f) => f.fileId))
      for (const id of doneAtRef.current.keys()) {
        if (!present.has(id)) doneAtRef.current.delete(id)
      }
      const now = Date.now()
      for (const f of files) if (!doneAtRef.current.has(f.fileId)) doneAtRef.current.set(f.fileId, now)
      const startMs = Math.min(...files.map((f) => new Date(f.at).getTime()))
      const endMs = Math.max(...files.map((f) => doneAtRef.current.get(f.fileId) ?? now))
      const seconds = (endMs - startMs) / 1000
      setDoneElapsed(
        seconds < 1
          ? 'under a second'
          : seconds < 60
            ? `~${Math.round(seconds)} s`
            : `~${Math.floor(seconds / 60)} m ${Math.round(seconds % 60)} s`,
      )
    })
  }, [files, isLocallyReady])

  function handleFiles(list: FileList | File[] | null) {
    if (!list) return
    void onSendFiles(list)
  }

  // Paste-to-send via the button: clipboard.read() works without focus, so
  // this is the reliable path when nothing inside the panel is focused.
  // Guarded hard — clipboard.read rejects without permission or outside a
  // user gesture, and the failure says exactly that instead of pretending.
  async function pasteFromClipboard() {
    try {
      const items = await navigator.clipboard.read()
      const files: File[] = []
      for (const item of items) {
        for (const type of item.types) {
          // Clipboard items carry named text flavors plus the real file
          // payloads — anything beyond text is a file (screenshots arrive
          // as image/png).
          if (type.startsWith('text/')) continue
          const blob = await item.getType(type)
          files.push(new File([blob], clipboardFileName(type), { type }))
        }
      }
      if (files.length > 0) {
        handleFiles(files)
      } else {
        toast.info('No files on the clipboard — copy a file or a screenshot first.')
      }
    } catch {
      toast.error('Your browser blocked clipboard access, paste manually instead (Ctrl+V / long-press).')
    }
  }

  return (
    <div
      className="space-y-4"
      tabIndex={-1}
      onPaste={(e) => {
        // Paste-to-send (cobalt-style): with focus anywhere inside this
        // panel — clicking it once is enough — a clipboard that holds files
        // routes into the same send path the dropzone uses. One handler on
        // the root catches pastes aimed at the dropzone, the rows and the
        // button alike, because the paste event bubbles; a second handler
        // on the dropzone would send every clipboard payload twice.
        const list = e.clipboardData.files
        if (list.length > 0) {
          e.preventDefault()
          handleFiles(list)
        }
      }}
    >
      {/* dropzone */}
      {adoptedCount !== null && (
        <p
          data-testid="drop-adopt-shared"
          role="status"
          className="sr-only"
        >
          {adoptedCount === 1
            ? '1 file added from your share'
            : `${adoptedCount} files added from your share`}
        </p>
      )}
      <div
        role="button"
        tabIndex={0}
        aria-label="Add files to send"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-visible:outline-2 focus-visible:outline-ring',
          dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-muted/30',
        )}
      >
        <p className="text-sm font-medium">
          Drop files here, or <span className="text-primary underline underline-offset-2">browse</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Up to 50 MB per file · 80 MB total per session · they go straight to the other devices in
          this session
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          aria-label="Choose files to send"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {/* paste — the always-works path (no focus needed) next to the dropzone */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button
          variant="outline"
          size="sm"
          className="h-11 gap-1.5 px-4"
          onClick={() => void pasteFromClipboard()}
          aria-label="Paste files from the clipboard"
        >
          <ClipboardPaste className="size-4" aria-hidden="true" /> Paste
        </Button>
        <p className="max-w-sm text-xs text-muted-foreground">
          Paste files copied to your clipboard — screenshots included.
        </p>
      </div>

      {/* summary — delivered/failed at a glance, with the queue-wide retry */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-muted/30 px-4 py-3 text-xs">
          <span className="flex items-center gap-1.5 font-medium">
            <FileIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {files.length} {files.length === 1 ? 'file' : 'files'} · {formatBytes(totalBytes)}
          </span>
          <span className="text-muted-foreground">
            {doneCount}/{files.length} delivered
          </span>
          {failedMine.length > 0 && (
            <span className="font-medium text-destructive">{failedMine.length} failed</span>
          )}
          {failedMine.length > 0 && onRetryAll && (
            <Button
              variant="outline"
              size="sm"
              className="ml-auto h-8 gap-1.5"
              onClick={() => void onRetryAll()}
              disabled={!connected}
              title={connected ? 'Send every failed file again' : 'Reconnect to the session first'}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Retry failed
            </Button>
          )}
        </div>
      )}

      {/* done-state summary — every transfer in the current batch landed */}
      {doneElapsed && (
        <div
          data-testid="drop-done-summary"
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-positive/40 bg-positive/10 px-4 py-3 text-xs font-medium text-positive"
        >
          <CircleCheck className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            All {files.length} {files.length === 1 ? 'file' : 'files'} delivered ·{' '}
            {formatBytes(totalBytes)} · in {doneElapsed}
          </span>
          <span className="font-normal text-positive/80">
            Save anything you need — files vanish when the session ends.
          </span>
        </div>
      )}

      {/* transfers */}
      {files.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="text-sm font-medium">No transfers yet</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Add a file here and it lands on every other device in the session (phone to computer,
            computer to phone, any mix). Nothing is uploaded to cloud storage.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5" role="list">
          {files.map((f) => (
            <FileRow
              key={f.fileId}
              file={f}
              onRemove={() => onRemove(f.fileId)}
              onRetry={onRetry}
              connected={connected}
            />
          ))}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CircleAlert className="size-3.5" aria-hidden="true" />
        Files live only in this session and are discarded when it ends or expires. Keep the tab
        open on both devices until a transfer finishes. Transfers pause when a device sleeps —
        the session reconnects on its own, and Retry failed sends any file that did not finish.
      </p>
    </div>
  )
}

function FileRow({
  file,
  onRemove,
  onRetry,
  connected,
}: {
  file: RoomFile
  onRemove: () => void
  onRetry?: (fileId: string) => Promise<void>
  connected: boolean
}) {
  const isImage = file.type.startsWith('image/')
  const canRetry = Boolean(file.error && file.mine && onRetry)
  // Metadata-only snapshot row: the sender finished, the chunks live on the
  // relay, and this device has none of them yet — Save stays blocked until a
  // pull fills the row.
  const pullNeeded = isPullNeeded(file)
  const onPull = usePullFile()
  const [pulling, setPulling] = useState(false)
  const downloading = pullNeeded && pulling

  // Build a downloadable/previewable object URL once the file is complete.
  // Chunks decode independently (see file-blob.ts for why joining base64
  // strings would corrupt every multi-chunk file).
  // useMemo (not an effect) so we never set state during render commitment.
  const objUrl = useMemo(() => {
    if (!file.complete) return null
    if (!chunksAreComplete(file.chunks, file.chunkCount)) return null
    const blob = chunksToBlob(file.chunks, file.type)
    return blob ? URL.createObjectURL(blob) : null
  }, [file.complete, file.chunks, file.chunkCount, file.type])

  // Revoke the object URL when it changes or the row unmounts.
  useEffect(() => {
    if (!objUrl) return
    return () => URL.revokeObjectURL(objUrl)
  }, [objUrl])

  const receivedPct = Math.min(100, Math.round((file.received / Math.max(1, file.chunkCount)) * 100))
  const sendPct = Math.min(100, Math.round((file.sendProgress ?? 0) * 100))

  // Q3 handoff: once this device holds the bytes, a tool that can open the
  // file gets an "open in" chip. Only when a match exists — the chip never
  // promises a tool that is not there — and never for metadata-only rows
  // (nothing to open until the bytes are pulled).
  const openTool = objUrl ? appForFile(file.name) : null

  // Byte counts from the chunk ledger: chunks travel in order (the sender
  // awaits each ack), so received/sent chunks × CHUNK_SIZE is exact except
  // for the final partial chunk — capped at the file size either way.
  const receivedBytes = Math.min(file.received * CHUNK_SIZE, file.size)
  const sentChunks = Math.round((file.sendProgress ?? 0) * file.chunkCount)
  const sentBytes = Math.min(sentChunks * CHUNK_SIZE, file.size)
  const transferring = !file.complete && !file.error
  const bytesLabel = file.mine
    ? `${formatBytes(sentBytes)} of ${formatBytes(file.size)}`
    : `${formatBytes(receivedBytes)} of ${formatBytes(file.size)}`
  const inflightBytes = file.mine ? sentBytes : receivedBytes

  const status = useMemo(() => {
    if (pullNeeded && file.error) return { label: file.error, tone: 'text-destructive' }
    if (downloading) {
      return { label: `Downloading · ${bytesLabel} · ${receivedPct}%`, tone: 'text-muted-foreground' }
    }
    if (pullNeeded) return { label: 'Ready to download', tone: 'text-primary' }
    if (file.error) return { label: file.error, tone: 'text-destructive' }
    if (file.complete) return { label: `Delivered · ${format(new Date(file.at), 'h:mm a')}`, tone: 'text-primary' }
    if (file.mine) return { label: `Sending · ${bytesLabel} · ${sendPct}%`, tone: 'text-muted-foreground' }
    return { label: `Receiving · ${bytesLabel} · ${receivedPct}%`, tone: 'text-muted-foreground' }
  }, [
    pullNeeded,
    downloading,
    file.error,
    file.complete,
    file.at,
    file.mine,
    sendPct,
    receivedPct,
    bytesLabel,
  ])

  const progress = file.mine ? sendPct : receivedPct

  // Live rate + honest ETA, computed from the same progress updates that
  // move the ledger bytes. The first sample of each flight (send, receive,
  // pull — each restarts the clock) anchors elapsed time; rate is moved
  // bytes ÷ elapsed, and the ETA is remaining bytes ÷ rate. Both labels
  // render only when the math has real movement after a full second — a
  // stalled or just-started transfer shows nothing rather than an invented
  // number. The 1 s ticker keeps the ETA counting down between events.
  const [, setTick] = useState(0)
  const rateAnchorRef = useRef<{ bytes: number; at: number } | null>(null)
  const ratePhaseRef = useRef<'send' | 'receive' | 'pull' | null>(null)
  const rateActive = transferring || downloading

  useEffect(() => {
    if (!rateActive) return
    const timer = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(timer)
  }, [rateActive])

  useEffect(() => {
    const phase = transferring ? (file.mine ? 'send' : 'receive') : downloading ? 'pull' : null
    const anchor = rateAnchorRef.current
    if (phase === null) {
      rateAnchorRef.current = null
    } else if (anchor === null || phase !== ratePhaseRef.current || inflightBytes < anchor.bytes) {
      rateAnchorRef.current = { bytes: inflightBytes, at: Date.now() }
    }
    ratePhaseRef.current = phase
  }, [transferring, downloading, file.mine, inflightBytes])

  let rateLabel: string | null = null
  let etaLabel: string | null = null
  if (rateActive && rateAnchorRef.current) {
    const anchor = rateAnchorRef.current
    const elapsedS = (Date.now() - anchor.at) / 1000
    const movedBytes = inflightBytes - anchor.bytes
    if (elapsedS >= 1 && movedBytes > 0) {
      const bps = movedBytes / elapsedS
      rateLabel = `≈ ${formatBytes(bps)}/s`
      const remainingBytes = Math.max(0, file.size - inflightBytes)
      if (remainingBytes > 0) {
        const etaS = remainingBytes / bps
        etaLabel =
          etaS < 60
            ? `~${Math.max(1, Math.round(etaS))}s left`
            : `~${Math.floor(etaS / 60)} m ${Math.round(etaS % 60)} s left`
      }
    }
  }

  return (
    <Card role="listitem" data-testid={transferring ? 'drop-progress-row' : undefined}>
      <CardContent className="flex items-center gap-3 p-3.5">
        {isImage && objUrl ? (
          <img src={objUrl} alt={`Preview of ${file.name}`} className="size-12 shrink-0 rounded-lg border object-cover" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted/40">
            {typeIcon(file.type)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="truncate">{file.name}</span>
            <span className="shrink-0 text-xs font-normal text-muted-foreground">{formatBytes(file.size)}</span>
          </p>
          <p className={cn('mt-0.5 flex items-center gap-1.5 text-xs', status.tone)}>
            {file.mine ? (
              <>
                <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                You → {file.complete ? 'session' : 'sending'}
              </>
            ) : (
              <>
                {file.device === 'phone' ? (
                  <Smartphone className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                {file.from} → this device
              </>
            )}
            <span className="truncate">· {status.label}</span>
          </p>
          {(transferring || downloading) && (
            <Progress
              value={progress}
              className="mt-2 h-1.5"
              aria-label={`${status.label}`}
              data-testid="drop-progress-bar"
            />
          )}
          {(transferring || downloading) && (
            <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
              {`${bytesLabel} · ${progress}%${rateLabel ? ` · ${rateLabel}` : ''}${etaLabel ? ` · ${etaLabel}` : ''}`}
            </p>
          )}
          {pullNeeded && !downloading && !file.error && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Stored in this session — download it to keep a copy on this device.
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {openTool && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-[44px] gap-1.5"
              data-testid={`drop-open-in-${openTool.id}`}
              aria-label={`Open ${file.name} in ${openTool.name}`}
              title={`Open this file in ${openTool.name}`}
              onClick={() => {
                // Rebuild the local bytes: the object URL is a pointer, not
                // a blob. The File goes through the same mailbox the OS
                // share target uses, and the tool page adopts it on mount.
                const blob = chunksToBlob(file.chunks, file.type)
                if (!blob) return
                setIncoming({
                  files: [
                    new File([blob], file.name, {
                      type: file.type || 'application/octet-stream',
                    }),
                  ],
                })
                usePlatform.getState().openApp(openTool.id)
              }}
            >
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">open in {openTool.name}</span>
              <span className="sm:hidden">{openTool.name}</span>
            </Button>
          )}
          {canRetry && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => void onRetry?.(file.fileId)}
              disabled={!connected}
              title={connected ? 'Send this file again' : 'Reconnect to the session first'}
              aria-label={`Retry sending ${file.name}`}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> Retry
            </Button>
          )}
          {pullNeeded && !objUrl && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => {
                if (!onPull || pulling) return
                setPulling(true)
                // Errors surface as a row error + toast via the session view
                // handler; the button stays to let the pull be retried.
                onPull(file.fileId)
                  .catch(() => undefined)
                  .finally(() => setPulling(false))
              }}
              disabled={!connected || pulling || !onPull}
              title={
                !connected
                  ? 'Reconnect to the session first'
                  : pulling
                    ? 'Downloading from the session'
                    : 'Pull the shared copy into this device'
              }
              aria-label={`Download ${file.name}`}
            >
              <Download className="size-3.5" aria-hidden="true" /> Download
            </Button>
          )}
          {objUrl && (
            <a
              href={objUrl}
              download={file.name}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Download className="size-3.5" aria-hidden="true" /> Save
            </a>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9 text-muted-foreground hover:text-destructive" aria-label={`Remove ${file.name}`}>
                {file.mine && !file.complete ? <X className="size-4" /> : <Trash2 className="size-4" />}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove “{file.name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  {file.mine
                    ? 'It disappears from every device in the session, including yours.'
                    : 'It disappears from this device. Other devices keep their copy.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onRemove}>Remove</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}
