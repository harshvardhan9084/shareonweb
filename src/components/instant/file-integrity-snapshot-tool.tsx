'use client'

// File Integrity Snapshot — hash local files (SHA-256, SHA-1, size),
// save a snapshot, and compare later to detect added/removed/modified files.
// All hashing happens on-device via the Web Crypto API; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useFilePick, DownloadAllButton, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

async function hashFile(file: File) {
  const buf = await file.arrayBuffer()
  const [sha256, sha1] = await Promise.all([
    crypto.subtle.digest('SHA-256', buf),
    crypto.subtle.digest('SHA-1', buf),
  ])
  const hex = (ab: ArrayBuffer) =>
    Array.from(new Uint8Array(ab)).map(b => b.toString(16).padStart(2, '0')).join('')
  return { sha256: hex(sha256), sha1: hex(sha1), size: file.size }
}

function encodeName(name: string) {
  return name.includes('\n') ? encodeURIComponent(name) : name
}

function decodeName(name: string) {
  return name.includes('%') ? decodeURIComponent(name) : name
}

interface Entry { name: string; sha256: string; sha1: string; size: number }

function parseSnapshot(text: string): Entry[] {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('Snapshot is not an array')
  return data.map((e) => {
    if (typeof e !== 'object' || e === null || typeof e.name !== 'string' || typeof e.sha256 !== 'string' || typeof e.sha1 !== 'string' || typeof e.size !== 'number') {
      throw new Error('Snapshot entry is malformed')
    }
    return { name: decodeName(e.name), sha256: e.sha256, sha1: e.sha1, size: e.size }
  })
}

