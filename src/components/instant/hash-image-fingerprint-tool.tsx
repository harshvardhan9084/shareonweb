'use client'

// Image Hash Matcher — computes average, difference, and perceptual hashes
// for uploaded images, builds a similarity matrix, and highlights near-duplicates.
// All pixel sampling happens in this tab via the Canvas API; nothing is uploaded.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useFilePick, DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { hash: 'p' }

// Hash a downscaled grayscale bitmap (8x8 for a/d, 32x32 for p).
// Returns a Uint8Array of bits (0 or 1) of length 64.
function computeHash(img: HTMLImageElement, kind: string): Uint8Array {
  const size = kind === 'p' ? 32 : 8
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, size, size)
  const data = ctx.getImageData(0, 0, size, size).data
  const gray = new Float32Array(size * size)
  let sum = 0
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
    sum += gray[i]
  }
  const avg = sum / gray.length
  const bits = new Uint8Array(64)
  if (kind === 'a') {
    for (let i = 0; i < gray.length; i++) bits[i] = gray[i] >= avg ? 1 : 0
  } else if (kind === 'd') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x
        const right = x + 1 < size ? gray[i + 1] : gray[i]
        bits[i] = gray[i] >= right ? 1 : 0
      }
    }
  } else {
    // Perceptual: 8x8 DCT (simplified) then compare to median.
    const dct = new Float32Array(64)
    for (let v = 0; v < 8; v++) {
      for (let u = 0; u < 8; u++) {
        let s = 0
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const cu = u === 0 ? 1 / Math.sqrt(2) : 1
            const cv = v === 0 ? 1 / Math.sqrt(2) : 1
            s += gray[y * 8 + x] * Math.cos(((2 * x + 1) * u * Math.PI) / 16) * Math.cos(((2 * y + 1) * v * Math.PI) / 16) * cu * cv
          }
        }
        dct[v * 8 + u] = s / 4
      }
    }
    const low = dct.slice(1, 64) // skip DC
    const sorted = [...low].sort((a, b) => a - b)
    const median = sorted[31]
    for (let i = 0; i < low.length; i++) bits[i] = low[i] >= median ? 1 : 0
  }
  return bits
}

function hamming(a: Uint8Array, b: Uint8Array): number {
  let d = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++
  return d
}

function similarity(a: Uint8Array, b: Uint8Array): number {
  return Math.round((1 - hamming(a, b) / 64) * 100)
}

interface ImgEntry { id: string; name: string; blob: Blob; url: string; img: HTMLImageElement; hashes: Record<string, Uint8Array> }

