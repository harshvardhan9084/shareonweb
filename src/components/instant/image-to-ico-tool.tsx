'use client'

// ICO Converter — converts an uploaded image into a multi-resolution .ico file
// using the Canvas API. All processing happens on-device; no image data ever
// leaves the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  s16: true,
  s24: true,
  s32: true,
  s48: true,
  s64: true,
  s128: true,
  s256: true,
}

const SIZES = [
  { key: 's16', size: 16, label: '16 × 16' },
  { key: 's24', size: 24, label: '24 × 24' },
  { key: 's32', size: 32, label: '32 × 32' },
  { key: 's48', size: 48, label: '48 × 48' },
  { key: 's64', size: 64, label: '64 × 64' },
  { key: 's128', size: 128, label: '128 × 128' },
  { key: 's256', size: 256, label: '256 × 256' },
]

function createIco(images: { size: number; png: Blob }[]): Blob {
  const header = new ArrayBuffer(6)
  const headerView = new DataView(header)
  headerView.setUint16(0, 0, true) // reserved
  headerView.setUint16(2, 1, true) // type: icon
  headerView.setUint16(4, images.length, true) // count

  const dirSize = 16 * images.length
  const dir = new ArrayBuffer(dirSize)
  const dirView = new DataView(dir)
  let offset = 6 + dirSize

  const chunks: Blob[] = [new Blob([header]), new Blob([dir])]

  images.forEach((img, i) => {
    const size = img.size
    dirView.setUint8(i * 16, size >= 256 ? 0 : size)
    dirView.setUint8(i * 16 + 1, size >= 256 ? 0 : size)
    dirView.setUint8(i * 16 + 2, 0)
    dirView.setUint8(i * 16 + 3, 0)
    dirView.setUint16(i * 16 + 4, 1, true) // planes
    dirView.setUint16(i * 16 + 6, 32, true) // bpp
    dirView.setUint32(i * 16 + 8, img.png.size, true)
    dirView.setUint32(i * 16 + 12, offset, true)
    offset += img.png.size
    chunks.push(img.png)
  })

  return new Blob(chunks, { type: 'image/x-icon' })
}

export function ImageToIcoTool() {
  const [settings, set] = useToolSettings('image-to-ico', DEFAULTS)
  const [source, setSource] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [output, setOutput] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setSource(file)
    setOutput(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
    }
    img.src = url
  }, [])

  const run = useCallback(async () => {
    const img = imgRef.current
    if (!img) {
      toast.error('Pick an image first.')
      return
    }
    const selected = SIZES.filter((s) => settings[s.key as keyof typeof settings])
    if (selected.length === 0) {
      toast.error('Select at least one size.')
      return
    }
    setBusy(true)
    try {
      const images: { size: number; png: Blob }[] = []
      for (const s of selected) {
        const canvas = document.createElement('canvas')
        canvas.width = s.size
        canvas.height = s.size
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('no ctx')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, s.size, s.size)
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png')
        })
        images.push({ size: s.size, png: blob })
      }
      const ico = createIco(images)
      setOutput(ico)
      toast.success('ICO created.')
    } catch {
      toast.error('Failed to generate ICO.')
    } finally {
      setBusy(false)
    }
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed entirely in this tab. Nothing is uploaded." />

      <DropZone
        onFiles={handleFiles}
        title="Drop an image here"
        hint="PNG, JPG, WebP, or GIF — up to 20 MB"
        accept="image/*"
        multiple={false}
      />

      {source && preview && (
        <div className="flex items-center gap-4 rounded-lg border bg-background p-4">
          <img src={preview} alt="Source preview" className="h-16 w-16 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{source.name}</p>
            <p className="text-xs text-muted-foreground">{Math.round(source.size / 1024)} KB</p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <Label className="text-sm font-medium">Include sizes</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {SIZES.map((s) => (
            <label
              key={s.key}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm transition-colors',
                settings[s.key as keyof typeof settings]
                  ? 'border-primary/40 bg-primary/5'
                  : 'hover:bg-muted/50'
              )}
            >
              <span>{s.label}</span>
              <Switch
                checked={settings[s.key as keyof typeof settings]}
                onCheckedChange={(v) => set({ [s.key]: v })}
                aria-label={`Include ${s.label}`}
              />
            </label>
          ))}
        </div>
      </div>

      <Button onClick={run} disabled={busy || !source} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Generating…' : 'Generate ICO'}
      </Button>

      {output && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <p className="text-sm font-medium">Your ICO is ready</p>
          <div className="flex flex-wrap items-center gap-4">
            <img src={preview} alt="ICO preview" className="h-12 w-12 rounded" />
            <DownloadAllButton
              files={[{ name: (source?.name.replace(/\.\w+$/, '') ?? 'icon') + '.ico', blob: output }]}
              archiveName="icon.ico"
            />
          </div>
        </div>
      )}
    </div>
  )
}