export function FileIntegritySnapshotTool() {
  const [current, setCurrent] = useState<Entry[]>([])
  const [baseline, setBaseline] = useState<Entry[]>([])
  const [diff, setDiff] = useState<{ added: Entry[]; removed: Entry[]; modified: Entry[]; unchanged: Entry[] } | null>(null)
  const [diffText, setDiffText] = useState('')
  const [settings] = useToolSettings('file-integrity-snapshot', DEFAULTS)
  void settings

  const onFiles = useCallback(async (files: File[]) => {
    if (!files.length) return
    try {
      const entries = await Promise.all(files.map(async f => ({ name: f.name, ...(await hashFile(f)) })))
      setCurrent(entries)
      setDiff(null)
      setDiffText('')
      toast.success(`Hashed ${entries.length} file${entries.length === 1 ? '' : 's'}`)
    } catch {
      toast.error('Could not hash the selected files.')
    }
  }, [])

  const { pick, input } = useFilePick(undefined, true, false, onFiles)

  const onSnapshot = useCallback(async (file: File) => {
    try {
      const text = await file.text()
      const entries = parseSnapshot(text)
      setBaseline(entries)
      toast.success(`Loaded snapshot with ${entries.length} entries`)
    } catch {
      toast.error('Invalid snapshot file — expected JSON array of entries.')
    }
  }, [])

  const { pick: pickSnapshot, input: snapshotInput } = useFilePick('.json,application/json', false, false, (files) => {
    if (files[0]) onSnapshot(files[0])
  })

  const compare = useCallback(() => {
    if (!baseline.length) {
      toast.error('Load a snapshot first.')
      return
    }
    if (!current.length) {
      toast.error('Pick files to compare against the snapshot.')
      return
    }
    const map = new Map(current.map(e => [e.name, e]))
    const removed: Entry[] = []
    const modified: Entry[] = []
    const unchanged: Entry[] = []
    for (const b of baseline) {
      const c = map.get(b.name)
      if (!c) removed.push(b)
      else if (c.sha256 !== b.sha256 || c.sha1 !== b.sha1 || c.size !== b.size) modified.push(c)
      else unchanged.push(c)
      map.delete(b.name)
    }
    const added = Array.from(map.values())
    const result = { added, removed, modified, unchanged }
    setDiff(result)
    const lines: string[] = []
    if (added.length) { lines.push('+ Added:'); added.forEach(e => lines.push(`  + ${encodeName(e.name)}`)) }
    if (removed.length) { lines.push('- Removed:'); removed.forEach(e => lines.push(`  - ${encodeName(e.name)}`)) }
    if (modified.length) { lines.push('~ Modified:'); modified.forEach(e => lines.push(`  ~ ${encodeName(e.name)}`)) }
    if (unchanged.length) { lines.push('= Unchanged:'); unchanged.forEach(e => lines.push(`  = ${encodeName(e.name)}`)) }
    setDiffText(lines.join('\n'))
    toast.success('Comparison complete.')
  }, [baseline, current])

  const buildSnapshotBlob = useCallback(() => {
    if (!current.length) {
      toast.error('Pick files first to build a snapshot.')
      return null
    }
    const entries = current.map(e => ({ ...e, name: encodeName(e.name) }))
    return new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
  }, [current])

  const downloadSnapshot = useCallback(() => {
    const blob = buildSnapshotBlob()
    if (blob) {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `integrity-snapshot-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(a.href)
    }
  }, [buildSnapshotBlob])

  const statusBadge = (n: number) => (
    <Badge variant={n ? 'default' : 'outline'}>{n}</Badge>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Hashing runs in this tab with the Web Crypto API. Files never leave your device." />
      {input}
      {snapshotInput}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={pick} className="min-h-11 flex-1">Pick Files to Hash</Button>
        <Button onClick={pickSnapshot} variant="outline" className="min-h-11 flex-1">Load Snapshot</Button>
      </div>
      {current.length > 0 && (
        <div className="rounded-md border p-3">
          <p className="mb-2 text-sm font-medium">Current files ({current.length})</p>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {current.map(e => (
              <li key={e.name} className="flex items-center justify-between gap-2">
                <span className="truncate">{e.name}</span>
                <span className="shrink-0 text-muted-foreground">{formatBytes(e.size)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {baseline.length > 0 && (
        <p className="text-sm text-muted-foreground">Snapshot loaded: {baseline.length} entries.</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={compare} disabled={!baseline.length || !current.length} className="min-h-11 flex-1">Compare</Button>
        <Button onClick={downloadSnapshot} variant="outline" disabled={!current.length} className="min-h-11 flex-1">Download Snapshot</Button>
      </div>
      {diff && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-md border p-2 text-center"><p className="text-xs text-muted-foreground">Added</p>{statusBadge(diff.added.length)}</div>
            <div className="rounded-md border p-2 text-center"><p className="text-xs text-muted-foreground">Removed</p>{statusBadge(diff.removed.length)}</div>
            <div className="rounded-md border p-2 text-center"><p className="text-xs text-muted-foreground">Modified</p>{statusBadge(diff.modified.length)}</div>
            <div className="rounded-md border p-2 text-center"><p className="text-xs text-muted-foreground">Unchanged</p>{statusBadge(diff.unchanged.length)}</div>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr><th className="p-2">File</th><th className="p-2">Status</th><th className="p-2">Size</th></tr>
              </thead>
              <tbody>
                {[...diff.added.map(e => ({ e, s: 'Added' as const })), ...diff.removed.map(e => ({ e, s: 'Removed' as const })), ...diff.modified.map(e => ({ e, s: 'Modified' as const })), ...diff.unchanged.map(e => ({ e, s: 'Unchanged' as const }))].map(({ e, s }) => (
                  <tr key={e.name + s} className="border-t">
                    <td className="max-w-[200px] truncate p-2">{e.name}</td>
                    <td className="p-2"><Badge variant={s === 'Added' ? 'default' : s === 'Removed' ? 'destructive' : s === 'Modified' ? 'secondary' : 'outline'}>{s}</Badge></td>
                    <td className="p-2 text-muted-foreground">{formatBytes(e.size)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {diffText && (
            <div className="space-y-2">
              <pre className="max-h-48 overflow-y-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap">{diffText}</pre>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(diffText)}>Copy Diff</Button>
            </div>
          )}
        </div>
      )}
      {current.length > 0 && diff && (
        <DownloadAllButton files={[{ name: `integrity-diff-${new Date().toISOString().slice(0, 10)}.txt`, blob: new Blob([diffText || 'No diff yet.'], { type: 'text/plain' }) }]} archiveName="integrity-results.zip" />
      )}
    </div>
  )
}
