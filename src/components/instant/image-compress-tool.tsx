'use client'

// Image Compressor — reads an image via the Canvas API and re-encodes it
// at a chosen quality or a target file size. Everything happens locally in
// this tab; no bytes are ever uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  quality: 70,
  format: 'image/jpeg',
  targetMode: false,
  targetKB: 100,
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function ImageCompressTool() {
  const [settings, set] = useToolSettings('image-compress', DEFAULTS)
  const [original, setOriginal] = useState<{ name: string; size: number; url: string } | null>(null)
  const [output, setOutput] = useState<{ blob: Blob; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<File | null>(null)

  const compress = useCallback(
    (file: File, quality: number, format: string): Promise<Blob> => {
      return new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            URL.revokeObjectURL(url)
            reject(new Error('Canvas not supported'))
            return
          }
          ctx.drawImage(img, 0, 0)
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(url)
              if (blob) resolve(blob)
              else reject(new Error('Compression failed'))
            },
            format,
            quality / 100,
          )
        }
        img.onerror = () => {
          URL.revokeObjectURL(url)
          reject(new Error('Could not read image'))
        }
        img.src = url
      })
    },
    [],
  )

  const findBestQuality = useCallback(
    async (file: File, targetBytes: number, format: string): Promise<{ blob: Blob; quality: number }> => {
      let lo = 10
      let hi = 100
      let best: { blob: Blob; quality: number } | null = null
      for (let i = 0; i < 7; i++) {
        const mid = Math.round((lo + hi) / 2)
        const blob = await compress(file, mid, format)
        if (blob.size <= targetBytes) {
          best = { blob, quality: mid }
          lo = mid + 1
        } else {
          hi = mid - 1
        }
      }
      if (best) return best
      return { blob: await compress(file, 10, format), quality: 10 }
    },
    [compress],
  )

  const run = useCallback(
    async (file: File) => {
      setBusy(true)
      try {
        const url = URL.createObjectURL(file)
        setOriginal({ name: file.name, size: file.size, url })
        fileRef.current = file
        let resultBlob: Blob
        let usedQuality = settings.quality
        if (settings.targetMode) {
          const target = settings.targetKB * 1024
          const found = await findBestQuality(file, target, settings.format)
          resultBlob = found.blob
          usedQuality = found.quality
          set({ quality: usedQuality })
        } else {
          resultBlob = await compress(file, settings.quality, settings.format)
        }
        const outUrl = URL.createObjectURL(resultBlob)
        setOutput({ blob: resultBlob, url: outUrl })
        toast.success(`Compressed to ${formatBytes(resultBlob.size)}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Compression failed')
      } finally {
        setBusy(false)
      }
    },
    [settings, compress, findBestQuality, set],
  )

  const handleFiles = useCallback(
    (files: File[]) => {
      if (files[0]) run(files[0])
    },
    [run],
  )

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const recompress = useCallback(() => {
    if (fileRef.current) run(fileRef.current)
  }, [run])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab using the Canvas API — nothing is uploaded." />
      {input}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Button onClick={pick} className="min-h-11 flex-1" disabled={busy}>
          {busy ? 'Compressing…' : 'Choose image'}
        </Button>
      </div>

      {original && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fmt">Format</Label>
              <Select
                value={settings.format}
                onValueChange={(v) => set({ format: v })}
              >
                <SelectTrigger id="fmt" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image/jpeg">JPEG</SelectItem>
                  <SelectItem value="image/webp">WebP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mode">Compression mode</Label>
              <Select
                value={settings.targetMode ? 'on' : 'off'}
                onValueChange={(v) => set({ targetMode: v === 'on' })}
              >
                <SelectTrigger id="mode" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="off">Quality slider</SelectItem>
                  <SelectItem value="on">Target size</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {settings.targetMode ? (
            <div className="space-y-2">
              <Label htmlFor="target">Target size (KB)</Label>
              <div className="flex items-center gap-3">
                <Slider
                  id="target"
                  min={10}
                  max={1000}
                  step={10}
                  value={[settings.targetKB]}
                  onValueChange={([v]) => set({ targetKB: v })}
                  className="flex-1"
                />
                <span className="w-16 text-right text-sm text-muted-foreground">{settings.targetKB} KB</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="quality">Quality: {settings.quality}%</Label>
              <div className="flex items-center gap-3">
                <Slider
                  id="quality"
                  min={10}
                  max={100}
                  step={1}
                  value={[settings.quality]}
                  onValueChange={([v]) => set({ quality: v })}
                  className="flex-1"
                />
                <span className="w-10 text-right text-sm text-muted-foreground">{settings.quality}%</span>
              </div>
            </div>
          )}

          <Button
            onClick={recompress}
            className="min-h-11 w-full sm:w-auto"
            disabled={busy}
          >
            {busy ? 'Compressing…' : 'Compress'}
          </Button>

          {output && (
            <div className="space-y-3 rounded-md border bg-background p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{original?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatBytes(original?.size ?? 0)} → {formatBytes(output.blob.size)}
                  </p>
                </div>
                <DownloadAllButton
                  files={[{ name: original?.name.replace(/\.[^.]+$/, '') + (settings.format === 'image/jpeg' ? '.jpg' : '.webp'), blob: output.blob }]}
                  archiveName="compressed-images.zip"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
