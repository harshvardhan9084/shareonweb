'use client'

// CSV Splitter — splits a CSV file into equal row chunks or max-row batches,
// then offers each chunk as a separate CSV download plus a manifest. All
// processing happens on-device with the FileReader API; no data is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, DownloadAllButton, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import JSZip from 'jszip'

const DEFAULTS = { mode: 'chunks', chunkCount: 4, maxRows: 1000 }

export function CsvChunkSplitterTool() {
  const [settings, set] = useToolSettings('csv-chunk-splitter', DEFAULTS)
  const [csvText, setCsvText] = useState('')
  const [fileName, setFileName] = useState('')
  const [chunks, setChunks] = useState<{ name: string; rows: string[] }[]>([])
  const [manifest, setManifest] = useState<{ name: string; rows: number }[]>([])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      if (!text.trim()) {
        toast.error('The file is empty.')
        setCsvText('')
        return
      }
      setCsvText(text)
      setFileName(file.name)
    }
    reader.readAsText(file)
  }, [])

  const splitCsv = useCallback(() => {
    if (!csvText.trim()) {
      toast.error('Load a CSV file first.')
      return
    }
    const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== '')
    if (lines.length === 0) {
      toast.error('The CSV file has no data rows.')
      return
    }
    const header = lines[0]
    const rows = lines.slice(1)
    if (rows.length === 0) {
      toast.error('The CSV file has only a header, no data rows.')
      return
    }
    const chunkSize = settings.mode === 'chunks' ? Math.max(1, Math.ceil(rows.length / Math.max(1, settings.chunkCount))) : Math.max(1, settings.maxRows)
    const newChunks: { name: string; rows: string[] }[] = []
    for (let i = 0; i < rows.length; i += chunkSize) {
      const slice = rows.slice(i, i + chunkSize)
      newChunks.push({ name: `${safeFilename(fileName.replace(/\.csv$/i, ''), 'csv')}_part_${Math.floor(i / chunkSize) + 1}.csv`, rows: [header, ...slice] })
    }
    setChunks(newChunks)
    setManifest(newChunks.map((c) => ({ name: c.name, rows: c.rows.length - 1 })))
    toast.success(`Split into ${newChunks.length} chunk${newChunks.length === 1 ? '' : 's'}.`)
  }, [csvText, settings, fileName])

  const downloadChunk = useCallback((name: string, rows: string[]) => {
    downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), name)
  }, [])

  const downloadAll = useCallback(async () => {
    const zip = new JSZip()
    chunks.forEach((c) => zip.file(c.name, c.rows.join('\n')))
    const manifestCsv = 'filename,row_count\n' + manifest.map((m) => `${m.name},${m.rows}`).join('\n')
    zip.file('manifest.csv', manifestCsv)
    const blob = await zip.generateAsync({ type: 'blob' })
    downloadBlob(blob, `${safeFilename(fileName.replace(/\.csv$/i, ''), 'csv')}_chunks.zip`)
  }, [chunks, manifest, fileName])

  const totalRows = useMemo(() => (csvText ? csvText.split(/\r?\n/).filter((l) => l.trim()).length - 1 : 0), [csvText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />
      <DropZone onFiles={handleFiles} title="Drop your CSV here" hint="Or click to browse — files are processed locally" accept=".csv,text/csv" multiple={false} />
      {csvText && (
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            Loaded <span className="font-medium text-foreground">{fileName}</span> — {totalRows} data rows, {formatBytes(new Blob([csvText]).size)}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mode">Split mode</Label>
              <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
                <SelectTrigger id="mode" className="min-h-11">
                  <span>{settings.mode === 'chunks' ? 'Number of chunks' : 'Max rows per file'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="chunks">Number of chunks</SelectItem>
                  <SelectItem value="maxRows">Max rows per file</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {settings.mode === 'chunks' ? (
              <div className="space-y-2">
                <Label htmlFor="chunkCount">Chunk count</Label>
                <Input id="chunkCount" type="number" min={1} max={1000} value={settings.chunkCount} onChange={(e) => set({ chunkCount: Math.max(1, parseInt(e.target.value) || 1) })} className="min-h-11" />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="maxRows">Max rows per file</Label>
                <Input id="maxRows" type="number" min={1} max={100000} value={settings.maxRows} onChange={(e) => set({ maxRows: Math.max(1, parseInt(e.target.value) || 1) })} className="min-h-11" />
              </div>
            )}
          </div>
          <Button onClick={splitCsv} className="min-h-11 w-full sm:w-auto">Split CSV</Button>
          {chunks.length > 0 && (
            <div className="space-y-4">
              <div className="rounded-md border bg-background p-4">
                <h3 className="mb-2 text-sm font-medium">Chunk preview</h3>
                <ul className="space-y-1 text-sm">
                  {chunks.map((c, i) => (
                    <li key={c.name} className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono">{c.name}</span>
                      <span className="text-muted-foreground">{c.rows.length - 1} rows</span>
                      <Button variant="outline" size="sm" className="min-h-11" onClick={() => downloadChunk(c.name, c.rows)}>Download</Button>
                    </li>
                  ))}
                </ul>
              </div>
              <DownloadAllButton files={chunks.map((c) => ({ name: c.name, blob: new Blob([c.rows.join('\n')], { type: 'text/csv' }) }))} archiveName={`${safeFilename(fileName.replace(/\.csv$/i, ''), 'csv')}_chunks.zip`} />
              <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={downloadAll}>Download ZIP with manifest</Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