export function HashImageFingerprintTool() {
  const [entries, setEntries] = useState<ImgEntry[]>([])
  const [selected, setSelected] = useState<[number, number] | null>(null)
  const [settings, set] = useToolSettings('hash-image-fingerprint', DEFAULTS)
  const dragRef = useRef<number | null>(null)

  const hashKey = settings.hash === 'a' ? 'a' : settings.hash === 'd' ? 'd' : 'p'
  const hashLabel = settings.hash === 'a' ? 'Average' : settings.hash === 'd' ? 'Difference' : 'Perceptual'

  const loadFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const hashes = { a: computeHash(img, 'a'), d: computeHash(img, 'd'), p: computeHash(img, 'p') }
      setEntries(prev => [...prev, { id: crypto.randomUUID(), name: file.name, blob: file, url, img, hashes }])
    }
    img.onerror = () => toast.error(`Could not read ${file.name}`)
    img.src = url
  }, [])

  const onFiles = useCallback((files: File[]) => {
    const images = files.filter(f => f.type.startsWith('image/'))
    if (images.length === 0) { toast.error('No image files found.'); return }
    images.forEach(loadFile)
  }, [loadFile])

  const { pick, input } = useFilePick('image/*', true, false, onFiles)

  const pairs = useMemo(() => {
    const out: { i: number; j: number; s: number }[] = []
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        out.push({ i, j, s: similarity(entries[i].hashes[hashKey], entries[j].hashes[hashKey]) })
      }
    }
    return out.sort((a, b) => b.s - a.s)
  }, [entries, hashKey])

  const clear = useCallback(() => { setEntries([]); setSelected(null) }, [])

  const downloadTable = useCallback(() => {
    if (entries.length < 2) { toast.error('Add at least two images.'); return }
    let csv = 'Image,Similarity\n'
    pairs.forEach(p => { csv += `${entries[p.i].name},${p.s}%\n` })
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'hash-similarity.csv')
  }, [entries, pairs])

  const onDragStart = (i: number) => { dragRef.current = i }
  const onDrop = (j: number) => {
    const from = dragRef.current
    if (from === null || from === j) return
    setEntries(prev => {
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(j, 0, moved)
      return next
    })
    dragRef.current = null
  }

  const overlay = selected !== null ? (() => {
    const [a, b] = selected
    if (a >= entries.length || b >= entries.length) return null
    const A = entries[a]
    const B = entries[b]
    const size = 64
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(A.img, 0, 0, size, size)
    const da = ctx.getImageData(0, 0, size, size).data
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(B.img, 0, 0, size, size)
    const db = ctx.getImageData(0, 0, size, size).data
    const out = document.createElement('canvas')
    out.width = size
    out.height = size
    const octx = out.getContext('2d')!
    const id = octx.createImageData(size, size)
    for (let i = 0; i < da.length; i += 4) {
      const diff = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])
      const v = Math.min(255, diff / 3)
      id.data[i] = v
      id.data[i + 1] = v
      id.data[i + 2] = v
      id.data[i + 3] = 255
    }
    octx.putImageData(id, 0, 0)
    return { A, B, heatUrl: out.toDataURL() }
  })() : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Images are read via the Canvas API in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="hash-select">Hash type</Label>
        <Select value={settings.hash} onValueChange={(v) => set({ hash: v })}>
          <SelectTrigger id="hash-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select hash" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Average</SelectItem>
            <SelectItem value="d">Difference</SelectItem>
            <SelectItem value="p">Perceptual</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DropZone onFiles={onFiles} title="Drop images here" hint="PNG, JPG, WebP — or click to browse" accept="image/*" multiple={true} />
      {input}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={pick} variant="outline" className="min-h-11">Add images</Button>
          <Button onClick={clear} variant="outline" className="min-h-11">Clear all</Button>
          <Button onClick={downloadTable} variant="outline" className="min-h-11">Download CSV</Button>
        </div>
      )}
      {entries.length > 1 && (
        <div className="rounded-lg border bg-background p-4">
          <h3 className="mb-2 text-sm font-medium">Similarity matrix ({hashLabel})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left font-medium text-muted-foreground">Pair</th>
                  <th className="text-right font-medium text-muted-foreground">Match</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p, idx) => (
                  <tr key={idx} className={cn('border-t cursor-pointer', p.s >= 90 && 'bg-emerald-500/5')} onClick={() => setSelected([p.i, p.j])}>
                    <td className="py-2 pr-2">{entries[p.i].name} ↔ {entries[p.j].name}</td>
                    <td className="py-2 text-right">
                      <Badge variant={p.s >= 90 ? 'default' : 'secondary'} className="min-w-16 justify-center">{p.s}%</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {overlay && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Overlay: {overlay.A.name} vs {overlay.B.name}</h3>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setSelected(null)}>Close</Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <figure>
              <img src={overlay.A.url} alt={overlay.A.name} className="w-full rounded-md border object-contain" />
              <figcaption className="mt-1 text-xs text-muted-foreground break-all">{overlay.A.name} ({formatBytes(overlay.A.blob.size)})</figcaption>
            </figure>
            <figure>
              <img src={overlay.B.url} alt={overlay.B.name} className="w-full rounded-md border object-contain" />
              <figcaption className="mt-1 text-xs text-muted-foreground break-all">{overlay.B.name} ({formatBytes(overlay.B.blob.size)})</figcaption>
            </figure>
          </div>
          <figure>
            <img src={overlay.heatUrl} alt="Pixel-difference heatmap" className="w-full max-w-64 rounded-md border" />
            <figcaption className="mt-1 text-xs text-muted-foreground">Pixel-difference heatmap (brighter = more different)</figcaption>
          </figure>
        </div>
      )}
      {entries.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {entries.map((e, i) => (
            <button
              key={e.id}
              draggable
              onDragStart={() => onDragStart(i)}
              onDragOver={(ev) => ev.preventDefault()}
              onDrop={() => onDrop(i)}
              className="group relative min-h-11 rounded-md border p-1 text-left hover:bg-accent"
              aria-label={`Drag to reorder ${e.name}`}
            >
              <img src={e.url} alt={e.name} className="h-12 w-12 rounded object-cover" />
              <span className="absolute inset-x-0 bottom-0 rounded-b-md bg-black/50 px-1 text-[10px] text-white truncate">{i + 1}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
