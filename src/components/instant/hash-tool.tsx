'use client'

// Hash & Verify — MD5/SHA checksums for files or text, computed locally.
// Files stream through the same chunked hasher as Batch Checksums (8 MB
// slices with a UI yield, WebCrypto fast path under 64 MB), so no file is
// ever held whole and the MD5 implementation never pads a full-size copy.
// SHA-512 has no streaming Web Crypto form: it is computed whole-file only
// up to 64 MB and left out above that, stated honestly in the UI. Text
// hashing is unaffected — text is small by nature.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Fingerprint, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { hashFile } from '@/components/instant/hash-file-batch-tool'

type Source = 'file' | 'text'
type Digests = { md5: string; sha1: string; sha256: string; sha512: string | null }

// ---------------------------------------------------------------- limits ---

// Same ceiling as Batch Checksums: even streaming 8 MB at a time, hashing
// more than this in a browser tab is not practical.
const FILE_CAP = 2 * 1024 ** 3
/** SHA-512 whole-file read is only done at or under this size. */
const SHA512_WHOLE_LIMIT = 64 * 1024 ** 2

// P2 wave: the digest list is a comparison — chips pick which algorithms to
// show side-by-side, each row carrying its own copy button and byte length.
// The selection only changes what is displayed, and the verify box below
// keeps checking every computed digest. All four are computed for text and
// for files up to 64 MB; past that SHA-512 is skipped (no streaming Web
// Crypto form) and the row says so.
type AlgoId = keyof Digests
const ALGO_META: Array<{ id: AlgoId; label: string; bytes: number }> = [
  { id: 'md5', label: 'MD5', bytes: 16 },
  { id: 'sha1', label: 'SHA-1', bytes: 20 },
  { id: 'sha256', label: 'SHA-256', bytes: 32 },
  { id: 'sha512', label: 'SHA-512', bytes: 64 },
]
const ALL_ALGO_IDS: AlgoId[] = ALGO_META.map((a) => a.id)

// Q1 settings memory — the algorithm choice ONLY. What is being hashed (text
// or file) is the payload and is never persisted; even the expected-checksum
// box stays session-only. Storing the chip selection means the next hash
// never needs the compare set re-ticked.
interface HashSettings {
  algos: AlgoId[]
}

const DEFAULTS: HashSettings = {
  algos: ['md5', 'sha1', 'sha256', 'sha512'],
}

