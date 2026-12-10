'use client'

// Zip & Unzip — pack files/folders into a ZIP or unpack an archive, entirely
// on this device (JSZip runs in the browser; nothing is uploaded).

import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { FileDown, FileUp, Folder, Loader2, PackageOpen } from 'lucide-react'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type Mode = 'pack' | 'unpack'

// Q1 settings memory: the compression level and the structure choice persist
// under sow-zip-settings-v1, so the next archive never needs them re-picked.
// The queued files themselves are never stored — they live in tab memory only.
interface ZipSettings {
  /** JSZip DEFLATE level: 1 fastest, 6 balanced, 9 smallest. */
  level: 1 | 6 | 9
  /** Keep webkitRelativePath folders, or flatten every copy into one folder. */
  keepStructure: boolean
}

const DEFAULTS: ZipSettings = {
  level: 6,
  keepStructure: true,
}

/** "a/b/c.txt" -> "c.txt" — the flat name used when structure is dropped. */
function flatName(path: string): string {
  return path.split('/').pop() || path
}

/** Flatten without collisions: a repeated name gets -2, -3, … before the extension. */
function uniqueFlatName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  for (let n = 2; ; n++) {
    const candidate = `${stem}-${n}${ext}`
    if (!used.has(candidate)) {
      used.add(candidate)
      return candidate
    }
  }
}

interface PackedItem {
  file: File
  /** Path inside the archive (webkitRelativePath preserves folders). */
  path: string
}

interface ZipEntry {
  path: string
  size: number
  dir: boolean
}

const isZip = (f: File) => /\.zip$/i.test(f.name) || f.type === 'application/zip'

/** Uncompressed-byte ceiling for Extract everything — the same 1 GB the
 *  Archive Explorer enforces. Everything extracted is held in this tab at
 *  once, and a ZIP's declared sizes can lie, so the real extracted bytes are
 *  counted as they come out. */
const EXTRACT_LIMIT = 1024 ** 3

// ---------------------------------------------------------------- drop-anywhere
// Card-level drag & drop: the whole tool card accepts a drop, not just the
// inner DropZone. A drop the inner zone already consumed arrives here with
// defaultPrevented set on the native event and is ignored, so files are never
// processed twice. The ring + overlay show only while a drag is over the card.

function DropAnywhere({
  onFiles,
  testid,
  className,
  children,
}: {
  onFiles: (files: File[]) => void
  testid?: string
  className?: string
  children: ReactNode
}) {
  const [active, setActive] = useState(false)
  return (
    <div
      className={cn(
        'relative rounded-xl transition-shadow',
        active && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        className,
      )}
      onDragEnter={(e) => {
        e.preventDefault()
        setActive(true)
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
        setActive(false)
      }}
      onDrop={(e) => {
        setActive(false)
        if (e.nativeEvent.defaultPrevented) return // the inner DropZone handled it
        e.preventDefault() // keep the browser from opening the file
        const files = Array.from(e.dataTransfer.files)
        if (files.length) onFiles(files)
        else if (e.dataTransfer.types.includes('text/plain')) {
          toast.info('That was text, not a file — drop files instead of text')
        }
      }}
    >
      {children}
      {active && (
        <div
          data-testid={testid}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary/5"
        >
          <p className="rounded-full border border-primary/30 bg-background/95 px-4 py-2 text-sm font-medium text-primary shadow-sm">
            Drop files anywhere on this card
          </p>
        </div>
      )}
    </div>
  )
}

