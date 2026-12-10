'use client'

// GIF Loop Count — change how many times an animated GIF repeats, without
// re-encoding a single frame. The tool reads the file's bytes, finds (or
// inserts) the Netscape Application Extension loop block — signature
// 0x21 0xFF 0x0B + "NETSCAPE2.0" + sub-block 03 01 lo hi 00 — and rewrites
// the little-endian u16 loop count in place. Forever is lo=hi=0; a fixed
// count is that number. When the block is absent, a fresh 19-byte block is
// inserted right after the Logical Screen Descriptor + Global Color Table
// (computed from the flags byte). Everything except the loop count stays
// byte-for-byte identical — no engine, no encode, a synchronous patch.

import { useEffect, useRef, useState } from 'react'
import { Download, Frame, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type GifLoopMode = 'forever' | 'fixed'

interface GifLoopSettings {
  mode: GifLoopMode
  /** Fixed repeat count, 1–100. */
  count: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: GifLoopSettings = {
  mode: 'forever',
  count: 3,
}

const NETSCAPE = 'NETSCAPE2.0'
/** Byte length of a complete loop block: 3 signature + 11 app name + 5 sub-block. */
const LOOP_BLOCK_LEN = 19

interface GifInfo {
  /** Offset of the little-endian loop-count u16, or null when absent. */
  loopOffset: number | null
  loopCount: number | null
  width: number
  height: number
  /** Insertion point for a fresh block when the GIF carries none. */
  insertAt: number
}

interface PatchResult {
  blob: Blob
  filename: string
  inserted: boolean
}

function isGif(bytes: Uint8Array): boolean {
  if (bytes.length < 6) return false
  const head = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5])
  return head === 'GIF89a' || head === 'GIF87a'
}

/** Honest phrasing for the loop count the file carries right now. */
function loopText(count: number | null): string {
  if (count === null) return 'no loop block — most players play it once'
  if (count === 0) return 'repeats forever'
  return count === 1 ? 'repeats 1 time' : `repeats ${count} times`
}

/** Read the logical screen descriptor (bytes 6–9, little-endian), compute
 *  the insertion point after header + LSD + optional global color table,
 *  and locate the first Netscape loop block, if any. */
function scanGif(bytes: Uint8Array): GifInfo | null {
  if (bytes.length < 13) return null
  const width = bytes[6] | (bytes[7] << 8)
  const height = bytes[8] | (bytes[9] << 8)
  const flags = bytes[10]
  const gctSize = (flags & 0x80) !== 0 ? 3 * 2 ** ((flags & 0x07) + 1) : 0
  const insertAt = 6 + 7 + gctSize
  let loopOffset: number | null = null
  for (let i = 0; i + LOOP_BLOCK_LEN <= bytes.length; i++) {
    if (bytes[i] !== 0x21 || bytes[i + 1] !== 0xff || bytes[i + 2] !== 0x0b) continue
    let sig = true
    for (let k = 0; k < 11; k++) {
      if (bytes[i + 3 + k] !== NETSCAPE.charCodeAt(k)) {
        sig = false
        break
      }
    }
    if (!sig || bytes[i + 14] !== 0x03 || bytes[i + 15] !== 0x01 || bytes[i + 18] !== 0x00) continue
    loopOffset = i + 16
    break
  }
  return {
    loopOffset,
    loopCount: loopOffset === null ? null : bytes[loopOffset] | (bytes[loopOffset + 1] << 8),
    width,
    height,
    insertAt,
  }
}

/** Overwrite the loop u16 in place, or splice a fresh 19-byte block in after
 *  the LSD + GCT when the file has none. Every other byte is preserved. */
function patchLoop(bytes: Uint8Array, info: GifInfo, count: number): { bytes: Uint8Array; inserted: boolean } {
  const lo = count & 0xff
  const hi = (count >> 8) & 0xff
  if (info.loopOffset !== null) {
    const next = bytes.slice()
    next[info.loopOffset] = lo
    next[info.loopOffset + 1] = hi
    return { bytes: next, inserted: false }
  }
  const next = new Uint8Array(bytes.length + LOOP_BLOCK_LEN)
  next.set(bytes.subarray(0, info.insertAt), 0)
  const block = new Uint8Array(LOOP_BLOCK_LEN)
  block[0] = 0x21
  block[1] = 0xff
  block[2] = 0x0b
  for (let k = 0; k < 11; k++) block[3 + k] = NETSCAPE.charCodeAt(k)
  block[14] = 0x03
  block[15] = 0x01
  block[16] = lo
  block[17] = hi
  block[18] = 0x00
  next.set(block, info.insertAt)
  next.set(bytes.subarray(info.insertAt), info.insertAt + LOOP_BLOCK_LEN)
  return { bytes: next, inserted: true }
}

