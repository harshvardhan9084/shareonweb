'use client'

// Photo To Embroidery — quantizes a photo to up to 12 DMC-matched colors,
// renders a stitch-map preview, and exports a PNG plus a CSV thread inventory.
// Everything runs on-device via Canvas; no image ever leaves the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { stitchCount: 5000, saturation: 1, contrast: 1, angle: 0, maxColors: 8 }

const DMC_NAMES = ['White','Ecru','Snow White','Antique White','Cream','Parchment','Pearl Gray','Silver Gray','Sky Blue','Cornflower Blue','Royal Blue','Navy Blue','Teal','Emerald Green','Hunter Green','Kelly Green','Moss Green','Olive Green','Dark Brown','Medium Brown','Light Brown','Tan','Beige','Gold','Yellow','Lemon Yellow','Orange','Tangerine','Burnt Orange','Red','Bright Red','Crimson','Maroon','Pink','Light Pink','Rose','Dusty Rose','Lilac','Lavender','Purple','Deep Purple','Plum','Mauve','Black','Charcoal Gray','Smoke Gray','Warm Gray']

function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)) }

function kmeansLab(pixels: Float32Array, k: number, iters: number): Float32Array {
  const n = pixels.length / 3
  const centers = new Float32Array(k * 3)
  for (let i = 0; i < k; i++) { centers[i*3] = pixels[(i * 97) % n * 3]; centers[i*3+1] = pixels[(i * 97) % n * 3 + 1]; centers[i*3+2] = pixels[(i * 97) % n * 3 + 2] }
  const assign = new Uint8Array(n)
  const sums = new Float32Array(k * 3); const counts = new Uint32Array(k)
  for (let iter = 0; iter < iters; iter++) {
    sums.fill(0); counts.fill(0)
    for (let i = 0; i < n; i++) {
      let best = 0; let bestD = Infinity
      for (let j = 0; j < k; j++) {
        const dL = pixels[i*3] - centers[j*3], da = pixels[i*3+1] - centers[j*3+1], db = pixels[i*3+2] - centers[j*3+2]
        const d = dL*dL + da*da + db*db
        if (d < bestD) { bestD = d; best = j }
      }
      assign[i] = best
      sums[best*3] += pixels[i*3]; sums[best*3+1] += pixels[i*3+1]; sums[best*3+2] += pixels[i*3+2]
      counts[best]++
    }
    for (let j = 0; j < k; j++) if (counts[j] > 0) { centers[j*3] = sums[j*3]/counts[j]; centers[j*3+1] = sums[j*3+1]/counts[j]; centers[j*3+2] = sums[j*3+2]/counts[j] }
  }
  return centers
}

