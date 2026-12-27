'use client'

// Target Size Image — compress an image until it lands under an exact KB
// target. Re-encodes progressively with the Canvas API, entirely on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, formatBytes, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { targetKb: 100, quality: 0.8 }

export function ImageFileSizeTargetTool() {
  const [settings, set] = useToolSettings('image-file-size-target', DEFAULTS)
  const [result, setResult] = useState<{ blob: Blob; name: string; width: number; height: number } | null>(null)
  const [active, setActive] = useState(false)
  const sourceRef = useRef<{ blob: Blob; name: string } | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    sourceRef.current = { blob: file, name: file.name }
    setResult(null)
    toast.success(`Loaded ${file.name}`)
  })

  const compress = useCallback(async () => {
    const source = sourceRef.current
    if (!source) {
      toast.error('Pick an image first.')
      return
    }
    const targetBytes = settings.targetKb * 1024
    if (!targetBytes || targetBytes <= 0) {
      toast.error('Enter a valid KB target.')
      return
    }
    setActive(true)
    try {
      const bitmap = await createImageBitmap(source.blob)
      const scale = Math.min(1, Math.sqrt((4096 * 4096) / (bitmap.width * bitmap.height)))
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.drawImage(bitmap, 0, 0, width, height)
      bitmap.close()

      let quality = settings.quality
      let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob && blob.size > targetBytes) {
        let lo = 0.05
        let hi = quality
        for (let i = 0; i < 10; i++) {
          const mid = (lo + hi) / 2
          blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', mid))
          if (!blob) break
          if (blob.size > targetBytes) hi = mid
          else lo = mid
        }
      }
      if (!blob) throw new Error('Encoding failed')
      const base = source.name.replace(/\.[^.]+$/, '') || 'image'
      setResult({ blob, name: `${base}-${settings.targetKb}kb.jpg`, width, height })
      toast.success(`Result: ${formatBytes(blob.size)}`)
    } catch {
      toast.error('Could not process that image.')
    } finally {
      setActive(false)
    }
  }, [settings.targetKb, settings.quality])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All compression happens in this tab with the Canvas API. Your image never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="target-kb">Target size (KB)</Label>
        <Input
          id="target-kb"
          type="number"
          min={1}
          max={10240}
          value={settings.targetKb}
          onChange={(e) => set({ targetKb: Math.max(1, Number(e.target.value) || 1) })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={pick} variant="outline" className="min-h-11 flex-1">
          {sourceRef.current ? 'Change image' : 'Pick an image'}
        </Button>
        <Button onClick={compress} disabled={active || !sourceRef.current} className="min-h-11 flex-1">
          {active ? 'Compressing…' : 'Compress'}
        </Button>
      </div>
      {input}
      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="text-sm text-muted-foreground">
            Result: <span className="font-medium text-foreground">{formatBytes(result.blob.size)}</span> · {result.width}×{result.height}px
          </div>
          <DownloadAllButton files={[{ name: result.name, blob: result.blob }]} archiveName={`${result.name}.zip`} />
        </div>
      )}
    </div>
  )
}
