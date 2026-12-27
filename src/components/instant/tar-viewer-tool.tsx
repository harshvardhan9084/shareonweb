'use client'

// TAR Viewer — lists the contents of a .tar archive with file sizes.
// Everything happens in this tab: the file is read with FileReader and
// parsed block by block. Nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropZone, downloadBlob, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { filter: '' }

interface TarEntry {
  name: string
  size: number
  type: string
}

function parseTar(buffer: ArrayBuffer): TarEntry[] {
  const bytes = new Uint8Array(buffer)
  const entries: TarEntry[] = []
  let offset = 0

  while (offset + 512 <= bytes.length) {
    // End of archive: two consecutive zero blocks
    if (bytes[offset] === 0 && bytes[offset + 1] === 0) break

    const nameBytes = bytes.subarray(offset, offset + 100)
    const name = new TextDecoder().decode(nameBytes).replace(/\0.*$/, '').trim()
    if (!name) break

    const sizeStr = new TextDecoder().decode(bytes.subarray(offset + 124, offset + 136)).replace(/\0.*$/, '').trim()
    const size = parseInt(sizeStr, 8) || 0

    const typeFlag = String.fromCharCode(bytes[offset + 156] || 48)
    let type = 'file'
    if (typeFlag === '5') type = 'directory'
    else if (typeFlag === '2') type = 'symlink'
    else if (typeFlag === '1') type = 'hardlink'
    else if (typeFlag === '0' || typeFlag === '\0') type = 'file'

    entries.push({ name, size, type })

    // Move to next block: 512 header + padded data
    const dataBlocks = Math.ceil(size / 512)
    offset += 512 + dataBlocks * 512
  }

  return entries
}

export function TarViewerTool() {
  const [entries, setEntries] = useState<TarEntry[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('tar-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.tar')) {
      toast.error('Please pick a .tar file.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const result = parseTar(reader.result as ArrayBuffer)
        if (result.length === 0) {
          toast.error('No entries found — this may not be a valid TAR archive.')
          setEntries([])
          return
        }
        setEntries(result)
        setFileName(file.name)
        toast.success(`Found ${result.length} entries.`)
      } catch {
        toast.error('Could not read this file as a TAR archive.')
        setEntries([])
      }
    }
    reader.onerror = () => toast.error('Failed to read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const filtered = useMemo(() => {
    const q = settings.filter.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((e) => e.name.toLowerCase().includes(q))
  }, [entries, settings.filter])

  const totalSize = useMemo(() => entries.reduce((sum, e) => sum + e.size, 0), [entries])

  const manifestText = useMemo(() => {
    const lines = filtered.map((e) => `${e.size}\t${e.type}\t${e.name}`)
    return ['Name\tType\tSize', ...lines].join('\n')
  }, [filtered])

  const handleDownload = useCallback(() => {
    if (!manifestText) return
    const blob = new Blob([manifestText], { type: 'text/plain' })
    downloadBlob(blob, 'tar-manifest.txt')
  }, [manifestText])

  const clearAll = useCallback(() => {
    setEntries([])
    setFileName('')
    set({ filter: '' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The archive is read in this tab and never leaves your device." />

      <DropZone
        onFiles={handleFiles}
        title="Drop a TAR file here"
        hint="or click to browse — the archive stays on this device"
        accept=".tar"
        multiple={false}
      />

      {entries.length > 0 && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Label htmlFor="tar-filter">Filter entries</Label>
              <Input
                id="tar-filter"
                value={settings.filter}
                onChange={(e) => set({ filter: e.target.value })}
                placeholder="Type to filter…"
                className="min-h-11 w-full sm:w-64"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(manifestText)}
              >
                Copy list
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={handleDownload}
              >
                Download .txt
              </Button>
              <TwoStepClear
                question="Clear all entries?"
                onErase={clearAll}
                trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
              />
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {fileName} — {filtered.length} of {entries.length} entries, {formatBytes(totalSize)} total
          </p>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Size</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => (
                  <TableRow key={entry.name}>
                    <TableCell className="break-all font-mono text-sm">{entry.name}</TableCell>
                    <TableCell className="text-sm">{entry.type}</TableCell>
                    <TableCell className="text-right text-sm">{formatBytes(entry.size)}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No entries match your filter.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
