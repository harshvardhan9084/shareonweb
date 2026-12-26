'use client'

// ICO Converter — converts an uploaded image into a multi-resolution .ico file
// using the Canvas API and a hand-rolled ICO encoder. Everything stays in the
// browser tab; no uploads, no servers.

import { useCallback, useState } from 'react'
import { Download, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageToIcoTool() {
  const settings = useToolSettings('sow-image-to-ico-settings-v1', { resize: true, baseSize: 256 })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [busy, setBusy] = useState(false)

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setFile(f)
    const url = URL.createObjectURL(f)
    setPreview(url)
  }, [])

  const clear = useCallback(() => {
    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview('')
  }, [preview])

  const icoBytes = useCallback((img: HTMLImageElement, sizes: number[]): Uint8Array => {
    const entries: { size: number; data: Uint8Array; w: number; h: number }[] = []
    let offset = 6 + sizes.length * 16
    for (const size of sizes) {
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, size, size)
      const blob = canvas.toDataURL('image/png')
      const b64 = blob.split(',')[1]
      const bin = atob(b64)
      const data = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i)
      entries.push({ size, data, w: size, h: size })
    }
    const total = offset + entries.reduce((a, e) => a + e.data.length, 0)
    const out = new Uint8Array(total)
    const dv = new DataView(out.buffer)
    dv.setUint16(0, 0, true)
    dv.setUint16(2, 1, true)
    dv.setUint16(4, sizes.length, true)
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const p = 6 + i * 16
      dv.setUint8(p, e.w === 256 ? 0 : e.w)
      dv.setUint8(p + 1, e.h === 256 ? 0 : e.h)
      dv.setUint8(p + 2, 0)
      dv.setUint8(p + 3, 0)
      dv.setUint16(p + 4, 1, true)
      dv.setUint16(p + 6, 32, true)
      dv.setUint32(p + 8, e.data.length, true)
      dv.setUint32(p + 12, offset, true)
      out.set(e.data, offset)
      offset += e.data.length
    }
    return out
  }, [])

  const convert = useCallback(async () => {
    if (!file) {
      toast.error('Drop an image first.')
      return
    }
    setBusy(true)
    try {
      const img = new Image()
      img.src = preview
      await img.decode()
      const sizes = [16, 32, 48, 64, 128, 256]
      let source = img
      if (settings.resize) {
        const canvas = document.createElement('canvas')
        const base = settings.baseSize
        canvas.width = base
        canvas.height = base
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, base, base)
        const resized = new Image()
        resized.src = canvas.toDataURL('image/png')
        await resized.decode()
        source = resized
      }
      const bytes = icoBytes(source, sizes)
      const blob = new Blob([bytes], { type: 'image/x-icon' })
      const base = file.name.replace(/\.[^.]+$/, '') || 'icon'
      downloadBlob(blob, safeFilename(`${base}.ico`))
      toast.success('ICO file downloaded.')
    } catch {
      toast.error('Could not convert that image.')
    } finally {
      setBusy(false)
    }
  }, [file, preview, settings.resize, settings.baseSize, icoBytes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {!file ? (
        <DropZone onFile={handleFile} accept="image/*" label="Drop an image here or click to browse" />
      ) : (
        <div className="flex items-center gap-3 rounded-md border border-border p-3">
          <img src={preview} alt="Preview" className="h-16 w-16 rounded object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={clear} aria-label="Remove image">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
        <div className="space-y-1">
          <Label htmlFor="resize-switch" className="text-sm font-medium">Resize to square</Label>
          <p className="text-xs text-muted-foreground">Fit to {settings.baseSize}×{settings.baseSize} before encoding</p>
        </div>
        <Switch
          id="resize-switch"
          checked={settings.resize}
          onCheckedChange={(v) => settings.set({ resize: v })}
          className="min-h-11"
        />
      </div>
      <Button onClick={convert} disabled={!file || busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Converting…' : (
          <>
            <Download className="mr-2 h-4 w-4" />
            Convert to ICO
          </>
        )}
      </Button>
      {!file && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ImagePlus className="h-4 w-4" />
          Output includes 16, 32, 48, 64, 128, and 256 px sizes
        </div>
      )}
    </div>
  )
}