// ------------------------------------------------------------------- MD5 ---
function md5(bytes: Uint8Array): string {
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const K = new Int32Array(64)
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32)

  const len = bytes.length
  const withPad = new Uint8Array((((len + 8) >> 6) + 1) << 6)
  withPad.set(bytes)
  withPad[len] = 0x80
  const bitLen = len * 8
  const dv = new DataView(withPad.buffer)
  dv.setUint32(withPad.length - 8, bitLen >>> 0, true)
  dv.setUint32(withPad.length - 4, Math.floor(bitLen / 2 ** 32), true)

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
  const M = new Int32Array(16)
  for (let block = 0; block < withPad.length; block += 64) {
    for (let i = 0; i < 16; i++) M[i] = dv.getInt32(block + i * 4, true)
    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let F: number, g: number
      if (i < 16) { F = (B & C) | (~B & D); g = i }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16 }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16 }
      else { F = C ^ (B | ~D); g = (7 * i) % 16 }
      F = (F + A + K[i] + M[g]) | 0
      A = D
      D = C
      C = B
      B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) | 0
    }
    a0 = (a0 + A) | 0
    b0 = (b0 + B) | 0
    c0 = (c0 + C) | 0
    d0 = (d0 + D) | 0
  }
  const out = new DataView(new ArrayBuffer(16))
  out.setInt32(0, a0, true)
  out.setInt32(4, b0, true)
  out.setInt32(8, c0, true)
  out.setInt32(12, d0, true)
  return [...new Uint8Array(out.buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function shaHex(algo: 'SHA-1' | 'SHA-256' | 'SHA-512', data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(algo, data as unknown as ArrayBuffer)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function computeAll(bytes: Uint8Array): Promise<Digests> {
  const [sha1, sha256, sha512] = await Promise.all([
    shaHex('SHA-1', bytes),
    shaHex('SHA-256', bytes),
    shaHex('SHA-512', bytes),
  ])
  return { md5: md5(bytes), sha1, sha256, sha512 }
}

// File path: MD5/SHA-1/SHA-256 come from the streaming hasher shared with
// Batch Checksums — 8 MB slices with a UI yield between them, so the page
// holds one chunk at a time and the MD5 state never pads a second copy.
// SHA-512 cannot stream through Web Crypto, so below 64 MB it takes one
// transient whole-file read; above that it is left out (the UI says so).
async function computeFileDigests(file: File): Promise<Digests> {
  const partial = await hashFile(file, ['md5', 'sha1', 'sha256'], () => {}, () => false)
  let sha512: string | null = null
  if (file.size <= SHA512_WHOLE_LIMIT) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    sha512 = await shaHex('SHA-512', bytes)
  }
  return {
    md5: partial.md5 ?? '',
    sha1: partial.sha1 ?? '',
    sha256: partial.sha256 ?? '',
    sha512,
  }
}

const HEX_RE = /^[0-9a-f]{32,128}$/i

export function HashTool() {
  const [source, setSource] = useState<Source>('file')
  const [text, setText] = useState('')
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null)
  const [digests, setDigests] = useState<Digests | null>(null)
  // Which digests the comparison shows — persisted, so a half-ticked set
  // survives a reload on purpose (the owner's no-re-entry rule). The old
  // reset-to-all on clear is gone: the user's choice is the state now.
  const [settings, set] = useToolSettings<HashSettings>('hash', DEFAULTS)
  const selected = useMemo(
    () => new Set(settings.algos.filter((a): a is AlgoId => ALL_ALGO_IDS.includes(a))),
    [settings.algos],
  )
  const [expected, setExpected] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // Digests are 32–128 hex characters — on a phone the row truncates long
  // SHA-512 digests. Wrap lets each row break onto as many lines as it needs.
  const [wrap, setWrap] = useState(false)

  const handleText = useCallback((value: string) => {
    setText(value)
    setFileInfo(null)
    if (!value) {
      setDigests(null)
      return
    }
    void (async () => {
      try {
        setDigests(await computeAll(new TextEncoder().encode(value)))
      } catch {
        setError('Hashing failed unexpectedly.')
      }
    })()
  }, [])

  const handleFile = useCallback(async (files: File[]) => {
    setError(null)
    setDigests(null)
    setExpected('')
    const file = files[0]
    if (!file) return
    if (file.size > FILE_CAP) {
      setError(
        `That file is ${formatBytes(file.size)} — this page caps at 2 GB, the same ceiling as Batch Checksums. Hashing streams in 8 MB chunks, but past 2 GB that is not practical in a browser tab. Use the command line (sha256sum, certutil) for anything bigger.`,
      )
      setFileInfo(null)
      return
    }
    setFileInfo({ name: file.name, size: file.size })
    setBusy(true)
    try {
      setDigests(await computeFileDigests(file))
    } catch {
      setError('Could not read that file — very large files can exceed this device\u2019s memory. Try a smaller one.')
      setFileInfo(null)
    } finally {
      setBusy(false)
    }
  }, [])

  function toggleAlgo(id: AlgoId) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    // Keep the stored order stable (ALGO_META order) so the compare list
    // reads the same after a restore.
    set({ algos: ALL_ALGO_IDS.filter((a) => next.has(a)) })
  }

  function copy(value: string, key: string) {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(key)
      setTimeout(() => setCopied(null), 1600)
    }).catch(() => toast.error('Copy failed — select the text and copy manually.'))
  }

  const expectedNorm = expected.trim().toLowerCase()
  const verification: 'match' | 'mismatch' | null =
    expectedNorm && digests && HEX_RE.test(expectedNorm)
      ? [digests.md5, digests.sha1, digests.sha256, digests.sha512].includes(expectedNorm)
        ? 'match'
        : 'mismatch'
      : null

  return (
    <div>
      {/* source switch */}
      <div className="mb-4 flex w-fit gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Hash source">
        {(['file', 'text'] as Source[]).map((s) => (
          <button
            key={s}
            aria-pressed={source === s}
            onClick={() => { setSource(s); setDigests(null); setFileInfo(null); setError(null) }}
            className={
              source === s
                ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
            }
          >
            {s === 'file' ? 'A file' : 'Text'}
          </button>
        ))}
      </div>

      {source === 'file' ? (
        <DropZone
          onFiles={(f) => void handleFile(f)}
          title="Drop the file to hash"
          hint="Any file type — ISO, ZIP, APK, whatever the publisher published a checksum for."
          multiple={false}
        />
      ) : (
        <div>
          <Label htmlFor="hash-text">Text to hash</Label>
          <Textarea
            id="hash-text"
            value={text}
            onChange={(e) => handleText(e.target.value)}
            placeholder="Paste anything — hashes update as you type"
            className="mt-2 min-h-28 max-h-64 overflow-y-auto font-mono text-base md:text-sm"
          />
        </div>
      )}

      {busy && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading and hashing…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {fileInfo && (
        <p className="mt-3 text-sm text-muted-foreground">
          <Fingerprint className="mr-1 inline size-4 text-primary" aria-hidden="true" />
          {fileInfo.name} · {formatBytes(fileInfo.size)}
        </p>
      )}

      {digests && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Algorithms to show" data-testid="hash-multiselect">
            <span className="text-xs font-medium text-muted-foreground">Compare</span>
            {ALGO_META.map((algo) => {
              const active = selected.has(algo.id)
              return (
                <button
                  key={algo.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`hash-chip-${algo.id}`}
                  onClick={() => toggleAlgo(algo.id)}
                  className={
                    active
                      ? 'flex min-h-11 items-center gap-1.5 rounded-full border border-primary bg-primary px-3.5 text-xs font-medium text-primary-foreground'
                      : 'flex min-h-11 items-center gap-1.5 rounded-full border bg-background px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
                  }
                >
                  {active && <Check className="size-3.5" aria-hidden="true" />}
                  {algo.label}
                  <span aria-hidden="true" className="text-[10px] opacity-60">{algo.bytes} B</span>
                </button>
              )
            })}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className={wrap ? 'ml-auto h-8 bg-accent px-2 text-xs text-primary' : 'ml-auto h-8 px-2 text-xs text-muted-foreground'}
              aria-pressed={wrap}
              data-testid="hash-wrap-toggle"
              onClick={() => setWrap((w) => !w)}
            >
              Wrap
            </Button>
          </div>

          {ALGO_META.some((a) => selected.has(a.id)) ? (
            <ul className="mt-3 divide-y rounded-xl border bg-card">
              {ALGO_META.filter((a) => selected.has(a.id)).map((algo) => (
                <li key={algo.id} className="flex items-center justify-between gap-3 px-4 py-3" data-testid={`hash-row-${algo.id}`}>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {algo.label}
                      <span className="ml-2 font-normal normal-case tracking-normal">{algo.bytes}-byte digest</span>
                    </p>
                    <p className={wrap ? 'break-all whitespace-normal font-mono text-xs' : 'truncate font-mono text-xs'}>{digests[algo.id] ?? '—'}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => copy(digests[algo.id] ?? '—', algo.label)}>
                    {copied === algo.label ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                    <span className="sr-only">Copy {algo.label} hash</span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              No algorithm is selected — tick at least one chip above to compare digests.
            </p>
          )}

          {digests.sha512 === null && (
            <p className="mt-2 text-xs text-muted-foreground">
              SHA-512 needs the whole file in memory at once, so this page computes it only for files up to 64 MB — the other three hash in 8 MB chunks at any size up to the cap.
            </p>
          )}

          <div className="mt-4 rounded-xl border bg-card p-4">
            <Label htmlFor="hash-expected">Expected checksum (from the publisher)</Label>
            <Input
              id="hash-expected"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="Paste the hash they published…"
              className="mt-2 font-mono text-base md:text-sm"
            />
            {verification && (
              <p
                role="status"
                className={
                  verification === 'match'
                    ? 'mt-3 flex items-center gap-2 text-sm font-medium text-primary'
                    : 'mt-3 flex items-center gap-2 text-sm font-medium text-destructive'
                }
              >
                {verification === 'match' ? (
                  <><Check className="size-4" aria-hidden="true" /> Match — the file is exactly what was published.</>
                ) : (
                  <><X className="size-4" aria-hidden="true" /> No match with any of the four hashes. The file differs — do not trust it blindly.</>
                )}
              </p>
            )}
            {expectedNorm && !HEX_RE.test(expectedNorm) && (
              <p className="mt-2 text-xs text-muted-foreground">
                That does not look like a hex checksum (MD5 = 32 chars, SHA-256 = 64…).
              </p>
            )}
          </div>
        </div>
      )}

      <PrivacyStrip detail="Only your algorithm choice stays in this browser (sow-hash-settings-v1); what you hash is never stored. Hashing runs on this device — Web Crypto for SHA, a local implementation for MD5 — and the file is never uploaded." />
    </div>
  )
}
