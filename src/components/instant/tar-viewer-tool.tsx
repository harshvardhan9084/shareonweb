'use client'

// TAR Viewer — lists the contents of a .tar archive with file sizes.
// Parses 512-byte tar headers client-side; nothing leaves this device.

import { useCallback, useState } from 'react'
import { Archive, Copy, Download, File, Folder, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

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
    const header = bytes.subarray(offset, offset + 512)
    if (header.every((b) => b === 0)) break

    const decoder = new TextDecoder()
    const name = decoder.decode(header.subarray(0, 100)).replace(/\0.*$/, '').trim()
    const sizeStr = decoder.decode(header.subarray(124, 136)).replace(/\0.*$/, '').trim()
    const typeFlag = String.fromCharCode(header[156] || 48)
    const size = parseInt(sizeStr, 8) || 0

    if (name) {
      let type = 'file'
      if (typeFlag === '5') type = 'directory'
      else if (typeFlag === '2' || typeFlag === '1') type = 'symlink'
      entries.push({ name, size, type })
    }

    offset += 512 + Math.ceil(size / 512) * 512
  }

  return entries
}

export function TarViewerTool() {
  const [entries, setEntries] = useState<TarEntry[]>([])
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-tar-viewer-settings-v1', {})

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.tar')) {
      toast.error('Please choose a .tar file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseTar(reader.result as ArrayBuffer)
        if (parsed.length === 0) {
          toast.error('No entries found — is this a valid TAR file?')
          setEntries([])
          return
        }
        setEntries(parsed)
        setFileName(file.name)
        toast.success(`Found ${parsed.length} entries.`)
      } catch {
        toast.error('Could not parse this TAR file.')
        setEntries([])
      }
    }
    reader.onerror = () => toast.error('Failed to read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const listingText = useCallback(() => {
    return entries.map((e) => `${e.type}\t${e.size}\t${e.name}`).join('\n')
  }, [entries])

  const handleDownload = useCallback(() => {
    const text = listingText()
    const base = fileName.replace(/\.tar$/i, '') || 'tar'
    downloadBlob(new Blob([text], { type: 'text/plain' }), `${base}-listing.txt`)
  }, [listingText, fileName])

  const typeIcon = (type: string) => {
    if (type === 'directory') return <Folder className="h-4 w-4 text-muted-foreground" />
    if (type === 'symlink') return <Link2 className="h-4 w-4 text-muted-foreground" />
    return <File className="h-4 w-4 text-muted-foreground" />
  }

  const typeLabel = (type: string) => {
    if (type === 'directory') return 'dir'
    if (type === 'symlink') return 'link'
    return 'file'
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your archive is parsed in this tab — nothing is uploaded." />
      <DropZone onFile={handleFile} accept=".tar" label="Drop a TAR file here or click to browse" />

      {entries.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Archive className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{fileName}</span>
              <Badge variant="secondary" className="min-h-6">{entries.length} entries</Badge>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-md border border-border">
              <div className="divide-y divide-border">
                {entries.map((entry, i) => (
                  <div key={`${entry.name}-${i}`} className="flex items-center gap-2 px-3 py-2">
                    {typeIcon(entry.type)}
                    <span className="flex-1 truncate text-sm">{entry.name}</span>
                    <Badge variant="outline" className="min-h-6 shrink-0">{typeLabel(entry.type)}</Badge>
                    <span className="w-16 shrink-0 text-right text-sm text-muted-foreground">
                      {formatBytes(entry.size)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(listingText())}
              >
                <Copy className="mr-2 h-4 w-4" /> Copy listing
              </Button>
              <Button variant="outline" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" /> Download .txt
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
