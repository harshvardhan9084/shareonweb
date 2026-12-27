'use client'

// Notebook Diff Viewer — compares two .ipynb Jupyter notebook files cell-by-cell
// and renders a unified diff with color-coded added/removed/unchanged blocks.
// All processing happens in-browser with FileReader; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { ArrowLeft, ArrowRight } from 'lucide-react'

const DEFAULTS = { exportFormat: 'html' }

type Cell = { type: string; source: string; output: string; metadata: string }

type DiffEntry = { kind: 'added' | 'removed' | 'unchanged'; index: number; cell: Cell }

function parseNotebook(text: string): Cell[] {
  const json = JSON.parse(text)
  if (!Array.isArray(json.cells)) throw new Error('Invalid notebook: missing cells array')
  return json.cells.map((c: Record<string, unknown>) => ({
    type: String(c.cell_type ?? 'unknown'),
    source: Array.isArray(c.source) ? c.source.join('') : String(c.source ?? ''),
    output: Array.isArray(c.outputs) ? c.outputs.map((o: Record<string, unknown>) => String(o.text ?? o.data ?? '')).join('') : '',
    metadata: c.metadata ? JSON.stringify(c.metadata) : '',
  }))
}

function cellKey(c: Cell): string {
  return `${c.type}|${c.source}|${c.output}|${c.metadata}`
}

function computeDiff(a: Cell[], b: Cell[]): DiffEntry[] {
  const result: DiffEntry[] = []
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && cellKey(a[i]) === cellKey(b[j])) {
      result.push({ kind: 'unchanged', index: j, cell: b[j] })
      i++; j++
    } else if (j < b.length && (i >= a.length || cellKey(a[i]) !== cellKey(b[j]))) {
      result.push({ kind: 'added', index: j, cell: b[j] })
      j++
    } else if (i < a.length) {
      result.push({ kind: 'removed', index: i, cell: a[i] })
      i++
    }
  }
  return result
}

function renderDiffHtml(entries: DiffEntry[]): string {
  const rows = entries.map((e) => {
    const bg = e.kind === 'added' ? '#dcfce7' : e.kind === 'removed' ? '#fee2e2' : 'transparent'
    return `<tr style="background:${bg}"><td style="padding:6px;border:1px solid #ccc;vertical-align:top">${e.index + 1}</td><td style="padding:6px;border:1px solid #ccc;white-space:pre-wrap;font-family:monospace">${escapeHtml(e.cell.source)}</td></tr>`
  }).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>Notebook Diff</title></head><body><table style="border-collapse:collapse;width:100%"><thead><tr><th style="padding:6px;border:1px solid #ccc">#</th><th style="padding:6px;border:1px solid #ccc">Source</th></tr></thead><tbody>${rows}</tbody></table></body></html>`
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function renderDiffText(entries: DiffEntry[]): string {
  return entries.map((e) => {
    const prefix = e.kind === 'added' ? '+' : e.kind === 'removed' ? '-' : ' '
    return `${prefix} [${e.index + 1}] ${e.cell.source}`
  }).join('\n')
}

export function IpynbNotebookDiffViewerTool() {
  const [aText, setAText] = useState('')
  const [bText, setBText] = useState('')
  const [aName, setAName] = useState('')
  const [bName, setBName] = useState('')
  const [diff, setDiff] = useState<DiffEntry[] | null>(null)
  const [navIndex, setNavIndex] = useState(0)
  const [settings, set] = useToolSettings('ipynb-notebook-diff-viewer', DEFAULTS)

  const onFilesA = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    setAName(f.name)
    const reader = new FileReader()
    reader.onload = () => setAText(String(reader.result ?? ''))
    reader.readAsText(f)
  }, [])

  const onFilesB = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    setBName(f.name)
    const reader = new FileReader()
    reader.onload = () => setBText(String(reader.result ?? ''))
    reader.readAsText(f)
  }, [])

  const run = useCallback(() => {
    if (!aText || !bText) {
      toast.error('Please provide both notebook files.')
      return
    }
    try {
      const a = parseNotebook(aText)
      const b = parseNotebook(bText)
      const result = computeDiff(a, b)
      setDiff(result)
      setNavIndex(0)
      toast.success('Diff generated.')
    } catch (err) {
      toast.error(`Invalid notebook: ${(err as Error).message}`)
    }
  }, [aText, bText])

  const changedIndices = useMemo(() => {
    if (!diff) return []
    return diff.map((e, i) => (e.kind !== 'unchanged' ? i : -1)).filter((i) => i >= 0)
  }, [diff])

  const goNext = useCallback(() => {
    if (changedIndices.length === 0) return
    const cur = changedIndices.indexOf(navIndex)
    const next = changedIndices[(cur + 1) % changedIndices.length]
    setNavIndex(next)
  }, [changedIndices, navIndex])

  const goPrev = useCallback(() => {
    if (changedIndices.length === 0) return
    const cur = changedIndices.indexOf(navIndex)
    const prev = changedIndices[(cur - 1 + changedIndices.length) % changedIndices.length]
    setNavIndex(prev)
  }, [changedIndices, navIndex])

  const exportDiff = useCallback(() => {
    if (!diff) return
    const isHtml = settings.exportFormat === 'html'
    const content = isHtml ? renderDiffHtml(diff) : renderDiffText(diff)
    const ext = isHtml ? 'html' : 'txt'
    const filename = safeFilename(`diff-${aName || 'a'}-vs-${bName || 'b'}.${ext}`, `notebook-diff.${ext}`)
    downloadBlob(new Blob([content], { type: isHtml ? 'text/html' : 'text/plain' }), filename)
  }, [diff, settings.exportFormat, aName, bName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Both notebooks are read on this device and never leave your browser." />
      <div className="grid gap-4 sm:grid-cols-2">
        <DropZone onFiles={onFilesA} title="Original notebook" hint={aName || 'Drop the first .ipynb here'} accept=".ipynb,application/json" multiple={false} />
        <DropZone onFiles={onFilesB} title="Modified notebook" hint={bName || 'Drop the second .ipynb here'} accept=".ipynb,application/json" multiple={false} />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Compare notebooks</Button>
      {diff && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={goPrev} disabled={changedIndices.length === 0}>
              <ArrowLeft className="h-4 w-4" /> Prev
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={goNext} disabled={changedIndices.length === 0}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">{changedIndices.length} changes</span>
            <Select value={settings.exportFormat} onValueChange={(v) => set({ exportFormat: v })}>
              <SelectTrigger className="w-32 min-h-11" id="export-format">
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="html">HTML</SelectItem>
                <SelectItem value="text">Text</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportDiff}>Export</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(settings.exportFormat === 'html' ? renderDiffHtml(diff) : renderDiffText(diff))}>Copy</Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border">
            {diff.map((e, i) => (
              <div
                key={i}
                className={`border-b p-3 text-sm ${e.kind === 'added' ? 'bg-green-100 dark:bg-green-900/20' : e.kind === 'removed' ? 'bg-red-100 dark:bg-red-900/20' : 'bg-background'} ${i === navIndex ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="mb-1 font-medium">
                  {e.kind === 'added' ? 'Added' : e.kind === 'removed' ? 'Removed' : 'Unchanged'} cell {e.index + 1} ({e.cell.type})
                </div>
                <pre className="whitespace-pre-wrap break-words font-mono text-xs">{e.cell.source}</pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
