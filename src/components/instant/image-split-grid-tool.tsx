'use client'

// Image Grid Splitter — slices one image into equal tiles for Instagram grids
// or print sheets. Uses the Canvas API entirely in this tab, so the image
// never leaves your device.

import { useCallback, useRef, useState } from 'react'
import { Download, FileImage, Grid2x2, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  DropZone,
  PrivacyStrip,
  formatBytes,
  downloadBlob,
  safeFilename,
  DownloadAllButton,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import JSZip from 'jszip'

const GRID_OPTIONS = [2, 3, 4, 5, 6, 7, 8]

export function ImageSplitGridTool() {
  const [settings, setSettings] = useToolSettings('image-split-grid', { cols: 3, rows: 3 })
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [cols, setCols] = useState(settings.cols)
  const [rows, setRows] = useState(settings.rows)
  const [previewUrl, setPreviewUrl] = useState('')
  const [tiles, setTiles] = useState<{ blob: Blob; url: string; name: string }[]>([])
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const splitImage = useCallback(() => {
    if (!image) {
      toast.error('Pick an image first.')
      return
    }
    setBusy(true)
    // Defer to next tick so the spinner paints.
    setTimeout(() => {
      try {
        const tileW = Math.floor(image.naturalWidth / cols)
        const tileH = Math.floor(image.naturalHeight / rows)
        if (tileW < 1 || tileH < 1) {
          setBusy(false)
          toast.error('Image is too small for that grid.')
          return
        }
        const newTiles: { blob: Blob; url: string; name: string }[] = []
        const canvas = canvasRef.current ?? document.createElement('canvas')
        canvas.width = tileW
        canvas.height = tileH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          setBusy(false)
          toast.error('Canvas 2D context unavailable.')
          return
        }
        const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
        let completed = 0
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.clearRect(0, 0, tileW, tileH)
            ctx.drawImage(image, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH)
            canvas.toBlob((blob) => {
              if (blob) {
                const name = `${base}_${r + 1}x${c + 1}.png`
                newTiles.push({ blob, url: URL.createObjectURL(blob), name })
              }
              completed++
              if (completed === rows * cols) {
                setTiles(newTiles)
                setBusy(false)
                toast.success(`Created ${newTiles.length} tiles.`)
              }
            }, 'image/png')
          }
        }
      } catch {
        setBusy(false)
        toast.error('Could not split that image.')
      }
    }, 30)
  }, [image, cols, rows, fileName])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setFileName(file.name)
        setFileSize(formatBytes(file.size))
        setPreviewUrl(reader.result as string)
        setTiles([])
      }
      img.onerror = () => toast.error('That file does not look like an image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { openPicker } = useFilePick(handleFile)

  const downloadAll = useCallback(async () => {
    if (tiles.length === 0) {
      toast.error('No tiles to download yet.')
      return
    }
    const zip = new JSZip()
    const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'grid')
    tiles.forEach((tile, i) => {
      zip.file(`${base}_tile_${i + 1}.png`, tile.blob)
    })
    const blob = await zip.generateAsync({ type: 'blob' })
    downloadBlob(blob, `${base}_grid.zip`)
    toast.success('ZIP downloaded.')
  }, [tiles, fileName])

  const clear = useCallback(() => {
    tiles.forEach((t) => URL.revokeObjectURL(t.url))
    setImage(null)
    setFileName('')
    setFileSize('')
    setPreviewUrl('')
    setTiles([])
  }, [tiles])

  const updateCols = useCallback((v: string) => {
    const n = Number(v)
    setCols(n)
    settings.cols = n
  }, [settings])

  const updateRows = useCallback((v: string) => {
    const n = Number(v)
    setRows(n)
    settings.rows = n
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No image is ever uploaded." />

      {!image ? (
        <DropZone onFile={handleFile} accept="image/*" label="Drop an image here or click to browse" />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <FileImage className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{fileName}</span>
            <span className="text-xs text-muted-foreground">{fileSize}</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={clear}>
              <Trash2 className="mr-1 h-4 w-4" /> Change image
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cols">Columns</Label>
              <Select id="cols" value={String(cols)} onValueChange={updateCols} className="min-h-11">
                {GRID_OPTIONS.map((n) => (
                  <option key={n} value={String(n)}>{n}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rows">Rows</Label>
              <Select id="rows" value={String(rows)} onValueChange={updateRows} className="min-h-11">
                {GRID_OPTIONS.map((n) => (
                  <option key={n} value={String(n)}>{n}</option>
                ))}
              </Select>
            </div>
          </div>

          <Button onClick={splitImage} className="min-h-11 w-full sm:w-auto" disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Grid2x2 className="mr-2 h-4 w-4" />}
            {busy ? 'Splitting…' : 'Split image'}
          </Button>

          {previewUrl && (
            <div className="rounded-lg border border-border p-3">
              <img src={previewUrl} alt="Original preview" className="max-h-48 w-auto rounded" />
            </div>
          )}

          {tiles.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{tiles.length} tiles</span>
                <DownloadAllButton onClick={downloadAll} />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {tiles.map((tile, i) => (
                  <div key={i} className="group relative overflow-hidden rounded-md border border-border">
                    <img src={tile.url} alt={`Tile ${i + 1}`} className="aspect-square w-full object-cover" />
                    <Button
                      variant="outline"
                      size="sm"
                      className="absolute inset-x-0 bottom-0 min-h-11 rounded-none border-0 bg-background/80 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={() => downloadBlob(tile.blob, tile.name)}
                    >
                      <Download className="mr-1 h-3 w-3" /> Save
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
