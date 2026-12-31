'use client'

// PDF Batch Renamer — rename multiple PDFs with a pattern and download a ZIP.
// Runs entirely on this device: files are read locally and zipped in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import JSZip from 'jszip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFilePick, DownloadAllButton, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  pattern: '{original}_{index}',
  startAt: '1',
}

interface RenameItem {
  file: File
  newName: string
}

export function PdfPageBatchRenameTool() {
  const [files, setFiles] = useState<File[]>([])
  const [renamed, setRenamed] = useState<RenameItem[]>([])
  const [settings, set] = useToolSettings('pdf-page-batch-rename', DEFAULTS)

  const handleFiles = useCallback((picked: File[]) => {
    const pdfs = picked.filter((f) => f.name.toLowerCase().endsWith('.pdf'))
    if (pdfs.length === 0) {
      toast.error('Please pick at least one PDF file.')
      return
    }
    if (picked.length !== pdfs.length) {
      toast.warning('Some files were skipped — only PDFs are renamed.')
    }
    setFiles(pdfs)
  }, [])

  const { pick, input } = useFilePick('application/pdf', true, false, handleFiles)

  const preview = useMemo(() => {
    const start = Math.max(1, parseInt(settings.startAt, 10) || 1)
    return files.map((file, i) => {
      const original = file.name.replace(/\.pdf$/i, '')
      const date = new Date().toISOString().slice(0, 10)
      const index = String(start + i).padStart(2, '0')
      let name = settings.pattern
        .replaceAll('{original}', original)
        .replaceAll('{date}', date)
        .replaceAll('{index}', index)
        .replaceAll('{pages}', '0')
      name = name.replace(/[^a-z0-9\-_ ]/gi, '_').replace(/\s+/g, ' ').trim()
      if (!name) name = original
      return { file, newName: `${name}.pdf` }
    })
  }, [files, settings.pattern, settings.startAt])

  const resolveConflicts = useCallback((items: RenameItem[]): RenameItem[] => {
    const seen = new Map<string, number>()
    return items.map((item) => {
      const base = item.newName.replace(/\.pdf$/i, '')
      const count = seen.get(base) || 0
      seen.set(base, count + 1)
      const suffix = count === 0 ? '' : ` (${count})`
      return { ...item, newName: `${base}${suffix}.pdf` }
    })
  }, [])

  const runRename = useCallback(() => {
    if (files.length === 0) {
      toast.error('Add some PDFs first.')
      return
    }
    const resolved = resolveConflicts(preview)
    setRenamed(resolved)
    toast.success(`Ready to download ${resolved.length} renamed file${resolved.length === 1 ? '' : 's'}.`)
  }, [files, preview, resolveConflicts])

  const downloadZip = useCallback(async () => {
    if (renamed.length === 0) return
    const zip = new JSZip()
    for (const item of renamed) {
      zip.file(item.newName, item.file)
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'renamed-pdfs.zip'
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('ZIP downloaded.')
  }, [renamed])

  const clearAll = useCallback(() => {
    setFiles([])
    setRenamed([])
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your PDFs are read locally and zipped in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label>Renaming pattern</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={settings.pattern}
            onChange={(e) => set({ pattern: e.target.value })}
            placeholder="{original}_{index}"
            className="min-h-11 flex-1 font-mono"
            aria-label="Renaming pattern"
          />
          <div className="flex gap-2">
            <Select value={settings.startAt} onValueChange={(v) => set({ startAt: v })}>
              <SelectTrigger className="min-h-11 w-24" aria-label="Starting index">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0</SelectItem>
                <SelectItem value="1">1</SelectItem>
                <SelectItem value="10">10</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Placeholders: {'{original}'} original name, {'{date}'} today, {'{index}'} counter, {'{pages}'} page count (not read).
        </p>
      </div>

      <div className="space-y-2">
        <Label>PDF files</Label>
        <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">
          Pick PDFs
        </Button>
        {input}
        {files.length > 0 && (
          <div className="text-sm text-muted-foreground">
            {files.length} file{files.length === 1 ? '' : 's'} · {formatBytes(files.reduce((s, f) => s + f.size, 0))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={runRename} className="min-h-11">Preview names</Button>
        <Button onClick={downloadZip} disabled={renamed.length === 0} className="min-h-11">Download ZIP</Button>
        <Button onClick={clearAll} variant="ghost" className="min-h-11">Clear</Button>
      </div>

      {renamed.length > 0 && (
        <div className="space-y-2">
          <Label>Renamed files</Label>
          <div className="max-h-64 overflow-y-auto rounded-md border border-border p-2 space-y-1">
            {renamed.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded px-2 py-1 text-sm">
                <span className="truncate text-muted-foreground line-through">{item.file.name}</span>
                <span className="text-foreground">→</span>
                <span className="truncate font-medium">{item.newName}</span>
              </div>
            ))}
          </div>
          <DownloadAllButton files={renamed.map((r) => ({ name: r.newName, blob: r.file }))} archiveName="renamed-pdfs.zip" />
        </div>
      )}
    </div>
  )
}
