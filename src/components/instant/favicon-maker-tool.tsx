'use client'

// Favicon Maker — converts an image or emoji into a full favicon set
// (.ico + PNGs at multiple sizes) entirely on-device using Canvas.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, DownloadAllButton, downloadBlob, safeFilename, useFilePick, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

export function FaviconMakerTool() {
  const [settings, setSettings] = useToolSettings('favicon-maker', {
    size: 256,
    transparent: true,
    bg: '#ffffff',
    padding: 20,
  })

  const [file, setFile] = useState<File | null>(null)
  const [emoji, setEmoji] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [outputs, setOutputs] = useState<{ name: string; blob: Blob; url: string }[]>([])
  const [icoBlob, setIcoBlob] = useState<Blob | null>(null)

  const pickFile = useFilePick((f: File) => {
    setFile(f)
    setEmoji('')
    const url = URL.createObjectURL(f)
    setPreview(url)
  })

  const loadImage = useCallback((): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      if (preview) {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Could not load image'))
        img.src = preview
      } else if (emoji) {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const ctx = canvas.getContext('2d')!
        ctx.font = '200px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(emoji, 128, 140)
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Could not render emoji'))
        img.src = canvas.toDataURL()
      } else {
        reject(new Error('No input'))
      }
    })
  }, [preview, emoji])

  const renderIcon = useCallback(async (size: number): Promise<Blob> => {
    const img = await loadImage()
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    if (!settings.transparent) {
      ctx.fillStyle = settings.bg
      ctx.fillRect(0, 0, size, size)
    }
    const pad = Math.round(size * (settings.padding / 100))
    const dim = size - pad * 2
    ctx.drawImage(img, pad, pad, dim, dim)
    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), 'image/png')
    })
  }, [loadImage, settings])

  const buildIco = useCallback(async (pngs: Blob[]): Promise<Blob> => {
    const sizes = [16, 32, 48, 64, 128, 256]
    const buffers = await Promise.all(pngs.map((p) => p.arrayBuffer()))
    const headerSize = 6 + sizes.length * 16
    const totalSize = headerSize + buffers.reduce((a, b) => a + b.byteLength, 0)
    const out = new Uint8Array(totalSize)
    const dv = new DataView(out.buffer)
    dv.setUint16(0, 0, true) // reserved
    dv.setUint16(2, 1, true) // type: icon
    dv.setUint16(4, sizes.length, true) // count
    let offset = headerSize
    for (let i = 0; i < sizes.length; i++) {
      const s = sizes[i]
      const b = buffers[i]
      const base = 6 + i * 16
      dv.setUint8(base, s === 256 ? 0 : s)
      dv.setUint8(base + 1, s === 256 ? 0 : s)
      dv.setUint8(base + 2, 0)
      dv.setUint8(base + 3, 0)
      dv.setUint16(base + 4, 1, true) // planes
      dv.setUint16(base + 6, 32, true) // bpp
      dv.setUint32(base + 8, b.byteLength, true)
      dv.setUint32(base + 12, offset, true)
      out.set(new Uint8Array(b), offset)
      offset += b.byteLength
    }
    return new Blob([out], { type: 'image/x-icon' })
  }, [])

  const generate = useCallback(async () => {
    if (!file && !emoji) {
      toast.error('Add an image or type an emoji first.')
      return
    }
    if (emoji && !emoji.trim()) {
      toast.error('Type an emoji first.')
      return
    }
    setBusy(true)
    try {
      const sizes = [16, 32, 48, 64, 128, 256]
      const pngs: Blob[] = []
      const newOutputs: { name: string; blob: Blob; url: string }[] = []
      for (const s of sizes) {
        const blob = await renderIcon(s)
        pngs.push(blob)
        const url = URL.createObjectURL(blob)
        newOutputs.push({ name: `favicon-${s}x${s}.png`, blob, url })
      }
      const ico = await buildIco(pngs)
      const icoUrl = URL.createObjectURL(ico)
      newOutputs.push({ name: 'favicon.ico', blob: ico, url: icoUrl })
      setIcoBlob(ico)
      setOutputs(newOutputs)
      toast.success('Favicon set generated!')
    } catch {
      toast.error('Could not generate favicons. Try a different image.')
    } finally {
      setBusy(false)
    }
  }, [file, emoji, renderIcon, buildIco])

  const clearAll = useCallback(() => {
    setFile(null)
    setEmoji('')
    setPreview(null)
    setOutputs([])
    setIcoBlob(null)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <DropZone onFile={pickFile} accept="image/*" label="Drop an image here or click to browse" />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-sm text-muted-foreground">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emoji">Emoji</Label>
            <Input
              id="emoji"
              value={emoji}
              onChange={(e) => {
                setEmoji(e.target.value)
                setFile(null)
                setPreview(null)
              }}
              placeholder="e.g. 🚀"
              maxLength={4}
              className="min-h-11 text-center text-2xl"
            />
          </div>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="transparent">Transparent background</Label>
              <Switch
                id="transparent"
                checked={settings.transparent}
                onCheckedChange={(v) => setSettings({ transparent: v })}
              />
            </div>
            {!settings.transparent && (
              <div className="space-y-2">
                <Label htmlFor="bg">Background color</Label>
                <Input
                  id="bg"
                  type="color"
                  value={settings.bg}
                  onChange={(e) => setSettings({ bg: e.target.value })}
                  className="h-11 w-full"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="padding">Padding: {settings.padding}%</Label>
              <input
                id="padding"
                type="range"
                min={0}
                max={50}
                value={settings.padding}
                onChange={(e) => setSettings({ padding: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={generate} disabled={busy} className="min-h-11">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
              Generate Favicons
            </Button>
            {(file || emoji) && (
              <Button variant="outline" onClick={clearAll} className="min-h-11">
                <Trash2 className="mr-2 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-6">
            <Label className="mb-3 block text-sm">Preview</Label>
            {preview ? (
              <img src={preview} alt="Source" className="mx-auto h-32 w-32 rounded-lg object-contain" />
            ) : emoji ? (
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-lg bg-background text-6xl">
                {emoji}
              </div>
            ) : (
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-lg border-2 border-dashed text-muted-foreground">
                No source
              </div>
            )}
          </div>

          {outputs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Generated files</Label>
                <DownloadAllButton
                  items={outputs.map((o) => ({ name: o.name, blob: o.blob }))}
                  filename="favicon-set.zip"
                  className="min-h-11"
                />
              </div>
              <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border">
                {outputs.map((o) => (
                  <div key={o.name} className="flex items-center gap-2 border-b px-3 py-2 last:border-0">
                    <span className="flex-1 truncate text-sm">{o.name}</span>
                    <span className="text-xs text-muted-foreground">{Math.round(o.blob.size / 1024)} KB</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      onClick={() => {
                        downloadBlob(o.blob, safeFilename(o.name))
                        toast.success(`${o.name} downloaded`)
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      onClick={async () => {
                        const text = await o.blob.text()
                        await copyWithFeedback(btoa(text))
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
