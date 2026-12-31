'use client'

// Image Grid Splitter — splits one image into equal tiles for Instagram grids
// or print sheets. Runs entirely on-device using the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rows: '3', cols: '3' }

const ROW_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
const COL_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']

export function ImageSplitGridTool() {
  const [settings, set] = useToolSettings('image-split-grid', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [tiles, setTiles] = useState<{ name: string; blob: Blob }[]>([])
  const [sourceName, setSourceName] = useState('')

  const splitImage = useCallback((img: HTMLImageElement, name: string) => {
    const rows = parseInt(settings.rows, 10)
    const cols = parseInt(settings.cols, 10)
    if (!rows || !cols || rows < 1 || cols < 1) {
      toast.error('Choose at least one row and one column.')
      return
    }

    const tileW = Math.floor(img.naturalWidth / cols)
    const tileH = Math.floor(img.naturalHeight / rows)
    if (tileW < 1 || tileH < 1) {
      toast.error('The image is too small for that grid.')
      return
    }

    const out: { name: string; blob: Blob }[] = []
    let pending = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const canvas = document.createElement('canvas')
        canvas.width = tileW
        canvas.height = tileH
        const ctx = canvas.getContext('2d')
        if (!ctx) continue
        ctx.drawImage(img, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH)
        pending++
        canvas.toBlob((blob) => {
          if (!blob) return
          out.push({ name: `${name}_r${r + 1}c${c + 1}.png`, blob })
          pending--
          if (pending === 0) {
            setTiles([...out])
            toast.success(`Split into ${rows * cols} tiles.`)
          }
        }, 'image/png')
      }
    }
  }, [settings.rows, settings.cols])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Pick an image file first.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSource(img)
      const base = file.name.replace(/\.[^.]+$/, '') || 'image'
      setSourceName(base)
      setTiles([])
      splitImage(img, base)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('That file is not a readable image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [splitImage])

  const handleGridChange = useCallback((type: 'rows' | 'cols', value: string) => {
    set({ [type]: value })
    if (source) splitImage(source, sourceName)
  }, [source, sourceName, set, splitImage])

  const downloadSingle = useCallback((tile: { name: string; blob: Blob }) => {
    const url = URL.createObjectURL(tile.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = tile.name
    a.click()
    URL.revokeObjectURL(url)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab with the Canvas API. Your image never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an image"
        hint="PNG, JPG, or WebP"
        accept="image/*"
        multiple={false}
      />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="rows-select" className="text-sm font-medium">Rows</Label>
          <Select value={settings.rows} onValueChange={(v) => handleGridChange('rows', v)}>
            <SelectTrigger id="rows-select" className="min-h-11">
              <span>{settings.rows}</span>
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {ROW_OPTIONS.map((o) => (
              <SelectItem key={o} value={o}>{o}</SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cols-select" className="text-sm font-medium">Columns</Label>
          <Select value={settings.cols} onValueChange={(v) => handleGridChange('cols', v)}>
            <SelectTrigger id="cols-select" className="min-h-11">
              <span>{settings.cols}</span>
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {COL_OPTIONS.map((o) => (
              <SelectItem key={o} value={o}>{o}</SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {source && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Preview of the {settings.rows} × {settings.cols} grid:
          </p>
          <div
            className="grid gap-0.5 rounded-md border bg-background p-2"
            style={{
              gridTemplateColumns: `repeat(${settings.cols}, 1fr)`,
              gridTemplateRows: `repeat(${settings.rows}, 1fr)`,
              maxHeight: '320px',
              overflow: 'hidden',
            }}
          >
            {Array.from({ length: parseInt(settings.rows, 10) * parseInt(settings.cols, 10) }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-sm">
                <img
                  src={source.src}
                  alt=""
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: `${(i % parseInt(settings.cols, 10)) * 100}% ${Math.floor(i / parseInt(settings.cols, 10)) * 100}%`,
                  }}
                />
              </div>
            ))}
          </div>
          {tiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <DownloadAllButton files={tiles} archiveName={`${sourceName}-grid.zip`} />
              {tiles.slice(0, 4).map((tile) => (
                <Button key={tile.name} variant="outline" className="min-h-11" onClick={() => downloadSingle(tile)}>
                  {tile.name}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      {!source && (
        <p className="text-sm text-muted-foreground">
          Drop an image above to see your grid here.
        </p>
      )}
    </div>
  )
}