export function GifLoopTool() {
  // mode + fixed count, persisted in this browser (sow-gifloop-settings-v1)
  // and restored on mount. The GIF file itself is never persisted.
  const [settings, set] = useToolSettings('gifloop', DEFAULTS)
  const { mode, count } = settings

  const [gifFile, setGifFile] = useState<File | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [info, setInfo] = useState<GifInfo | null>(null)
  const [result, setResult] = useState<PatchResult | null>(null)
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const previewUrlRef = useRef('')

  // Mint/revoke the preview's object URL with the house deferred pattern.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = result ? URL.createObjectURL(result.blob) : ''
      const old = previewUrlRef.current
      previewUrlRef.current = next
      setPreviewUrl(next)
      if (old) URL.revokeObjectURL(old)
    }, 0)
    return () => window.clearTimeout(t)
  }, [result])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  async function acceptGif(next: File | null) {
    setGifFile(next)
    setBytes(null)
    setInfo(null)
    setResult(null)
    setError('')
    if (!next) return
    try {
      const raw = new Uint8Array(await next.arrayBuffer())
      if (!isGif(raw)) {
        setError('That file is not a GIF — its first six bytes are not the GIF89a or GIF87a signature. Nothing was changed.')
        return
      }
      const found = scanGif(raw)
      if (!found) {
        setError('That file is too small to be a readable GIF. Nothing was changed.')
        return
      }
      setBytes(raw)
      setInfo(found)
    } catch {
      setError('Could not read that file in this tab — try again.')
    }
  }

  // Synchronous patch — no engine, no async work, an honest try/catch.
  function run() {
    if (!gifFile || !bytes || !info) return
    setError('')
    try {
      const target = mode === 'forever' ? 0 : Math.min(100, Math.max(1, Math.round(count)))
      const patched = patchLoop(bytes, info, target)
      const blob = new Blob([patched.bytes.buffer as ArrayBuffer], { type: 'image/gif' })
      setResult({
        blob,
        filename: `${gifFile.name.replace(/\.gif$/i, '') || 'gif'}-loop-${mode === 'forever' ? 'forever' : target}.gif`,
        inserted: patched.inserted,
      })
    } catch {
      setError('The loop count could not be patched in this tab — the GIF may be malformed.')
    }
  }

  const targetText = mode === 'forever' ? 'repeats forever' : `repeats ${Math.min(100, Math.max(1, Math.round(count)))} times`

  return (
    <div className="flex flex-col gap-4" data-testid="gif-loop-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Frame className="h-4 w-4" aria-hidden="true" /> No encode — the loop count is patched in the file&apos;s bytes.
        </span>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => void acceptGif(files[0] ?? null)}
          accept=".gif,image/gif"
          multiple={false}
          title="Drop a GIF to change its loop count"
          hint="Lossless byte patch — frames are never touched, nothing uploads"
        />

        {gifFile && info && bytes && (
          <div role="status" className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 px-3 py-2 text-sm" data-testid="gif-loop-file">
            <p data-testid="gif-loop-dims">
              {gifFile.name} — {formatBytes(gifFile.size)} — {info.width}×{info.height} (read from the logical screen descriptor)
            </p>
            <p className="text-xs text-muted-foreground" data-testid="gif-loop-current">
              Current loop: {loopText(info.loopCount)}
            </p>
          </div>
        )}

        <div>
          <Label>New loop behavior</Label>
          <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Loop behavior">
            <button
              type="button"
              aria-pressed={mode === 'forever'}
              onClick={() => set({ mode: 'forever' })}
              data-testid="gif-loop-mode-forever"
              className={
                mode === 'forever'
                  ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                  : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Forever
            </button>
            <button
              type="button"
              aria-pressed={mode === 'fixed'}
              onClick={() => set({ mode: 'fixed' })}
              data-testid="gif-loop-mode-fixed"
              className={
                mode === 'fixed'
                  ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                  : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
              }
            >
              Fixed count
            </button>
          </div>
          {mode === 'fixed' && (
            <div className="mt-3">
              <Label htmlFor="gif-loop-count">Repeats (1–100)</Label>
              <Input
                id="gif-loop-count"
                type="number"
                min={1}
                max={100}
                step={1}
                value={count}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (Number.isFinite(n)) set({ count: Math.min(100, Math.max(1, Math.round(n))) })
                }}
                className="mt-2 w-28"
                aria-label="How many times the GIF repeats, 1 to 100"
                data-testid="gif-loop-count"
              />
            </div>
          )}
          <p className="mt-1.5 text-xs text-muted-foreground" data-testid="gif-loop-target">
            The patched GIF will {targetText}. If the file has no loop block, a fresh one is inserted after the color table.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={run} disabled={!gifFile || !info} data-testid="gif-loop-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> Patch the loop count
          </Button>
          {!gifFile && (
            <p className="text-xs text-muted-foreground">Instant — no engine to load, the bytes are patched the moment you click.</p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" data-testid="gif-loop-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {result && (
        <div role="status" className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm" data-testid="gif-loop-result">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium" data-testid="gif-loop-result-meta">
              Loop count rewritten — {formatBytes(result.blob.size)}
              {result.inserted ? ' (+19 bytes for the new loop block)' : ' (same size)'}
            </span>
            <Button size="sm" className="min-h-[44px]" onClick={() => downloadBlob(result.blob, result.filename)} data-testid="gif-loop-download">
              <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Download
            </Button>
          </div>
          {previewUrl && (
            // patched GIF blob preview rendered inline — not a served image
            <img
              src={previewUrl}
              alt="Patched GIF playing with its new loop count"
              className="max-h-80 w-auto self-start rounded-lg border bg-muted"
              data-testid="gif-loop-preview"
            />
          )}
          <p className="text-xs text-muted-foreground">
            Lossless — every byte except the loop count is untouched. {mode === 'forever' ? 'Forever is loop count 0, as the spec means it.' : 'No encode happened, so the frames are identical.'}
          </p>
        </div>
      )}

      <PrivacyStrip detail="The loop count is patched directly in the GIF's bytes inside this tab — nothing uploads and no engine loads. Only the forever/fixed choice and count are stored (sow-gifloop-settings-v1, never the file)." />
    </div>
  )
}

export default GifLoopTool
