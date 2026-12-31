'use client'

// MP3 Tag Viewer — reads ID3 tags and cover art from MP3 files
// entirely in the browser. The file never leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

type Tag = { key: string, label: string, value: string }

export function Mp3TagsViewTool() {
  const [tags, setTags] = useState<Tag[]>([])
  const [cover, setCover] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [coverBlob, setCoverBlob] = useState<Blob | null>(null)
  const [settings, set] = useToolSettings('mp3-tags-view', DEFAULTS)

  const parseTags = useCallback(async (file: File) => {
    const buf = await file.arrayBuffer()
    const bytes = new Uint8Array(buf)
    const textDecoder = new TextDecoder('utf-8')

    const found: Tag[] = []
    let coverData: string | null = null
    let coverBlobData: Blob | null = null

    // ID3v2 header at start
    if (bytes.length > 10 && textDecoder.decode(bytes.slice(0, 3)) === 'ID3') {
      const sizeBytes = bytes.slice(6, 10)
      const tagSize = ((sizeBytes[0] & 0x7f) << 21) | ((sizeBytes[1] & 0x7f) << 14) | ((sizeBytes[2] & 0x7f) << 7) | (sizeBytes[3] & 0x7f)
      let offset = 10
      const end = Math.min(10 + tagSize, bytes.length)

      while (offset + 10 <= end) {
        const frameId = textDecoder.decode(bytes.slice(offset, offset + 4))
        const frameSizeBytes = bytes.slice(offset + 4, offset + 8)
        const frameSize = (frameSizeBytes[0] << 24) | (frameSizeBytes[1] << 16) | (frameSizeBytes[2] << 8) | frameSizeBytes[3]
        const frameStart = offset + 10
        const frameEnd = Math.min(frameStart + frameSize, end)

        if (frameId.startsWith('T')) {
          const enc = bytes[frameStart]
          let value = ''
          if (enc === 0 || enc === 3) {
            value = textDecoder.decode(bytes.slice(frameStart + 1, frameEnd)).replace(/\u0000/g, '').trim()
          } else if (enc === 1 || enc === 2) {
            value = new TextDecoder('utf-16le').decode(bytes.slice(frameStart + 1, frameEnd)).replace(/\u0000/g, '').trim()
          }
          const labels: Record<string, string> = {
            TIT2: 'Title', TPE1: 'Artist', TALB: 'Album',
            TYER: 'Year', TDRC: 'Year', TRCK: 'Track',
            TCON: 'Genre', TCOM: 'Composer', TXXX: 'Comment'
          }
          const label = labels[frameId] || frameId
          if (label && value) found.push({ key: frameId, label, value })
        }

        if (frameId === 'APIC') {
          const enc = bytes[frameStart]
          let mimeStart = frameStart + 1
          if (enc === 1 || enc === 2) mimeStart += 1
          let mimeEnd = mimeStart
          while (mimeEnd < frameEnd && bytes[mimeEnd] !== 0) mimeEnd++
          const mime = textDecoder.decode(bytes.slice(mimeStart, mimeEnd))
          let dataStart = mimeEnd + 1
          while (dataStart < frameEnd && bytes[dataStart] !== 0) dataStart++
          dataStart += 1
          if (enc === 1 || enc === 2) dataStart += 1
          const imgBytes = bytes.slice(dataStart, frameEnd)
          if (imgBytes.length > 0) {
            const blob = new Blob([imgBytes], { type: mime || 'image/jpeg' })
            coverBlobData = blob
            coverData = URL.createObjectURL(blob)
          }
        }

        offset = frameEnd
      }
    }

    // ID3v1 at end
    if (bytes.length > 128 && textDecoder.decode(bytes.slice(bytes.length - 128, bytes.length - 125)) === 'TAG') {
      const v1 = bytes.slice(bytes.length - 128)
      const read = (start: number, len: number) => textDecoder.decode(v1.slice(start, start + len)).replace(/\u0000/g, '').trim()
      const title = read(3, 30)
      const artist = read(33, 30)
      const album = read(63, 30)
      const year = read(93, 4)
      if (title && !found.some(t => t.key === 'TIT2')) found.push({ key: 'TIT2', label: 'Title', value: title })
      if (artist && !found.some(t => t.key === 'TPE1')) found.push({ key: 'TPE1', label: 'Artist', value: artist })
      if (album && !found.some(t => t.key === 'TALB')) found.push({ key: 'TALB', label: 'Album', value: album })
      if (year && !found.some(t => t.key === 'TYER' || t.key === 'TDRC')) found.push({ key: 'TYER', label: 'Year', value: year })
    }

    setTags(found)
    setCover(coverData)
    setCoverBlob(coverBlobData)
    setFileName(file.name)
    setFileSize(file.size)

    if (found.length === 0 && !coverData) {
      toast.error('No ID3 tags found in this file.')
    }
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const mp3 = files.find(f => f.name.toLowerCase().endsWith('.mp3') || f.type === 'audio/mpeg')
    if (!mp3) {
      toast.error('Please choose an MP3 file.')
      return
    }
    parseTags(mp3)
  }, [parseTags])

  const downloadCover = useCallback(() => {
    if (coverBlob && fileName) {
      const base = fileName.replace(/\.mp3$/i, '')
      downloadBlob(coverBlob, `${base}-cover.png`)
    }
  }, [coverBlob, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your MP3 file is read locally on this device and never uploaded." />
      <DropZone onFiles={handleFiles} title="Drop an MP3 file here" hint="or click to browse" accept=".mp3,audio/mpeg" multiple={false} />

      {fileName && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="secondary" className="shrink-0">MP3</Badge>
                <span className="truncate text-sm font-medium">{fileName}</span>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">{formatBytes(fileSize)}</span>
            </div>

            {cover && (
              <div className="flex items-start gap-4">
                <img src={cover} alt="Cover art" className="h-24 w-24 rounded-md object-cover border" />
                <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCover}>
                  Download cover
                </Button>
              </div>
            )}

            <Separator />

            {tags.length > 0 ? (
              <div className="space-y-2">
                {tags.map((tag) => (
                  <div key={tag.key} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-sm text-muted-foreground">{tag.label}</span>
                    <code className="flex-1 break-all rounded-md border bg-background px-3 py-2 text-sm">{tag.value}</code>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 shrink-0"
                      onClick={() => copyWithFeedback(tag.value)}
                    >
                      Copy
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No metadata found.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
