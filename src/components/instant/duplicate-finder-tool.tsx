'use client'

// Duplicate File Finder — find duplicate files by content hash, locally.
// Pipeline: group every file by exact size first (cheap, no reads), then
// SHA-256 the files that actually matter — the representative of each
// size-matched group, plus its remaining candidates to resolve collisions.
// Files whose size appears exactly once are never hashed at all.
//
// crypto.subtle.digest computes a digest of a whole buffer, so big reads are
// bounded honestly: files up to 256 MB get a true whole-file SHA-256; anything
// larger is keyed by a digest of its first 16 MB + last 16 MB + its length and
// those groups carry a visible "fast hash" badge — a strong hint, not proof.
// Browsers cannot delete files, so the tool ends with a CSV of the findings.

import { useCallback, useRef, useState } from 'react'
import { FileDown, Files, Loader2, ScanSearch } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'

const FILE_CAP = 5000
const FAST_THRESHOLD = 256 * 1024 * 1024 // over this, head+tail fast hash
const FAST_WINDOW = 16 * 1024 * 1024 // head and tail window for the fast hash

interface DupGroup {
  hash: string
  size: number
  fast: boolean
  paths: string[]
}

interface HashProgress {
  done: number
  total: number
  current: string
}

interface Selection {
  count: number
  bytes: number
}

function pathOf(file: File): string {
  return file.webkitRelativePath || file.name
}

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return toHex(new Uint8Array(digest))
}

/** True whole-file SHA-256 for files at or under the fast-hash threshold. */
async function hashFull(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const hash = await sha256Hex(buffer)
  return hash // buffer goes out of scope here — one file in memory at a time
}

/** Head-16MB + tail-16MB + length key for very large files. Deterministic and
 *  cheap, but it is NOT the file's SHA-256 — callers must label these groups. */
