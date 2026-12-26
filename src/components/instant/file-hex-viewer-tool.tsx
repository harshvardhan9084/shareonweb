'use client'

// Hex File Viewer — Inspect any file's bytes in a hex editor style view.
// Everything runs in this tab using the FileReader API; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, FileSearch } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FileHexViewerTool() {
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [hexText, setHexText] = useState('')
  const [showAll, setShowAll] = useState(false)
  const settings = useToolSettings('file-hex-viewer-settings-v1', { showAll: false })

  const renderHex = useCallback((buffer: ArrayBuffer) => {
    const bytes = new Uint8Array(buffer)
    const chunkSize = 16
    const rows: string[] = []
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.slice(i, i + chunkSize)
      const offset = i.toString(16).padStart(8, '0')
      const hex = Array.from(chunk)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ')
        .padEnd(chunkSize * 3 - 1, ' ')
      const ascii = Array.from(chunk)
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join('')
      rows.push(`${offset}  ${hex}  |${ascii}|`)
    }
    return rows.join('\n')
  }, [])

  const handleFile = useCallback(
    async (file: File) => {
      setFileName(file.name)
      setFileSize(file.size)
      const buffer = await file.arrayBuffer()
      if (buffer.byteLength === 0) {
        setHexText('')
        toast.error('This file is empty — nothing to display.')
        return
      }
      const limit = showAll ? buffer.byteLength : Math.min(buffer.byteLength, 4096)
      const slice = buffer.slice(0, limit)
      const text = renderHex(slice)
      setHexText(text)
      if (!showAll && buffer.byteLength > limit) {
        toast.info(`Showing first ${formatBytes(limit)} of ${formatBytes(buffer.byteLength)}. Toggle to view all.`)
      }
    },
    [renderHex, showAll]
  )

  const toggleShowAll = useCallback(() => {
    setShowAll((prev) => {
      const next = !prev
      settings.showAll = next
      return next
    })
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!hexText) {
      toast.error('Load a file first.')
      return
    }
    const name = safeFilename(fileName.replace(/\.[^/.]+$/, '') + '-hex.txt')
    downloadBlob(new Blob([hexText], { type: 'text/plain' }), name)
  }, [hexText, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No file data ever leaves your device." />
      <DropZone
        onFile={handleFile}
        accept="*/*"
        label="Drop a file here, or click to browse"
        className="min-h-11"
      />
      {fileName && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-background p-3">
          <FileSearch className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{fileName}</span>
          <span className="text-xs text-muted-foreground">{formatBytes(fileSize)}</span>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Switch id="show-all" checked={showAll} onCheckedChange={toggleShowAll} />
        <Label htmlFor="show-all" className="text-sm">Show entire file (may be slow for large files)</Label>
      </div>
      {hexText && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(hexText)}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border border-border bg-background p-3">
            <pre className="whitespace-pre text-xs leading-relaxed text-foreground">{hexText}</pre>
          </div>
        </div>
      )}
    </div>
  )
}
