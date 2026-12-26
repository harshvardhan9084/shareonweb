'use client'

// MP3 Tag Viewer — reads ID3 tags and cover art from MP3 files.
// All parsing happens locally in the browser with plain JS; no servers.

import { useCallback, useState } from 'react'
import { Download, FileAudio } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface TagRow {
  key: string
  value: string
}

interface Mp3Tags {
  rows: TagRow[]
  cover?: Blob
}

function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8').decode(bytes)
  } catch {
    return ''
  }
}

function parseId3v1(bytes: Uint8Array): TagRow[] {
  const rows: TagRow[] = []
  if (bytes.length < 128) return rows
  const tag = bytes.subarray(bytes.length - 128)
  if (String.fromCharCode(...tag.subarray(0, 3)) !== 'TAG') return rows
  const str = (start: number, len: number) => decodeText(tag.subarray(start, start + len)).replace(/\0/g, '').trim()
  const title = str(3, 30)
  const artist = str(33, 30)
  const album = str(63, 30)
  const year = str(93, 4)
  const comment = str(97, 28)
  const genreByte = tag[127]
  if (title) rows.push({ key: 'Title', value: title })
  if (artist) rows.push({ key: 'Artist', value: artist })
  if (album) rows.push({ key: 'Album', value: album })
  if (year) rows.push({ key: 'Year', value: year })
  if (comment) rows.push({ key: 'Comment', value: comment })
  if (genreByte < 192) rows.push({ key: 'Genre', value: String(genreByte) })
  return rows
}

function parseId3v2(bytes: Uint8Array): Mp3Tags {
  const tags: Mp3Tags = { rows: [] }
  if (bytes.length < 10) return tags
  if (String.fromCharCode(...bytes.subarray(0, 3)) !== 'ID3') return tags
  const flags = bytes[5]
  const size = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f)
  let offset = 10
  if (flags & 0x40) offset += 10
  const end = Math.min(offset + size, bytes.length)
  while (offset + 10 <= end) {
    const frameId = String.fromCharCode(...bytes.subarray(offset, offset + 4))
    if (!frameId.match(/^[A-Z0-9]{4}$/)) break
    const frameSize = ((bytes[offset + 4] & 0x7f) << 21) | ((bytes[offset + 5] & 0x7f) << 14) | ((bytes[offset + 6] & 0x7f) << 7) | (bytes[offset + 7] & 0x7f)
    offset += 10
    if (offset + frameSize > end) break
    const frameData = bytes.subarray(offset, offset + frameSize)
    offset += frameSize
    if (frameId === 'APIC') {
      let i = 1
      while (i < frameData.length && frameData[i] !== 0) i++
      const mime = decodeText(frameData.subarray(1, i))
      i++
      i++
      while (i < frameData.length && frameData[i] !== 0) i++
      i++
      const imgBytes = frameData.subarray(i)
      if (imgBytes.length > 0) {
        tags.cover = new Blob([imgBytes], { type: mime || 'image/jpeg' })
      }
    } else if (frameId === 'TIT2') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Title', value: v })
    } else if (frameId === 'TPE1') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Artist', value: v })
    } else if (frameId === 'TALB') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Album', value: v })
    } else if (frameId === 'TYER' || frameId === 'TDRC') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Year', value: v })
    } else if (frameId === 'TCON') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Genre', value: v })
    } else if (frameId === 'TRCK') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Track', value: v })
    } else if (frameId === 'COMM') {
      const v = decodeText(frameData.subarray(4)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Comment', value: v })
    } else if (frameId === 'TCOM') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Composer', value: v })
    } else if (frameId === 'TPE2') {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: 'Album Artist', value: v })
    } else if (frameId.startsWith('T')) {
      const v = decodeText(frameData.subarray(1)).replace(/\0/g, '').trim()
      if (v) tags.rows.push({ key: frameId, value: v })
    }
  }
  return tags
}

export function Mp3TagsViewTool() {
  const [tags, setTags] = useState<Mp3Tags | null>(null)
  const [fileName, setFileName] = useState('')
  const [settings, setSettings] = useToolSettings('mp3-tags-view', { showRaw: false })

  const parseFile = useCallback(async (file: File) => {
    if (!file || !file.name.toLowerCase().endsWith('.mp3')) {
      toast.error('Please pick an MP3 file.')
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const bytes = new Uint8Array(buf)
      let result = parseId3v2(bytes)
      if (result.rows.length === 0 && !result.cover) {
        const v1 = parseId3v1(bytes)
        if (v1.length > 0) result = { rows: v1 }
      }
      if (result.rows.length === 0 && !result.cover) {
        toast.error('No ID3 tags found in this file.')
        setTags(null)
        setFileName('')
        return
      }
      setTags(result)
      setFileName(file.name)
    } catch {
      toast.error('Could not read this file.')
      setTags(null)
      setFileName('')
    }
  }, [])

  const downloadCover = useCallback(() => {
    if (!tags?.cover) return
    const base = safeFilename(fileName.replace(/\.mp3$/i, '') || 'cover')
    const ext = tags.cover.type.includes('png') ? 'png' : 'jpg'
    downloadBlob(tags.cover, `${base}-cover.${ext}`)
  }, [tags, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your MP3 never leaves your device." />
      <DropZone
        accept={{ 'audio/mpeg': ['.mp3'] }}
        onDrop={parseFile}
        className="min-h-11"
      />
      <div className="space-y-2">
        <Label htmlFor="mp3-file-input">MP3 file</Label>
        <input
          type="file"
          id="mp3-file-input"
          accept=".mp3,audio/mpeg"
          className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-background file:px-4 file:py-2 file:text-sm file:font-medium file:min-h-11 hover:file:bg-accent"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) parseFile(f)
            e.target.value = ''
          }}
        />
      </div>
      <Button
        variant="outline"
        className="min-h-11 w-full sm:w-auto"
        onClick={() => document.getElementById('mp3-file-input')?.click()}
      >
        <FileAudio className="mr-2 h-4 w-4" />
        Choose MP3 file
      </Button>
      {tags && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{fileName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tags.cover && (
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <img
                  src={URL.createObjectURL(tags.cover)}
                  alt="Cover art"
                  className="h-24 w-24 rounded-md border object-cover"
                />
                <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCover}>
                  <Download className="mr-2 h-4 w-4" />
                  Download cover
                </Button>
              </div>
            )}
            <div className="space-y-2">
              {tags.rows.map((row) => (
                <div key={row.key} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-2 last:border-0">
                  <Badge variant="outline" className="shrink-0">{row.key}</Badge>
                  <span className="break-all text-sm">{row.value}</span>
                </div>
              ))}
            </div>
            {settings.showRaw && tags.rows.length === 0 && (
              <p className="text-sm text-muted-foreground">No standard tags found.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
