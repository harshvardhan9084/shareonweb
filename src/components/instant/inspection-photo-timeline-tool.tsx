'use client'

// Inspection Photo Timeline — builds a dated visual timeline of property condition
// from inspection photos. Uses EXIF dates when present, falls back to upload order,
// and exports the whole timeline as a single grid PNG. All on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useFilePick, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { cols: 3 }

interface PhotoEntry {
  id: string
  file: File
  url: string
  date?: string
  note: string
}

function readExifDate(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const buf = reader.result as ArrayBuffer
        const bytes = new Uint8Array(buf)
        const text = new TextDecoder('latin1').decode(bytes)
        const m = text.match(/20\d{2}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/)
        resolve(m ? m[0].replace(/:/g, '-').slice(0, 10) : undefined)
      } catch {
        resolve(undefined)
      }
    }
    reader.onerror = () => resolve(undefined)
    reader.readAsArrayBuffer(file)
  })
}

export function InspectionPhotoTimelineTool() {
  const [photos, setPhotos] = useState<PhotoEntry[]>([])
  const [settings, set] = useToolSettings('inspection-photo-timeline', DEFAULTS)

  const addFiles = useCallback(async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (!images.length) {
      toast.error('Please pick at least one image file.')
      return
    }
    const entries: PhotoEntry[] = []
    for (const file of images) {
      const date = await readExifDate(file)
      entries.push({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        date,
        note: '',
      })
    }
    setPhotos((prev) => {
      const merged = [...prev, ...entries]
      return merged.sort((a, b) => {
        if (a.date && b.date) return a.date.localeCompare(b.date)
        return 0
      })
    })
    toast.success(`Added ${entries.length} photo${entries.length > 1 ? 's' : ''}.`)
  }, [])

  const { pick, input } = useFilePick('image/*', true, false, addFiles)

  const move = useCallback((idx: number, dir: -1 | 1) => {
    setPhotos((prev) => {
      const next = [...prev]
      const target = idx + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }, [])

  const updateNote = useCallback((id: string, note: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, note } : p)))
  }, [])

  const removePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((p) => p.id !== id)
    })
  }, [])

  const clearAll = useCallback(() => {
    setPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url))
      return []
    })
  }, [])

  const exportPng = useCallback(() => {
    if (!photos.length) {
      toast.error('Add at least one photo first.')
      return
    }
    const cols = settings.cols
    const cellW = 320
    const cellH = 260
    const pad = 16
    const rows = Math.ceil(photos.length / cols)
    const canvas = document.createElement('canvas')
    canvas.width = cols * cellW
    canvas.height = rows * cellH
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    let loaded = 0
    const total = photos.length
    photos.forEach((photo, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = col * cellW + pad
      const y = row * cellH + pad
      const img = new Image()
      img.onload = () => {
        const ratio = Math.min((cellW - pad * 2) / img.width, (cellH - 70) / img.height)
        const w = img.width * ratio
        const h = img.height * ratio
        ctx.drawImage(img, x + (cellW - pad * 2 - w) / 2, y, w, h)
        ctx.fillStyle = '#333333'
        ctx.font = '12px sans-serif'
        ctx.fillText(photo.date || 'Upload order', x, y + h + 20)
        ctx.fillText(photo.note || '(no note)', x, y + h + 38)
        loaded += 1
        if (loaded === total) {
          canvas.toBlob((blob) => {
            if (blob) downloadBlob(blob, 'inspection-timeline.png')
          }, 'image/png')
        }
      }
      img.onerror = () => {
        loaded += 1
        if (loaded === total) {
          canvas.toBlob((blob) => {
            if (blob) downloadBlob(blob, 'inspection-timeline.png')
          }, 'image/png')
        }
      }
      img.src = photo.url
    })
  }, [photos, settings.cols])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All photos are processed on this device with the Canvas API. Nothing is ever uploaded." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11">Add photos</Button>
        {photos.length > 0 && (
          <TwoStepClear
            question="Clear all photos?"
            onErase={clearAll}
          />
        )}
        <div className="flex items-center gap-2">
          <Label htmlFor="cols" className="text-sm">Columns</Label>
          <select
            id="cols"
            className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
            value={settings.cols}
            onChange={(e) => set({ cols: Number(e.target.value) })}
          >
            {[2, 3, 4].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>
      {photos.length > 0 && (
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${settings.cols}, minmax(0, 1fr))` }}>
          {photos.map((photo, idx) => (
            <div key={photo.id} className="rounded-lg border border-border bg-background p-3 space-y-2">
              <img src={photo.url} alt={photo.note || `Photo ${idx + 1}`} className="w-full h-32 object-cover rounded-md" />
              <div className="text-xs text-muted-foreground">
                {photo.date || 'No EXIF date — upload order'}
              </div>
              <Input
                value={photo.note}
                onChange={(e) => updateNote(photo.id, e.target.value)}
                placeholder="Add a note…"
                className="min-h-11 text-sm"
                aria-label={`Note for photo ${idx + 1}`}
              />
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => move(idx, -1)} disabled={idx === 0}>Up</Button>
                <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => move(idx, 1)} disabled={idx === photos.length - 1}>Down</Button>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removePhoto(photo.id)}>Remove</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {photos.length > 0 && (
        <Button onClick={exportPng} className="min-h-11 w-full sm:w-auto">Export as PNG grid</Button>
      )}
    </div>
  )
}
