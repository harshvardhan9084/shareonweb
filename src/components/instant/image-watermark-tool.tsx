'use client'

// Watermark Images — adds text or logo watermarks to images with live preview.
// All processing happens locally via Canvas API; no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Trash2, Type, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const POSITIONS = ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']

export function ImageWatermarkTool() {
  const [source, setSource] = useState<string | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [text, setText] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const srcImgRef = useRef<HTMLImageElement | null>(null)
  const logoImgRef = useRef<HTMLImageElement | null>(null)

  const settings = useToolSettings('image-watermark-settings-v1', {
    position: 'bottom-right',
    size: 24,
    opacity: 70,
    color: '#ffffff',
    logoWidth: 120,
    logoOpacity: 70,
    useText: true,
  })

  const loadSource = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        srcImgRef.current = img
        setSource(e.target?.result as string)
        setSourceName(file.name)
        toast.success('Image loaded')
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const loadLogo = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        logoImgRef.current = img
        setLogo(e.target?.result as string)
        toast.success('Logo loaded')
      }
      img.onerror = () => toast.error('Could not read that logo.')
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const srcImg = srcImgRef.current
    if (!canvas || !srcImg) return

    const maxW = 900
    const scale = Math.min(1, maxW / srcImg.width)
    canvas.width = Math.round(srcImg.width * scale)
    canvas.height = Math.round(srcImg.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(srcImg, 0, 0, canvas.width, canvas.height)

    const pad = 20
    const pos = settings.position
    const xMap: Record<string, number> = { left: pad, center: canvas.width / 2, right: canvas.width - pad }
    const yMap: Record<string, number> = { top: pad, middle: canvas.height / 2, bottom: canvas.height - pad }
    const [yKey, xKey] = pos.split('-')
    const x = xMap[xKey]
    const y = yMap[yKey]

    if (settings.useText) {
      if (!text.trim()) return
      ctx.font = `bold ${settings.size}px sans-serif`
      ctx.fillStyle = settings.color
      ctx.globalAlpha = settings.opacity / 100
      ctx.textAlign = xKey === 'center' ? 'center' : xKey === 'left' ? 'left' : 'right'
      ctx.textBaseline = yKey === 'middle' ? 'middle' : yKey === 'top' ? 'top' : 'bottom'
      ctx.fillText(text, x, y)
    } else {
      const logoImg = logoImgRef.current
      if (!logoImg) return
      const aspect = logoImg.width / logoImg.height
      const w = settings.logoWidth
      const h = w / aspect
      ctx.globalAlpha = settings.logoOpacity / 100
      const drawX = xKey === 'center' ? x - w / 2 : xKey === 'left' ? x : x - w
      const drawY = yKey === 'middle' ? y - h / 2 : yKey === 'top' ? y : y - h
      ctx.drawImage(logoImg, drawX, drawY, w, h)
    }
    ctx.globalAlpha = 1
  }, [settings, text, logo])

  useEffect(() => {
    draw()
  }, [draw, source, logo, text])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const base = sourceName.replace(/\.\w+$/, '') || 'image'
      downloadBlob(blob, safeFilename(`${base}-watermarked.png`))
    }, 'image/png')
  }, [source, sourceName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No images are uploaded." />
      {!source ? (
        <DropZone onDrop={loadSource} accept="image/*" label="Drop an image here" />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setSource(null); srcImgRef.current = null; setText('') }}>Change image</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}><Download className="mr-2 h-4 w-4" />Download PNG</Button>
          </div>
          <canvas ref={canvasRef} className="w-full rounded-md border border-border" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wm-type">Watermark type</Label>
              <Select value={settings.useText ? 'text' : 'logo'} onValueChange={(v) => settings.set({ useText: v === 'text' })}>
                <SelectTrigger id="wm-type" className="min-h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="text"><Type className="mr-2 h-4 w-4 inline" />Text</SelectItem>
                  <SelectItem value="logo"><Upload className="mr-2 h-4 w-4 inline" />Logo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wm-pos">Position</Label>
              <Select value={settings.position} onValueChange={(v) => settings.set({ position: v })}>
                <SelectTrigger id="wm-pos" className="min-h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((p) => (
                    <SelectItem key={p} value={p}>{p.replace('-', ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {settings.useText ? (
            <div className="space-y-2">
              <Label htmlFor="wm-text">Text</Label>
              <Input id="wm-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your watermark text" className="min-h-11" />
              {text.trim() && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="wm-size">Size: {settings.size}px</Label>
                    <Slider id="wm-size" min={10} max={80} step={1} value={[settings.size]} onValueChange={([v]) => settings.set({ size: v })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wm-opacity">Opacity: {settings.opacity}%</Label>
                    <Slider id="wm-opacity" min={1} max={100} step={1} value={[settings.opacity]} onValueChange={([v]) => settings.set({ opacity: v })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wm-color">Color</Label>
                    <Input id="wm-color" type="color" value={settings.color} onChange={(e) => settings.set({ color: e.target.value })} className="h-11 w-20" />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {!logo ? (
                <DropZone onDrop={loadLogo} accept="image/*" label="Drop a logo image" compact />
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <img src={logo} alt="Logo preview" className="h-12 w-auto rounded border" />
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setLogo(null); logoImgRef.current = null }}><Trash2 className="mr-2 h-4 w-4" />Remove logo</Button>
                </div>
              )}
              {logo && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="wm-logo-w">Width: {settings.logoWidth}px</Label>
                    <Slider id="wm-logo-w" min={30} max={400} step={5} value={[settings.logoWidth]} onValueChange={([v]) => settings.set({ logoWidth: v })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wm-logo-op">Opacity: {settings.logoOpacity}%</Label>
                    <Slider id="wm-logo-op" min={1} max={100} step={1} value={[settings.logoOpacity]} onValueChange={([v]) => settings.set({ logoOpacity: v })} />
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
