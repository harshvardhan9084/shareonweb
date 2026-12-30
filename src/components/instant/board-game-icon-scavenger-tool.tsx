'use client'

// Icon Scavenger — extract individual transparent icons from a crowded board-game
// photo using edge detection, clustering, zoom, and a manual lasso crop. All
// processing happens on-device with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes, downloadBlob, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { edgeThreshold: 40, minClusterSize: 12, zoom: 1 }

type Cluster = { id: number; x: number; y: number; w: number; h: number; label: string }

export function BoardGameIconScavengerTool() {
  const [settings, set] = useToolSettings('board-game-icon-scavenger', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lassoRef = useRef<HTMLCanvasElement>(null)
  const [clusters, setClusters] = useState<Cluster[]>([])
  const [selected, setSelected] = useState<Cluster | null>(null)
  const [imageSrc, setImageSrc] = useState<string>('')
  const [isLasso, setIsLasso] = useState(false)
  const [lassoPoints, setLassoPoints] = useState<{ x: number; y: number }[]>([])
  const [imageName, setImageName] = useState('icons')
  const [imageSize, setImageSize] = useState(0)

  const detectClusters = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const gray = new Uint8ClampedArray(width * height)
    for (let i = 0; i < data.length; i += 4) {
      gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    }
    const edges = new Uint8Array(width * height)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x
        const dx = gray[i + 1] - gray[i - 1]
        const dy = gray[i + width] - gray[i - width]
        const mag = Math.sqrt(dx * dx + dy * dy)
        if (mag > settings.edgeThreshold) edges[i] = 1
      }
    }
    // Flood-fill connected components on edge map
    const visited = new Uint8Array(width * height)
    const found: Cluster[] = []
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        if (!edges[i] || visited[i]) continue
        const stack = [i]
        let minX = x, maxX = x, minY = y, maxY = y, count = 0
        while (stack.length) {
          const p = stack.pop()!
          if (visited[p]) continue
          visited[p] = 1
          count++
          const px = p % width, py = Math.floor(p / width)
          if (px < minX) minX = px
          if (px > maxX) maxX = px
          if (py < minY) minY = py
          if (py > maxY) maxY = py
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = px + dx, ny = py + dy
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const np = ny * width + nx
                if (edges[np] && !visited[np]) stack.push(np)
              }
            }
          }
        }
        if (count >= settings.minClusterSize) {
          found.push({ id: found.length, x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, label: `icon-${found.length + 1}` })
        }
      }
    }
    setClusters(found)
    if (found.length) {
      setSelected(found[0])
      toast.success(`Found ${found.length} icon clusters.`)
    } else {
      toast.error('No clusters found. Try lowering the edge threshold.')
    }
  }, [settings.edgeThreshold, settings.minClusterSize])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setImageSrc(result)
      setImageName(file.name.replace(/\.[^.]+$/, ''))
      setImageSize(file.size)
      const img = new Image()
      img.onload = () => detectClusters(img)
      img.src = result
    }
    reader.readAsDataURL(file)
  }, [detectClusters])

  const exportCluster = useCallback((cluster: Cluster) => {
    const src = canvasRef.current
    if (!src) return
    const out = document.createElement('canvas')
    out.width = cluster.w
    out.height = cluster.h
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(src, cluster.x, cluster.y, cluster.w, cluster.h, 0, 0, cluster.w, cluster.h)
    out.toBlob((b) => {
      if (!b) return
      downloadBlob(b, `${cluster.label}.png`)
    }, 'image/png')
  }, [])

  const exportAll = useCallback(() => {
    const src = canvasRef.current
    if (!src || !clusters.length) return
    const blobs: { name: string; blob: Blob }[] = []
    let pending = clusters.length
    clusters.forEach((c) => {
      const out = document.createElement('canvas')
      out.width = c.w
      out.height = c.h
      const ctx = out.getContext('2d')
      if (!ctx) { pending--; return }
      ctx.drawImage(src, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h)
      out.toBlob((b) => {
        if (b) blobs.push({ name: `${c.label}.png`, blob: b })
        pending--
        if (pending === 0 && blobs.length) {
          // Trigger download via a hidden link or let DownloadAllButton handle it
          // We expose the blobs to the button through a state
          setAllBlobs(blobs)
        }
      }, 'image/png')
    })
  }, [clusters])

  const [allBlobs, setAllBlobs] = useState<{ name: string; blob: Blob }[]>([])

  const handleLassoDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isLasso) return
    const rect = lassoRef.current!.getBoundingClientRect()
    const x = (e.clientX - rect.left) / settings.zoom
    const y = (e.clientY - rect.top) / settings.zoom
    setLassoPoints([{ x, y }])
  }, [isLasso, settings.zoom])

  const handleLassoMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isLasso || !lassoPoints.length) return
    const rect = lassoRef.current!.getBoundingClientRect()
    const x = (e.clientX - rect.left) / settings.zoom
    const y = (e.clientY - rect.top) / settings.zoom
    setLassoPoints((prev) => [...prev, { x, y }])
  }, [isLasso, lassoPoints.length, settings.zoom])

  const handleLassoUp = useCallback(() => {
    if (!isLasso || lassoPoints.length < 3) {
      setLassoPoints([])
      return
    }
    const minX = Math.min(...lassoPoints.map((p) => p.x))
    const maxX = Math.max(...lassoPoints.map((p) => p.x))
    const minY = Math.min(...lassoPoints.map((p) => p.y))
    const maxY = Math.max(...lassoPoints.map((p) => p.y))
    if (maxX - minX < 4 || maxY - minY < 4) {
      setLassoPoints([])
      toast.error('Lasso region too small.')
      return
    }
    const newCluster: Cluster = {
      id: clusters.length,
      x: Math.floor(minX),
      y: Math.floor(minY),
      w: Math.ceil(maxX - minX),
      h: Math.ceil(maxY - minY),
      label: `icon-${clusters.length + 1}`,
    }
    setClusters((prev) => [...prev, newCluster])
    setSelected(newCluster)
    setLassoPoints([])
    toast.success('Manual crop added.')
  }, [isLasso, lassoPoints, clusters.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Edge detection and cropping all happen in this tab — your image never leaves this device." />
      {!imageSrc && (
        <DropZone
          onFiles={handleFiles}
          title="Drop your board-game photo here"
          hint="PNG, JPG, or WebP — any photo with small icons works"
          accept="image/*"
          multiple={false}
        />
      )}
      {imageSrc && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="image-name" className="text-sm">Image</Label>
              <div className="text-sm text-muted-foreground">{imageName} · {formatBytes(imageSize)}</div>
            </div>
            <Button variant="outline" className="min-h-11" onClick={() => { setImageSrc(''); setClusters([]); setSelected(null); setAllBlobs([]) }}>
              Replace
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="threshold" className="text-sm">Edge threshold</Label>
                <input
                  id="threshold"
                  type="range"
                  min={10}
                  max={100}
                  value={settings.edgeThreshold}
                  onChange={(e) => set({ edgeThreshold: Number(e.target.value) })}
                  className="flex-1"
                  aria-label="Edge threshold"
                />
                <span className="text-sm tabular-nums w-8 text-right">{settings.edgeThreshold}</span>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="zoom" className="text-sm">Zoom</Label>
                <input
                  id="zoom"
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.1}
                  value={settings.zoom}
                  onChange={(e) => set({ zoom: Number(e.target.value) })}
                  className="flex-1"
                  aria-label="Zoom"
                />
                <span className="text-sm tabular-nums w-8 text-right">{settings.zoom}×</span>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="min-size" className="text-sm">Min cluster size</Label>
                <input
                  id="min-size"
                  type="range"
                  min={4}
                  max={50}
                  value={settings.minClusterSize}
                  onChange={(e) => set({ minClusterSize: Number(e.target.value) })}
                  className="flex-1"
                  aria-label="Minimum cluster size"
                />
                <span className="text-sm tabular-nums w-8 text-right">{settings.minClusterSize}</span>
              </div>
              <div className="relative overflow-hidden rounded-md border bg-background" style={{ width: '100%', minHeight: 300 }}>
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto"
                  style={{ transform: `scale(${settings.zoom})`, transformOrigin: 'top left' }}
                />
                <canvas
                  ref={lassoRef}
                  className="absolute inset-0 w-full h-full cursor-crosshair"
                  onMouseDown={handleLassoDown}
                  onMouseMove={handleLassoMove}
                  onMouseUp={handleLassoUp}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={isLasso ? 'default' : 'outline'}
                  className="min-h-11 flex-1"
                  onClick={() => setIsLasso((v) => !v)}
                >
                  {isLasso ? 'Finish Lasso' : 'Lasso Crop'}
                </Button>
                <Button
                  variant="outline"
                  className="min-h-11 flex-1"
                  onClick={() => { const img = new Image(); img.src = imageSrc; img.onload = () => detectClusters(img) }}
                >
                  Re-detect
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Detected clusters ({clusters.length})</Label>
              <div className="max-h-[320px] overflow-y-auto space-y-2 rounded-md border p-2">
                {clusters.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center gap-2 rounded-md p-2 cursor-pointer ${selected?.id === c.id ? 'bg-accent' : 'hover:bg-accent/50'}`}
                    onClick={() => setSelected(c)}
                  >
                    <input
                      className="min-h-11 min-w-0 flex-1 rounded-md border bg-transparent px-2 text-sm"
                      value={c.label}
                      onChange={(e) => setClusters((prev) => prev.map((p) => p.id === c.id ? { ...p, label: e.target.value } : p))}
                      aria-label={`Label for cluster ${c.id + 1}`}
                    />
                    <Button variant="ghost" size="sm" className="min-h-11" onClick={() => exportCluster(c)}>
                      PNG
                    </Button>
                  </div>
                ))}
                {!clusters.length && <div className="text-sm text-muted-foreground p-2">No clusters yet — try adjusting the threshold.</div>}
              </div>
              {selected && (
                <div className="rounded-md border p-3 space-y-2">
                  <Label className="text-sm">Selected: {selected.label}</Label>
                  <div className="text-xs text-muted-foreground">
                    {selected.w}×{selected.h}px at ({selected.x}, {selected.y})
                  </div>
                  <div className="flex gap-2">
                    <Button className="min-h-11 flex-1" onClick={() => exportCluster(selected)}>
                      Download PNG
                    </Button>
                    <Button variant="outline" className="min-h-11 flex-1" onClick={() => setClusters((prev) => prev.filter((p) => p.id !== selected.id))}>
                      Delete
                    </Button>
                  </div>
                </div>
              )}
              {allBlobs.length > 1 && (
                <DownloadAllButton files={allBlobs} archiveName="icons.zip" />
              )}
              {clusters.length > 1 && allBlobs.length === 0 && (
                <Button variant="outline" className="min-h-11 w-full" onClick={exportAll}>
                  Prepare ZIP
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
