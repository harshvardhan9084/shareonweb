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

import { useCallback, useMemo, useRef, useState } from 'react'
import { FileDown, Files, Loader2, ScanSearch } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const FILE_CAP = 5000
const FAST_THRESHOLD = 256 * 1024 * 1024 // over this, head+tail fast hash
const FAST_WINDOW = 16 * 1024 * 1024 // head and tail window for the fast hash

// Q1 settings memory: how the scan compares files persists under
// sow-dupfinder-settings-v1 — comparison mode, minimum size and the
// subfolder scope. File paths are shown in the results but never stored;
// nothing about the scanned files is written anywhere.
type DupMode = 'content' | 'name' | 'size'

interface DupFinderSettings {
  /** content = SHA-256 after size bucketing; name = name+size; size = size only. */
  mode: DupMode
  /** Files smaller than this (KB) are skipped entirely. */
  minSizeKb: number
  /** Include files that live in subfolders of a picked folder tree. */
  subfolders: boolean
}

const DEFAULTS: DupFinderSettings = {
  mode: 'content',
  minSizeKb: 0,
  subfolders: true,
}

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

/** Stable review key for one file inside one duplicate group. */
function markKey(hash: string, index: number): string {
  return `${hash}#${index}`
}

export function DuplicateFinderTool() {
  const [settings, set] = useToolSettings<DupFinderSettings>('dupfinder', DEFAULTS)
  const { mode, minSizeKb, subfolders } = settings
  const [phase, setPhase] = useState<'idle' | 'hashing' | 'done'>('idle')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [progress, setProgress] = useState<HashProgress | null>(null)
  const [hashed, setHashed] = useState<number | null>(null)
  const [groups, setGroups] = useState<DupGroup[]>([])
  const [marked, setMarked] = useState<Set<string>>(new Set())
  const [stopped, setStopped] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filteredOut, setFilteredOut] = useState(0)
  const runId = useRef(0)
  const stopRef = useRef(false)

  const scan = useCallback(async (files: File[]) => {
    const id = ++runId.current
    stopRef.current = false
    setGroups([])
    setMarked(new Set())
    setHashed(null)
    setStopped(false)
    setProgress(null)
    setError(null)
    setFilteredOut(0)
    const bytes = files.reduce((s, f) => s + f.size, 0)
    setSelection({ count: files.length, bytes })

    if (files.length > FILE_CAP) {
      setPhase('idle')
      setError(`This selection holds ${files.length.toLocaleString()} files; the limit here is ${FILE_CAP.toLocaleString()}. Pick fewer files or scan smaller folders at a time.`)
      return
    }
    if (!crypto.subtle) {
      setPhase('idle')
      setError('Web Crypto is unavailable in this context; open the page over HTTPS or localhost and try again.')
      return
    }

    // Q1 options shape the pool before any grouping: subfolder scope first,
    // then the minimum-size floor.
    const scoped = subfolders ? files : files.filter((f) => !pathOf(f).includes('/'))
    const minBytes = Math.max(0, minSizeKb) * 1024
    const pool = scoped.filter((f) => f.size >= minBytes)
    setFilteredOut(files.length - pool.length)

    setPhase('hashing')

    if (mode !== 'content') {
      // Name+size and size-only modes are pure metadata comparisons — no file
      // is read, no digest computed, so they finish instantly.
      const buckets = new Map<string, { size: number; fast: boolean; hash: string; paths: string[] }>()
      for (const f of pool) {
        const key =
          mode === 'name'
            ? `name:${pathOf(f).split('/').pop() ?? pathOf(f)}|${f.size}`
            : `size:${f.size}`
        const entry = buckets.get(key)
        if (entry) entry.paths.push(pathOf(f))
        else buckets.set(key, { size: f.size, fast: false, hash: key, paths: [pathOf(f)] })
      }
      if (runId.current !== id) return
      setHashed(0)
      setProgress(null)
      setStopped(false)
      setGroups(
        [...buckets.values()]
          .filter((b) => b.paths.length >= 2)
          .sort(
            (a, b) =>
              b.size * (b.paths.length - 1) - a.size * (a.paths.length - 1) || b.size - a.size,
          ),
      )
      setPhase('done')
      return
    }

    // Pass 1 — exact size buckets. Singleton sizes cannot hold duplicates.
    const bySize = new Map<number, File[]>()
    for (const f of pool) {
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
  }, [mode, minSizeKb, subfolders])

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
    setMarked(new Set())
    setStopped(false)
    setError(null)
    setFilteredOut(0)
  }

  function downloadCsv() {
    const lines = ['path,size,hash']
    for (const g of groups) {
      for (const p of g.paths) lines.push(`${csvCell(p)},${g.size},${g.hash}`)
    }
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'duplicate-files.csv')
  }

  function downloadMarkedCsv() {
    const lines = ['path,size,hash']
    for (const g of groups) {
      for (let i = 0; i < g.paths.length; i++) {
        if (marked.has(markKey(g.hash, i))) lines.push(`${csvCell(g.paths[i])},${g.size},${g.hash}`)
      }
    }
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'marked-for-removal.csv')
  }

  const toggleMark = useCallback((key: string, on: boolean) => {
    setMarked((prev) => {
      const next = new Set(prev)
      if (on) next.add(key)
      else next.delete(key)
      return next
    })
  }, [])

  const keepFirstOfEach = useCallback(() => {
    const next = new Set<string>()
    for (const g of groups) {
      for (let i = 1; i < g.paths.length; i++) next.add(markKey(g.hash, i))
    }
    setMarked(next)
  }, [groups])

  const freed = groups.reduce((s, g) => s + g.size * (g.paths.length - 1), 0)
  const fastGroups = groups.filter((g) => g.fast).length

  // The review math is real: every marked file contributes its own size.
  const markedCount = useMemo(() => {
    let n = 0
    for (const g of groups) {
      for (let i = 0; i < g.paths.length; i++) if (marked.has(markKey(g.hash, i))) n += 1
    }
    return n
  }, [groups, marked])
  const markedBytes = useMemo(() => {
    let sum = 0
    for (const g of groups) {
      for (let i = 0; i < g.paths.length; i++) if (marked.has(markKey(g.hash, i))) sum += g.size
    }
    return sum
  }, [groups, marked])

  return (
    <div>
      {/* working area — selection first, results below */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Scan options">
          <div className="flex items-center gap-2">
            <Label htmlFor="dup-mode" className="text-xs text-muted-foreground">Compare by</Label>
            <select
              id="dup-mode"
              value={mode}
              onChange={(e) => set({ mode: e.target.value as DupMode })}
              className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
            >
              <option value="content">Content hash (exact)</option>
              <option value="name">Name + size (no hashing)</option>
              <option value="size">Size only (no hashing)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="dup-minsize" className="text-xs text-muted-foreground">Min size (KB)</Label>
            <Input
              id="dup-minsize"
              type="number"
              min="0"
              step="1"
              value={String(minSizeKb)}
              onChange={(e) => {
                const n = Number(e.target.value)
                set({ minSizeKb: Number.isFinite(n) && n > 0 ? Math.floor(n) : 0 })
              }}
              className="h-9 w-24"
            />
          </div>
          <label className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <Switch checked={subfolders} onCheckedChange={(v) => set({ subfolders: v })} aria-label="Include subfolders" />
            Include subfolders
          </label>
        </div>

        {phase === 'idle' && (
          <DropZone
            onFiles={onFiles}
            directory
            title="Drop files here, or choose a folder to scan"
            hint="Every file is read on this device. Folder scans need the Choose a folder button; browsers cannot open folders that are dropped."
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
                        ? mode === 'content'
                          ? `${hashed.toLocaleString()} of ${selection.count.toLocaleString()} files hashed; files with a unique size were skipped without hashing.`
                          : `Compared by ${mode === 'name' ? 'name and size' : 'size'}; no file was read or hashed.`
                        : 'Ready.'}
                    {filteredOut > 0
                      ? ` ${filteredOut.toLocaleString()} file${filteredOut === 1 ? '' : 's'} excluded by the current options.`
                      : ''}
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
                    className="h-full w-full origin-left rounded-full bg-primary transition-transform motion-reduce:transition-none"
                    style={{ transform: `scaleX(${Math.min(1, Math.max(0.02, progress.done / Math.max(progress.total, 1)))})` }}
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
          Duplicate detection runs by content, not by name; renamed copies still match. Only files whose size matches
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
                      ? mode !== 'content'
                        ? 'No matches under this comparison mode; every entry was unique by name and size.'
                        : hashed === 0
                          ? 'No two files share a size, so nothing needed hashing; duplicates are impossible in this selection.'
                          : 'No duplicates: every size-matched file hashed to a different value.'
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
              Browsers cannot delete files for you; the review below marks copies; you delete them in your own file manager.
            </p>
          </div>

          {stopped && (
            <p className="mt-3 text-sm text-muted-foreground">
              Stopped early: {groups.length} {groups.length === 1 ? 'group was' : 'groups were'} confirmed before the
              stop; the remaining files were never compared.
            </p>
          )}

          {groups.length > 0 && (
            <div className="mt-4" data-testid="dup-groups">
              {/* review summary — the byte math is computed from the actual marks */}
              <div className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p role="status" data-testid="dup-summary" aria-live="polite" className="text-sm font-medium">
                    {groups.length} duplicate {groups.length === 1 ? 'group' : 'groups'} found.{' '}
                    {markedCount === 1 ? 'One file' : `${markedCount.toLocaleString()} files`} marked for removal,
                    about {formatBytes(markedBytes)} reclaimable
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={keepFirstOfEach}>
                      Keep first of each
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setMarked(new Set())}
                      disabled={markedCount === 0}
                    >
                      Clear marks
                    </Button>
                    <Button type="button" size="sm" onClick={downloadMarkedCsv} disabled={markedCount === 0}>
                      <FileDown className="size-4" aria-hidden="true" /> Download removal list (CSV)
                    </Button>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Review before anything else: tick the copies you would remove, keep at least one file in every
                  group; the tool refuses to mark a whole group. Nothing is deleted automatically: a browser page
                  cannot remove files from your disk. The removal CSV is the hand-off: work through it in your own
                  file manager.
                </p>
              </div>

              <div className="mt-3 max-h-[36rem] space-y-3 overflow-y-auto pr-1" data-testid="duplicate-groups">
                {groups.map((g) => (
                  <article key={g.hash} className="rounded-lg border bg-card">
                    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 text-sm">
                      <span className="font-semibold">{g.paths.length} files</span>
                      <span className="text-muted-foreground">{formatBytes(g.size)} each</span>
                      <span className="text-muted-foreground">{formatBytes(g.size * (g.paths.length - 1))} wasted</span>
                      {g.fast && <Badge variant="outline">fast hash</Badge>}
                    </header>
                    <ul className="divide-y">
                      {g.paths.map((p, i) => {
                        const key = markKey(g.hash, i)
                        const isMarked = marked.has(key)
                        // The last unmarked file in a group cannot be marked —
                        // exactly zero keepers would make the review meaningless.
                        const isLastKeeper = !isMarked && g.paths.every((_, j) => j === i || marked.has(markKey(g.hash, j)))
                        return (
                          <li
                            key={`${p}-${i}`}
                            className={cn('flex items-center gap-3 px-4 py-2', isMarked && 'bg-destructive/5')}
                          >
                            <Checkbox
                              checked={isMarked}
                              disabled={isLastKeeper}
                              onCheckedChange={(v) => toggleMark(key, v === true)}
                              aria-label={`Mark ${p} for removal`}
                              className="shrink-0"
                            />
                            <span
                              className={cn(
                                'min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground',
                                isMarked && 'line-through',
                              )}
                              title={p}
                            >
                              {p}
                            </span>
                            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                              {formatBytes(g.size)}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                    {g.fast && (
                      <p className="border-t px-4 py-2 text-xs leading-relaxed text-muted-foreground">
                        These files are over 256 MB, so they were matched by a 16 MB head-and-tail fast hash plus their
                        length, a strong hint, not a full-content guarantee.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <PrivacyStrip detail="Hashing happens in this browser; file contents never leave your device and nothing about the scan is stored. Only your scan options (comparison mode, minimum size, subfolders) persist in this browser as sow-dupfinder-settings-v1." />
    </div>
  )
}
