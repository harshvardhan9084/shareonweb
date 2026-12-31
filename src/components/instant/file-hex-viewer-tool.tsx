'use client'

// Hex File Viewer — reads a file's bytes and renders them as a hex dump
// with an ASCII column. Everything happens on this device via the FileReader API.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rowSize: 16 }

export function FileHexViewerTool() {
  const [file, setFile] = useState<File | null>(null)
  const [hexLines, setHexLines] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [settings, set] = useToolSettings('file-hex-viewer', DEFAULTS)

  const readFile = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = () => {
      const arr = new Uint8Array(reader.result as ArrayBuffer)
      const lines: string[] = []
      const row = settings.rowSize
      for (let i = 0; i < arr.length; i += row) {
        const chunk = arr.slice(i, i + row)
        const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ')
        const ascii = Array.from(chunk).map(b => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('')
        lines.push(`${i.toString(16).padStart(8, '0')}  ${hex.padEnd(row * 3 - 1)}  ${ascii}`)
      }
      setHexLines(lines)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsArrayBuffer(f)
  }, [settings.rowSize])

  const filteredLines = useMemo(() => {
    if (!query) return hexLines
    return hexLines.filter(line => line.toLowerCase().includes(query.toLowerCase()))
  }, [hexLines, query])

  const dumpText = useMemo(() => hexLines.join('\n'), [hexLines])

  const handleCopy = useCallback(() => {
    if (!dumpText) return
    copyWithFeedback(dumpText)
  }, [dumpText])

  const handleDownload = useCallback(() => {
    if (!dumpText) return
    downloadBlob(new Blob([dumpText], { type: 'text/plain' }), 'hex-dump.txt')
  }, [dumpText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The file is read on this device only — nothing is uploaded." />
      <DropZone
        onFiles={readFile}
        title="Drop a file here"
        hint="or click to browse — any file type works"
        accept="*/*"
        multiple={false}
      />
      {file && (
        <p className="text-sm text-muted-foreground">
          {file.name} — {file.size} bytes
        </p>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="row-size">Bytes per row</Label>
          <Select
            value={String(settings.rowSize)}
            onValueChange={(v) => set({ rowSize: Number(v) })}
          >
            <SelectTrigger id="row-size" className="min-h-11 w-32">
              <span>{settings.rowSize}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="8">8</SelectItem>
              <SelectItem value="16">16</SelectItem>
              <SelectItem value="32">32</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="hex-search">Search hex or ASCII</Label>
          <Input
            id="hex-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. 4a 50 47"
            className="min-h-11 w-56"
          />
        </div>
      </div>
      {hexLines.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy dump
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border bg-background p-3">
            <pre className="font-mono text-xs leading-5">
              {filteredLines.join('\n') || 'No matches found.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}