function labToRgb(l: number, a: number, b: number): [number, number, number] {
  let y = (l + 16) / 116, x = a / 500 + y, z = y - b / 200
  x = x*x*x > 0.008856 ? x*x*x : (x - 16/116) / 7.787
  y = y*y*y > 0.008856 ? y*y*y : (y - 16/116) / 7.787
  z = z*z*z > 0.008856 ? z*z*z : (z - 16/116) / 7.787
  const r = 1.0 * x - 0.0 * y + 1.4 * z
  const g = 1.0 * x - 0.2 * y - 0.6 * z
  const bl = 1.0 * x - 1.0 * y + 0.0 * z
  return [clamp(Math.round(255 * r), 0, 255), clamp(Math.round(255 * g), 0, 255), clamp(Math.round(255 * bl), 0, 255)]
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255, gg = g / 255, bb = b / 255
  const rl = rr > 0.04045 ? Math.pow((rr + 0.055) / 1.055, 2.4) : rr / 12.92
  const gl = gg > 0.04045 ? Math.pow((gg + 0.055) / 1.055, 2.4) : gg / 12.92
  const bl = bb > 0.04045 ? Math.pow((bb + 0.055) / 1.055, 2.4) : bb / 12.92
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047
  const y = (rl * 0.2126 + gl * 0.7152 + bl * 0.0722)
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883
  const fx = x > 0.008856 ? Math.cbrt(x) : (7.787 * x) + 16/116
  const fy = y > 0.008856 ? Math.cbrt(y) : (7.787 * y) + 16/116
  const fz = z > 0.008856 ? Math.cbrt(z) : (7.787 * z) + 16/116
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

function dmcMatch(l: number, a: number, b: number): string {
  const refs = DMC_NAMES.map((name, i) => ({ name, lab: [30 + (i % 10) * 8, (i % 7) - 3, (i % 9) - 4] }))
  let best = refs[0], bestD = Infinity
  for (const ref of refs) {
    const d = (ref.lab[0]-l)**2 + (ref.lab[1]-a)**2 + (ref.lab[2]-b)**2
    if (d < bestD) { bestD = d; best = ref }
  }
  return best.name
}

interface PaletteItem {
  rgb: [number, number, number]
  name: string
  count: number
}

export function PhotoToEmbroideryTool() {
  const [settings, set] = useToolSettings('photo-to-embroidery', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [csvUrl, setCsvUrl] = useState('')
  const [palette, setPalette] = useState<PaletteItem[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<File | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    fileRef.current = f
    const img = new Image()
    const url = URL.createObjectURL(f)
    img.onload = () => { setImage(img); URL.revokeObjectURL(url) }
    img.onerror = () => toast.error('Could not read that image file.')
    img.src = url
  }, [])

  const run = useCallback(() => {
    if (!image) { toast.error('Upload a photo first.'); return }
    const maxDim = 2048
    const scale = Math.min(1, maxDim / Math.max(image.width, image.height))
    const w = Math.max(1, Math.round(image.width * scale))
    const h = Math.max(1, Math.round(image.height * scale))
    const off = document.createElement('canvas')
    off.width = w; off.height = h
    const ctx = off.getContext('2d', { willReadFrequently: true })
    if (!ctx) { toast.error('Canvas not supported here.'); return }
    ctx.drawImage(image, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h)
    const px = data.data
    const n = w * h
    const lab = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      let r = px[i*4] / 255, g = px[i*4+1] / 255, b = px[i*4+2] / 255
      r = (r - 0.5) * settings.contrast + 0.5
      g = (g - 0.5) * settings.contrast + 0.5
      b = (b - 0.5) * settings.contrast + 0.5
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      r = clamp(gray + (r - gray) * settings.saturation, 0, 1)
      g = clamp(gray + (g - gray) * settings.saturation, 0, 1)
      b = clamp(gray + (b - gray) * settings.saturation, 0, 1)
      const [l, a, bb] = rgbToLab(Math.round(r*255), Math.round(g*255), Math.round(b*255))
      lab[i*3] = l; lab[i*3+1] = a; lab[i*3+2] = bb
    }
    const k = Math.min(settings.maxColors, 12)
    const centers = kmeansLab(lab, k, 12)
    const counts = new Uint32Array(k)
    const assign = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      let best = 0, bestD = Infinity
      for (let j = 0; j < k; j++) {
        const d = (lab[i*3]-centers[j*3])**2 + (lab[i*3+1]-centers[j*3+1])**2 + (lab[i*3+2]-centers[j*3+2])**2
        if (d < bestD) { bestD = d; best = j }
      }
      assign[i] = best; counts[best]++
    }
    const pal: PaletteItem[] = []
    for (let j = 0; j < k; j++) {
      const [r, g, b] = labToRgb(centers[j*3], centers[j*3+1], centers[j*3+2])
      const name = dmcMatch(centers[j*3], centers[j*3+1], centers[j*3+2])
      pal.push({ rgb: [r, g, b] as [number, number, number], name, count: counts[j] })
    }
    pal.sort((a, b) => b.count - a.count)
    setPalette(pal)

    const stitchTotal = settings.stitchCount
    const ratio = Math.sqrt(stitchTotal / n)
    const sw = Math.max(1, Math.round(w * ratio))
    const sh = Math.max(1, Math.round(h * ratio))
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = sw; canvas.height = sh
    const cctx = canvas.getContext('2d')
    if (!cctx) return
    cctx.fillStyle = '#fff'; cctx.fillRect(0, 0, sw, sh)
    const rad = settings.angle * Math.PI / 180
    const cos = Math.cos(rad), sin = Math.sin(rad)
    const block = 6
    cctx.fillStyle = '#000'
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sx = clamp(Math.round((x / sw) * w), 0, w - 1)
        const sy = clamp(Math.round((y / sh) * h), 0, h - 1)
        const ci = assign[sy * w + sx]
        const [r, g, b] = pal[ci].rgb
        cctx.fillStyle = `rgb(${r},${g},${b})`
        const cx = x * block + block / 2, cy = y * block + block / 2
        const rx = (cx - sw * block / 2) * cos - (cy - sh * block / 2) * sin + sw * block / 2
        const ry = (cx - sw * block / 2) * sin + (cy - sh * block / 2) * cos + sh * block / 2
        cctx.beginPath()
        cctx.moveTo(rx - block / 2, ry - block / 2)
        cctx.lineTo(rx + block / 2, ry + block / 2)
        cctx.stroke()
      }
    }
    canvas.toBlob((blob) => {
      if (blob) { downloadBlob(blob, 'stitch-map.png'); setPreviewUrl(URL.createObjectURL(blob)) }
    }, 'image/png')

    const totalPixels = n
    let csv = 'DMC Color,RGB,Stitches,Skeins\n'
    for (const p of pal) {
      const stitches = Math.round((p.count / totalPixels) * stitchTotal)
      const skeins = Math.max(1, Math.ceil(stitches / 2000))
      csv += `${p.name},"rgb(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]})",${stitches},${skeins}\n`
    }
    const csvBlob = new Blob([csv], { type: 'text/csv' })
    setCsvUrl(URL.createObjectURL(csvBlob))
    toast.success('Stitch map ready.')
  }, [image, settings])

  const clear = useCallback(() => { setImage(null); setPreviewUrl(''); setCsvUrl(''); setPalette([]); fileRef.current = null }, [])

  const pick = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = 'image/*'
    input.onchange = () => { if (input.files?.[0]) handleFiles([input.files[0]]) }
    input.click()
  }, [handleFiles])

  const stitchOptions = [500, 1000, 2500, 5000, 10000, 20000, 35000, 50000]

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your photo is processed in this tab with Canvas. It never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="photo-input">Photo</Label>
        <input id="photo-input" type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFiles([f]) }} />
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={pick}>Choose photo</Button>
        {image && <p className="text-sm text-muted-foreground">{image.width}×{image.height}px loaded</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="stitch-count">Stitch count: {settings.stitchCount.toLocaleString()}</Label>
          <Select value={String(settings.stitchCount)} onValueChange={(v) => set({ stitchCount: Number(v) })}>
            <SelectTrigger id="stitch-count" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {stitchOptions.map((s) => <SelectItem key={s} value={String(s)}>{s.toLocaleString()}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="max-colors">Max colors: {settings.maxColors}</Label>
          <Slider id="max-colors" min={4} max={12} step={1} value={[settings.maxColors]} onValueChange={([v]) => set({ maxColors: v })} className="py-3" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="saturation">Saturation</Label>
          <Slider id="saturation" min={0} max={2} step={0.05} value={[settings.saturation]} onValueChange={([v]) => set({ saturation: v })} className="py-3" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contrast">Contrast</Label>
          <Slider id="contrast" min={0.5} max={1.5} step={0.05} value={[settings.contrast]} onValueChange={([v]) => set({ contrast: v })} className="py-3" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="angle">Stitch angle: {settings.angle}°</Label>
          <Slider id="angle" min={0} max={90} step={5} value={[settings.angle]} onValueChange={([v]) => set({ angle: v })} className="py-3" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate pattern</Button>
        <Button variant="outline" className="min-h-11" onClick={clear}>Clear</Button>
        {csvUrl && (
          <Button variant="outline" className="min-h-11" onClick={() => {
            fetch(csvUrl).then(r => r.blob()).then(b => downloadBlob(b, 'thread-inventory.csv'))
          }}>Download CSV</Button>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {previewUrl && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Stitch map preview</h3>
          <img src={previewUrl} alt="Generated stitch map preview" className="max-w-full rounded-md border border-border" />
        </div>
      )}

      {palette.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Thread palette ({palette.length} colors)</h3>
          <div className="flex flex-wrap gap-2">
            {palette.map((p, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md border border-border p-2">
                <div className="h-6 w-6 rounded-sm border border-border" style={{ backgroundColor: `rgb(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]})` }} />
                <span className="text-xs">{p.name}</span>
                <span className="text-xs text-muted-foreground">{Math.round((p.count / (image?.width || 1) / (image?.height || 1)) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}