async function hashFast(file: File): Promise<string> {
  const head = await file.slice(0, FAST_WINDOW).arrayBuffer()
  const tail = await file.slice(Math.max(0, file.size - FAST_WINDOW)).arrayBuffer()
  const joined = new Uint8Array(head.byteLength + tail.byteLength)
  joined.set(new Uint8Array(head), 0)
  joined.set(new Uint8Array(tail), head.byteLength)
  return `fast:${await sha256Hex(joined.buffer as ArrayBuffer)}:${file.size}`
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

export function DuplicateFinderTool() {
  const [phase, setPhase] = useState<'idle' | 'hashing' | 'done'>('idle')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [progress, setProgress] = useState<HashProgress | null>(null)
  const [hashed, setHashed] = useState<number | null>(null)
  const [groups, setGroups] = useState<DupGroup[]>([])
  const [stopped, setStopped] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const runId = useRef(0)
  const stopRef = useRef(false)

  const scan = useCallback(async (files: File[]) => {
    const id = ++runId.current
    stopRef.current = false
    setGroups([])
    setHashed(null)
    setStopped(false)
    setProgress(null)
    setError(null)
    const bytes = files.reduce((s, f) => s + f.size, 0)
    setSelection({ count: files.length, bytes })

    if (files.length > FILE_CAP) {
      setPhase('idle')
      setError(`This selection holds ${files.length.toLocaleString()} files — the limit here is ${FILE_CAP.toLocaleString()}. Pick fewer files or scan smaller folders at a time.`)
      return
    }
    if (!crypto.subtle) {
      setPhase('idle')
      setError('Web Crypto is unavailable in this context — open the page over HTTPS or localhost and try again.')
      return
    }

    setPhase('hashing')

    // Pass 1 — exact size buckets. Singleton sizes cannot hold duplicates.
    const bySize = new Map<number, File[]>()
    for (const f of files) {
      const bucket = bySize.get(f.size)
      if (bucket) bucket.push(f)
      else bySize.set(f.size, [f])
    }
    const candidateGroups = [...bySize.values()].filter((g) => g.length >= 2)
    const total = candidateGroups.reduce((s, g) => s + g.length, 0)

    // Pass 2 — hash the representative of each size group, then its remaining
    // candidates, so every collision is resolved. One file's bytes are held in
    // memory at a time; the readouts tick once per finished digest.
    const buckets = new Map<string, { size: number; fast: boolean; hash: string; paths: string[] }>()
    let done = 0
    let stoppedFlag = false

    for (const group of candidateGroups) {
      if (runId.current !== id || stopRef.current) {
        stoppedFlag = true
        break
      }
      const fast = group[0].size > FAST_THRESHOLD
      for (const file of group) {
        if (runId.current !== id || stopRef.current) {
          stoppedFlag = true
          break
        }
        setProgress({ done, total, current: pathOf(file) })
        const hash = fast ? await hashFast(file) : await hashFull(file)
        if (runId.current !== id || stopRef.current) {
          stoppedFlag = true
          break
        }
        done += 1
        const entry = buckets.get(hash)
        if (entry) entry.paths.push(pathOf(file))
        else buckets.set(hash, { size: file.size, fast, hash, paths: [pathOf(file)] })
      }
      if (stoppedFlag) break
    }

    // A newer scan (Start over) owns the state now — leave it alone.
    if (runId.current !== id) return

    setHashed(done)
    setProgress(null)
    setStopped(stoppedFlag)
    setGroups(
      [...buckets.values()]
        .filter((b) => b.paths.length >= 2)
        .sort(
          (a, b) =>
            b.size * (b.paths.length - 1) - a.size * (a.paths.length - 1) || b.size - a.size,
        ),
    )
    setPhase('done')
  }, [])

  const onFiles = useCallback((files: File[]) => void scan(files), [scan])

  function cancel() {
    // The scan loop checks this flag between digests and settles the state
    // itself, so the partial result and the honest "stopped early" line land
    // without racing the in-flight hash.
    stopRef.current = true
  }

  function reset() {
    runId.current += 1
    setPhase('idle')
    setSelection(null)
    setProgress(null)
    setHashed(null)
    setGroups([])
    setStopped(false)
    setError(null)
  }

  function downloadCsv() {
    const lines = ['path,size,hash']
    for (const g of groups) {
      for (const p of g.paths) lines.push(`${csvCell(p)},${g.size},${g.hash}`)
    }
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'duplicate-files.csv')
  }

  const freed = groups.reduce((s, g) => s + g.size * (g.paths.length - 1), 0)
  const fastGroups = groups.filter((g) => g.fast).length

  return (
    <div>
      {/* working area — selection first, results below */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        {phase === 'idle' && (
          <DropZone
            onFiles={onFiles}
            directory
            title="Drop files here, or choose a folder to scan"
            hint="Every file is read on this device. Folder scans need the Choose a folder button — browsers cannot open folders that are dropped."
          />
        )}

        {phase !== 'idle' && selection && (
          <div className="rounded-xl border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Files className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {selection.count.toLocaleString()} files · {formatBytes(selection.bytes)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {phase === 'hashing'
                      ? progress
                        ? `hashing ${progress.done.toLocaleString()} / ${progress.total.toLocaleString()} files`
                        : 'Grouping by size…'
                      : hashed !== null
                        ? `${hashed.toLocaleString()} of ${selection.count.toLocaleString()} files hashed — files with a unique size were skipped without hashing.`
                        : 'Ready.'}
                  </p>
                </div>
              </div>
              {phase === 'hashing' ? (
                <Button type="button" size="sm" variant="outline" onClick={cancel}>
                  Cancel
                </Button>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={reset}>
                  Start over
                </Button>
              )}
            </div>
            {phase === 'hashing' && progress && (
              <>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.max(2, Math.round((progress.done / progress.total) * 100))}%` }}
                  />
                </div>
                <p className="mt-2 truncate font-mono text-xs text-muted-foreground">
                  <Loader2 className="mr-1 inline size-3 animate-spin" aria-hidden="true" />
                  {progress.current}
                </p>
              </>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Duplicate detection runs by content, not by name — renamed copies still match. Only files whose size matches
          another file are hashed.
        </p>
      </div>

      {phase === 'done' && (
        <div className="mt-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <ScanSearch className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {groups.length} duplicate {groups.length === 1 ? 'group' : 'groups'} · {formatBytes(freed)} can be freed
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {groups.length === 0
                      ? hashed === 0
                        ? 'No two files share a size, so nothing needed hashing — duplicates are impossible in this selection.'
                        : 'No duplicates — every size-matched file hashed to a different value.'
                      : `Wasted bytes count every copy beyond the first in each group.${
                          fastGroups > 0 ? ` ${fastGroups} ${fastGroups === 1 ? 'group is' : 'groups are'} fast-hash matched.` : ''
                        }`}
                  </p>
                </div>
              </div>
              <Button type="button" size="sm" onClick={downloadCsv} disabled={groups.length === 0}>
                <FileDown className="size-4" aria-hidden="true" /> Download list (CSV)
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Browsers cannot delete files for you — download the list and clean up in your file manager.
            </p>
          </div>

          {stopped && (
            <p className="mt-3 text-sm text-muted-foreground">
              Stopped early — {groups.length} {groups.length === 1 ? 'group was' : 'groups were'} confirmed before the
              stop; the remaining files were never compared.
            </p>
          )}

          {groups.length > 0 && (
            <div className="mt-4 max-h-[36rem] space-y-3 overflow-y-auto pr-1" data-testid="duplicate-groups">
              {groups.map((g) => (
                <article key={g.hash} className="rounded-lg border bg-card">
                  <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 text-sm">
                    <span className="font-semibold">{g.paths.length} files</span>
                    <span className="text-muted-foreground">{formatBytes(g.size)} each</span>
                    <span className="text-muted-foreground">{formatBytes(g.size * (g.paths.length - 1))} wasted</span>
                    {g.fast && <Badge variant="outline">fast hash</Badge>}
                  </header>
                  <ul className="divide-y">
                    {g.paths.map((p, i) => (
                      <li key={`${p}-${i}`} className="truncate px-4 py-2 font-mono text-xs text-muted-foreground" title={p}>
                        {p}
                      </li>
                    ))}
                  </ul>
                  {g.fast && (
                    <p className="border-t px-4 py-2 text-xs leading-relaxed text-muted-foreground">
                      These files are over 256 MB, so they were matched by a 16 MB head-and-tail fast hash plus their
                      length — a strong hint, not a full-content guarantee.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <PrivacyStrip detail="Hashing happens in this browser — file contents never leave your device." />
    </div>
  )
}