export function ZipTool() {
  const [settings, set] = useToolSettings<ZipSettings>('zip', DEFAULTS)
  const { level, keepStructure } = settings
  const [mode, setMode] = useState<Mode | null>(null)
  const [items, setItems] = useState<PackedItem[]>([])
  const [entries, setEntries] = useState<ZipEntry[]>([])
  const [archive, setArchive] = useState<File | null>(null)
  const [archiveName, setArchiveName] = useState('archive.zip')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [unpacked, setUnpacked] = useState<{ name: string; blob: Blob }[] | null>(null)
  // The built archive waits here with its measured size — the proof — so the
  // download click hands over exactly what the page already showed. The input
  // fingerprint lets the card admit when the file list has moved on since.
  const [zipResult, setZipResult] = useState<{ blob: Blob; size: number; inputCount: number; inputBytes: number } | null>(null)

  const totalSize = useMemo(() => items.reduce((s, i) => s + i.file.size, 0), [items])
  const entriesSize = useMemo(() => entries.reduce((s, e) => s + e.size, 0), [entries])
  const zipStale = zipResult !== null && (zipResult.inputCount !== items.length || zipResult.inputBytes !== totalSize)

  function reset() {
    setMode(null)
    setItems([])
    setEntries([])
    setArchive(null)
    setUnpacked(null)
    setZipResult(null)
    setError(null)
    setProgress(0)
  }

  async function handleFiles(files: File[]) {
    setError(null)
    setUnpacked(null)
    const zip = files.find(isZip)
    if (zip && files.length === 1) {
      // A single .zip drops into unpack mode; anything else packs.
      setMode('unpack')
      setArchive(zip)
      setArchiveName(zip.name.replace(/\.zip$/i, ''))
      setBusy(true)
      try {
        // JSZip rides in its own chunk, loaded on first archive touch.
        const { default: JSZip } = await import('jszip')
        const loaded = await JSZip.loadAsync(zip)
        const list: ZipEntry[] = []
        loaded.forEach((path, entry) => {
          list.push({ path, size: entry.dir ? 0 : (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0, dir: entry.dir })
        })
        list.sort((a, b) => a.path.localeCompare(b.path))
        setEntries(list)
      } catch {
        setError('That file could not be read as a ZIP archive. If it is a RAR or 7z, this tool does not handle those formats.')
        setMode(null)
        setArchive(null)
      } finally {
        setBusy(false)
      }
      return
    }
    setMode('pack')
    setEntries([])
    const mapped: PackedItem[] = files.map((f) => ({
      file: f,
      path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
    }))
    setItems((prev) => {
      const seen = new Set(prev.map((p) => p.path))
      return [...prev, ...mapped.filter((m) => !seen.has(m.path))]
    })
  }

  // Q1 proof: the archive is BUILT first, its real size is shown, and only
  // then does a second click download it — the result is visible before the
  // download click, exactly as the owner's doctrine requires.
  async function buildZip() {
    setBusy(true)
    setError(null)
    setZipResult(null)
    setProgress(0)
    try {
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()
      if (keepStructure) {
        for (const item of items) zip.file(item.path, item.file)
      } else {
        const used = new Set<string>()
        for (const item of items) zip.file(uniqueFlatName(flatName(item.path), used), item.file)
      }
      const blob = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level } },
        (meta) => setProgress(Math.round(meta.percent)),
      )
      setZipResult({ blob, size: blob.size, inputCount: items.length, inputBytes: totalSize })
    } catch {
      setError('Packing failed — most likely the combined size exceeded this device\u2019s memory. Try smaller batches.')
    } finally {
      setBusy(false)
    }
  }

  function downloadZip() {
    if (!zipResult) return
    const name = archiveName.endsWith('.zip') ? archiveName : `${archiveName || 'archive'}.zip`
    downloadBlob(zipResult.blob, name)
  }

  async function unpackAll() {
    if (!archive) return
    setBusy(true)
    setError(null)
    let out: { name: string; blob: Blob }[] | null = null
    try {
      const { default: JSZip } = await import('jszip')
      const loaded = await JSZip.loadAsync(archive)
      out = []
      let total = 0
      for (const entry of Object.values(loaded.files)) {
        if (entry.dir) continue
        const blob = await entry.async('blob')
        total += blob.size
        if (total > EXTRACT_LIMIT) {
          // Running guard against zip bombs: declared entry sizes can lie,
          // so the actual bytes are counted as they are decompressed.
          out = null
          setError(
            'This archive expands past 1 GB — this page extracts at most 1 GB per archive, because every extracted file is held in this tab\u2019s memory at once. Save the big entries one by one, or use a desktop tool.',
          )
          return
        }
        out.push({ name: entry.name, blob })
      }
      setUnpacked(out)
    } catch {
      out = null
      setError('Extraction failed — the archive may be encrypted or corrupted.')
    } finally {
      setBusy(false)
    }
    if (!out) return
    // Hand every extracted file to the browser's download manager, staggered
    // so rapid-fire downloads are not throttled away (the browser may ask to
    // allow multiple downloads — that is expected and fine). Nothing here
    // re-zips; the archive's files land in downloads exactly as extracted.
    for (let i = 0; i < out.length; i++) {
      downloadBlob(out[i].blob, out[i].name.split('/').pop() || out[i].name)
      if (i < out.length - 1) await new Promise((r) => setTimeout(r, 300))
    }
  }

  async function unpackOne(entry: ZipEntry) {
    if (!archive) return
    try {
      const { default: JSZip } = await import('jszip')
      const loaded = await JSZip.loadAsync(archive)
      const file = loaded.file(entry.path)
      if (!file) return
      const blob = await file.async('blob')
      downloadBlob(blob, entry.path.split('/').pop() || entry.path)
    } catch {
      setError('Could not extract that entry.')
    }
  }

  // ---------------------------------------------------------------- mode pick
  if (mode === null) {
    return (
      <DropAnywhere onFiles={handleFiles} testid="zip-dropanycard">
        <DropZone
          onFiles={handleFiles}
          title="Drop files, a folder, or a .zip archive"
          hint="Files and folders are packed into a ZIP — a .zip opens for extraction. Nothing is uploaded."
          multiple
          directory
        />
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {busy && (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the archive…
          </p>
        )}
        <PrivacyStrip detail="Archives are built and read entirely on this device with JavaScript — your files never touch a server and are never stored. Only the packing options (compression level, folder structure) persist in this browser as sow-zip-settings-v1." />
      </DropAnywhere>
    )
  }

  // ------------------------------------------------------------------ unpack
  if (mode === 'unpack') {
    return (
      <DropAnywhere onFiles={handleFiles} testid="zip-dropanycard">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div className="flex min-w-0 items-center gap-3">
            <PackageOpen className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{archive?.name}</p>
              <p className="text-xs text-muted-foreground">
                {entries.filter((e) => !e.dir).length} files · {formatBytes(entriesSize)} uncompressed
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={unpackAll} disabled={busy || entries.every((e) => e.dir)}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileDown className="size-4" aria-hidden="true" />}
              {busy ? 'Extracting…' : 'Extract everything'}
            </Button>
            <Button size="sm" variant="outline" onClick={reset}>
              Start over
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {entries.length > 0 && (
          <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border" data-testid="zip-entries">
            <ul className="divide-y text-sm">
              {entries.map((e) => (
                <li key={e.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    {e.dir ? (
                      <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <span className="size-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate font-mono text-xs">{e.path}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    {!e.dir && formatBytes(e.size)}
                    {!e.dir && (
                      <Button size="sm" variant="ghost" onClick={() => void unpackOne(e)}>
                        <FileDown className="size-3.5" aria-hidden="true" /> Save
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {unpacked && (
          <div role="status" className="mt-4 rounded-xl border bg-card p-4">
            <p className="text-sm font-medium">
              Extracted {unpacked.length} file{unpacked.length === 1 ? '' : 's'} — your browser is downloading them one by one
              {unpacked.length > 1 ? ' (it may ask to allow multiple downloads)' : ''}.
            </p>
            <DownloadAllButton
              files={unpacked}
              archiveName={`${archiveName || 'extracted'}.zip`}
            />
          </div>
        )}

        <PrivacyStrip detail="The archive is opened in this tab with JavaScript — it is never uploaded anywhere." />
      </DropAnywhere>
    )
  }

  // -------------------------------------------------------------------- pack
  return (
    <DropAnywhere onFiles={handleFiles} testid="zip-dropanycard">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <FileUp className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {items.length} file{items.length === 1 ? '' : 's'} · {formatBytes(totalSize)}
            </p>
            <p className="text-xs text-muted-foreground">
              {keepStructure
                ? 'Folder structure is preserved inside the archive.'
                : 'Flattened: every copy sits in the archive root, identical names get -2, -3, ….'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={archiveName}
            onChange={(e) => setArchiveName(e.target.value)}
            aria-label="Archive name"
            className="h-9 w-44"
          />
          <Button size="sm" onClick={() => void buildZip()} disabled={busy || items.length === 0}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileUp className="size-4" aria-hidden="true" />}
            {busy ? `Packing ${progress}%` : zipResult ? 'Rebuild ZIP' : 'Build ZIP'}
          </Button>
          <Button size="sm" variant="outline" onClick={reset}>
            Start over
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2 rounded-xl border bg-card px-4 py-3" role="group" aria-label="Packing options">
        <div className="flex items-center gap-2">
          <Label htmlFor="zip-level" className="text-xs text-muted-foreground">Compression</Label>
          <select
            id="zip-level"
            value={level}
            onChange={(e) => set({ level: Number(e.target.value) as 1 | 6 | 9 })}
            className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
          >
            <option value={1}>Fastest (level 1)</option>
            <option value={6}>Balanced (level 6)</option>
            <option value={9}>Smallest (level 9)</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="zip-structure" className="text-xs text-muted-foreground">Structure</Label>
          <select
            id="zip-structure"
            value={keepStructure ? 'keep' : 'flat'}
            onChange={(e) => set({ keepStructure: e.target.value === 'keep' })}
            className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
          >
            <option value="keep">Keep folder structure</option>
            <option value="flat">Flatten to one folder</option>
          </select>
        </div>
        {!keepStructure && (
          <p className="text-xs text-muted-foreground">
            Flattened copies keep their bare file name — identical names get -2, -3, … appended so nothing overwrites.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <DropZone
        onFiles={handleFiles}
        compact
        multiple
        directory
        title="Add more files or folders"
        hint={keepStructure ? 'They join the archive with their structure intact.' : 'They join the archive flattened — identical names get -2, -3, ….'}
      />

      {items.length > 0 && (
        <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border">
          <ul className="divide-y text-sm">
            {items.map((it) => (
              <li key={it.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="truncate font-mono text-xs">{it.path}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  {formatBytes(it.file.size)}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setItems((prev) => prev.filter((p) => p.path !== it.path))}
                  >
                    Remove
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* the proof: real built archive with its measured size, before any download */}
      {zipResult && (
        <div role="status" aria-live="polite" className="mt-4 rounded-xl border bg-card p-4">
          <p className="text-sm font-medium">
            {archiveName.endsWith('.zip') ? archiveName : `${archiveName || 'archive'}.zip`} built —{' '}
            {formatBytes(zipResult.size)} from {formatBytes(totalSize)} of input
            {level === 1 ? ' at level 1' : level === 9 ? ' at level 9' : ''}.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            That is the real archive, already built in this tab — the download hands over exactly these bytes.
          </p>
          {zipStale && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              The file list changed since this build — press Rebuild ZIP above to refresh the archive before saving.
            </p>
          )}
          <div className="mt-3">
            <Button size="sm" onClick={downloadZip}>
              <FileDown className="size-4" aria-hidden="true" /> Download ZIP
            </Button>
          </div>
        </div>
      )}

      <PrivacyStrip detail="The archive is built entirely on this device with JavaScript — your files never touch a server and are never stored. Only the packing options (compression level, folder structure) persist in this browser as sow-zip-settings-v1." />
    </DropAnywhere>
  )
}
