'use client'

// Divider Style Generator — creates section divider shapes with SVG and CSS output.
// Runs entirely on-device in this tab; no uploads, no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, FlipHorizontal2, FlipVertical2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DividerStyleGenTool() {
  const [settings, setSettings] = useToolSettings('divider-style-gen', {
    style: 'wave',
    color: '#6366f1',
    width: 800,
    height: 120,
    flipX: false,
    flipY: false,
  })

  const [style, setStyle] = useState<string>(settings.style)
  const [color, setColor] = useState<string>(settings.color)
  const [width, setWidth] = useState<number>(settings.width)
  const [height, setHeight] = useState<number>(settings.height)
  const [flipX, setFlipX] = useState<boolean>(settings.flipX)
  const [flipY, setFlipY] = useState<boolean>(settings.flipY)

  const persist = useCallback(() => {
    settings.save({ style, color, width, height, flipX, flipY })
  }, [settings, style, color, width, height, flipX, flipY])

  const handleStyle = (v: string) => { setStyle(v); persist() }
  const handleColor = (v: string) => { setColor(v); persist() }
  const handleWidth = (v: string) => {
    const parsed = Number(v)
    if (!v || Number.isNaN(parsed)) {
      toast.error('Enter a valid width between 200 and 2000.')
      return
    }
    const clamped = Math.max(200, Math.min(2000, parsed))
    setWidth(clamped); persist()
  }
  const handleHeight = (v: string) => {
    const parsed = Number(v)
    if (!v || Number.isNaN(parsed)) {
      toast.error('Enter a valid height between 40 and 400.')
      return
    }
    const clamped = Math.max(40, Math.min(400, parsed))
    setHeight(clamped); persist()
  }
  const toggleFlipX = () => { setFlipX(!flipX); persist() }
  const toggleFlipY = () => { setFlipY(!flipY); persist() }

  const svg = useMemo(() => {
    const w = width
    const h = height
    let d = ''
    if (style === 'wave') {
      d = `M0 ${h} L0 ${h * 0.5} Q${w * 0.25} ${h * 1.2}, ${w * 0.5} ${h * 0.5} T${w} ${h * 0.5} L${w} ${h} Z`
    } else if (style === 'curve') {
      d = `M0 ${h} L0 ${h} Q${w * 0.5} ${h * 1.4}, ${w} ${h} L${w} ${h} Z`
    } else if (style === 'zigzag') {
      const step = w / 8
      let path = `M0 ${h} L0 ${h * 0.5}`
      for (let i = 1; i <= 8; i++) {
        path += ` L${step * i} ${i % 2 === 1 ? h : h * 0.5}`
      }
      d = `${path} L${w} ${h} Z`
    } else {
      const step = w / 6
      let path = `M0 ${h} L0 ${h}`
      for (let i = 1; i <= 6; i++) {
        path += ` L${step * i - step / 2} ${h * 0.2} L${step * i} ${h}`
      }
      d = `${path} Z`
    }
    let transform = ''
    if (flipX) transform += ' scale(-1,1)'
    if (flipY) transform += ' scale(1,-1)'
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="${h}px"><path d="${d}" fill="${color}"${transform ? ` transform="${transform.trim()}"` : ''} /></svg>`
  }, [style, color, width, height, flipX, flipY])

  const css = useMemo(() => {
    const w = width
    const h = height
    let d = ''
    if (style === 'wave') {
      d = `M0 ${h} L0 ${h * 0.5} Q${w * 0.25} ${h * 1.2}, ${w * 0.5} ${h * 0.5} T${w} ${h * 0.5} L${w} ${h} Z`
    } else if (style === 'curve') {
      d = `M0 ${h} L0 ${h} Q${w * 0.5} ${h * 1.4}, ${w} ${h} L${w} ${h} Z`
    } else if (style === 'zigzag') {
      const step = w / 8
      let path = `M0 ${h} L0 ${h * 0.5}`
      for (let i = 1; i <= 8; i++) {
        path += ` L${step * i} ${i % 2 === 1 ? h : h * 0.5}`
      }
      d = `${path} L${w} ${h} Z`
    } else {
      const step = w / 6
      let path = `M0 ${h} L0 ${h}`
      for (let i = 1; i <= 6; i++) {
        path += ` L${step * i - step / 2} ${h * 0.2} L${step * i} ${h}`
      }
      d = `${path} Z`
    }
    let transform = ''
    if (flipX) transform += ' scale(-1,1)'
    if (flipY) transform += ' scale(1,-1)'
    return `.divider {
  width: 100%;
  height: ${h}px;
  background: url('data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d}" fill="${color}"${transform ? ` transform="${transform.trim()}"` : ''} /></svg>`)}');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}`
  }, [style, color, width, height, flipX, flipY])

  const downloadSvg = useCallback(() => {
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename(`divider-${style}.svg`))
  }, [svg, style])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="style">Style</Label>
          <Select id="style" value={style} onValueChange={handleStyle} className="min-h-11">
            <option value="wave">Wave</option>
            <option value="curve">Curve</option>
            <option value="zigzag">Zigzag</option>
            <option value="spike">Spike</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="color">Color</Label>
          <Input id="color" type="color" value={color} onChange={(e) => handleColor(e.target.value)} className="min-h-11 h-11 p-1" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="width">Width (px)</Label>
          <Input id="width" type="number" min={200} max={2000} value={width} onChange={(e) => handleWidth(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height">Height (px)</Label>
          <Input id="height" type="number" min={40} max={400} value={height} onChange={(e) => handleHeight(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={toggleFlipX} className="min-h-11">
          <FlipHorizontal2 className="mr-2 h-4 w-4" /> Flip X
        </Button>
        <Button variant="outline" onClick={toggleFlipY} className="min-h-11">
          <FlipVertical2 className="mr-2 h-4 w-4" /> Flip Y
        </Button>
      </div>
      <div className="rounded-md border bg-background p-4">
        <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full" />
      </div>
      <Tabs defaultValue="svg" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="svg" className="min-h-11">SVG</TabsTrigger>
          <TabsTrigger value="css" className="min-h-11">CSS</TabsTrigger>
        </TabsList>
        <TabsContent value="svg" className="mt-2">
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-muted p-3 text-xs leading-relaxed">{svg}</code>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(svg)}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
          </div>
        </TabsContent>
        <TabsContent value="css" className="mt-2">
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-muted p-3 text-xs leading-relaxed">{css}</code>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(css)}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
          </div>
        </TabsContent>
      </Tabs>
      <Button onClick={downloadSvg} className="min-h-11 w-full sm:w-auto">
        <Download className="mr-2 h-4 w-4" /> Download SVG
      </Button>
    </div>
  )
}
