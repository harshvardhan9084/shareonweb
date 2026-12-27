'use client'

// Brand Asset Lockup — create a clean logo + tagline combination, live preview,
// and export as a high-resolution 2x PNG. All rendering happens in the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  layout: 'horizontal' as 'stacked' | 'horizontal',
  fontPair: 'modern' as 'modern' | 'classic' | 'friendly',
  spacing: 24,
  align: 'center' as 'left' | 'center' | 'right',
}

const FONT_PAIRS: Record<string, { tagline: string; label: string }> = {
  modern: { tagline: 'font-sans', label: 'Modern' },
  classic: { tagline: 'font-serif', label: 'Classic' },
  friendly: { tagline: 'font-mono', label: 'Friendly' },
}

export function BrandAssetLockupTool() {
  const [settings, set] = useToolSettings('brand-asset-lockup', DEFAULTS)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoName, setLogoName] = useState('')
  const [tagline, setTagline] = useState('')
  const [logoWidth, setLogoWidth] = useState(160)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setLogoUrl(String(reader.result))
      setLogoName(file.name)
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  const renderLockup = useCallback((target: HTMLCanvasElement, scale = 1) => {
    const ctx = target.getContext('2d')
    if (!ctx) return
    const pad = 40 * scale
    const gap = settings.spacing * scale
    const maxWidth = 800 * scale
    const img = new Image()
    img.onload = () => {
      const logoW = Math.min(logoWidth * scale, maxWidth - pad * 2)
      const logoH = (img.height / img.width) * logoW
      const tagFontSize = 28 * scale
      ctx.font = `${tagFontSize}px ${FONT_PAIRS[settings.fontPair].tagline.replace('font-', '')}`
      const tagWidth = ctx.measureText(tagline).width
      const isStacked = settings.layout === 'stacked'
      const contentW = Math.max(logoW, tagWidth)
      const contentH = isStacked ? logoH + gap + tagFontSize * 1.4 : Math.max(logoH, tagFontSize * 1.4)
      const canvasW = Math.ceil(contentW + pad * 2)
      const canvasH = Math.ceil(contentH + pad * 2)
      target.width = canvasW
      target.height = canvasH
      const left = settings.align === 'left' ? pad : settings.align === 'right' ? canvasW - pad - contentW : (canvasW - contentW) / 2
      const top = pad
      const logoX = settings.align === 'left' ? left : left + (contentW - logoW) / 2
      const logoY = top
      if (isStacked) {
        ctx.drawImage(img, logoX, logoY, logoW, logoH)
        const textY = top + logoH + gap + tagFontSize
        ctx.textAlign = settings.align
        ctx.fillStyle = '#111827'
        ctx.fillText(tagline, settings.align === 'left' ? left : settings.align === 'right' ? canvasW - pad : canvasW / 2, textY)
      } else {
        const textX = settings.align === 'left' ? left + logoW + gap : settings.align === 'right' ? canvasW - pad - tagWidth : left + (contentW - logoW - gap - tagWidth) / 2 + logoW + gap
        const textY = top + (Math.max(logoH, tagFontSize * 1.4) + tagFontSize) / 2
        ctx.drawImage(img, left, top, logoW, logoH)
        ctx.textAlign = 'left'
        ctx.fillStyle = '#111827'
        ctx.fillText(tagline, textX, textY)
      }
    }
    if (logoUrl) {
      img.src = logoUrl
    } else {
      ctx.fillStyle = '#f3f4f6'
      ctx.fillRect(0, 0, target.width, target.height)
      ctx.fillStyle = '#6b7280'
      ctx.font = '20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Logo will appear here', target.width / 2, target.height / 2)
    }
  }, [logoUrl, tagline, settings, logoWidth])

  const previewRef = useCallback((node: HTMLCanvasElement | null) => {
    if (node) renderLockup(node, 1)
  }, [renderLockup])

  const handleExport = useCallback(() => {
    if (!logoUrl) {
      toast.error('Upload a logo first.')
      return
    }
    if (!tagline.trim()) {
      toast.error('Enter a tagline.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    renderLockup(canvas, 2)
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'brand-lockup.png')
      }
    }, 'image/png')
  }, [logoUrl, tagline, renderLockup])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your logo and tagline never leave your device." />
      {input}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Logo</Label>
            <Button variant="outline" className="w-full min-h-11" onClick={pick}>
              {logoName ? `Change: ${logoName}` : 'Upload logo'}
            </Button>
            {!logoUrl && <p className="text-sm text-muted-foreground">PNG, JPG, or SVG — up to 2MB.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Your tagline here"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label>Layout</Label>
            <RadioGroup value={settings.layout} onValueChange={(v) => set({ layout: v as 'stacked' | 'horizontal' })} className="flex gap-4">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="horizontal" id="layout-horizontal" />
                <Label htmlFor="layout-horizontal">Horizontal</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="stacked" id="layout-stacked" />
                <Label htmlFor="layout-stacked">Stacked</Label>
              </div>
            </RadioGroup>
          </div>
          <div className="space-y-2">
            <Label htmlFor="font-pair">Font pairing</Label>
            <Select value={settings.fontPair} onValueChange={(v) => set({ fontPair: v as 'modern' | 'classic' | 'friendly' })}>
              <SelectTrigger id="font-pair" className="w-full min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FONT_PAIRS).map(([key, pair]) => (
                  <SelectItem key={key} value={key}>{pair.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Spacing</Label>
            <Slider
              value={[settings.spacing]}
              min={8}
              max={64}
              step={4}
              onValueChange={(v) => set({ spacing: v[0] })}
              className="py-2"
            />
            <p className="text-sm text-muted-foreground">{settings.spacing}px gap</p>
          </div>
          <div className="space-y-2">
            <Label>Alignment</Label>
            <RadioGroup value={settings.align} onValueChange={(v) => set({ align: v as 'left' | 'center' | 'right' })} className="flex gap-4">
              {(['left', 'center', 'right'] as const).map((align) => (
                <div key={align} className="flex items-center gap-2">
                  <RadioGroupItem value={align} id={`align-${align}`} />
                  <Label htmlFor={`align-${align}`} className="capitalize">{align}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-background p-4 overflow-x-auto">
            <p className="text-sm text-muted-foreground mb-2">Preview</p>
            <canvas ref={previewRef} className="max-w-full h-auto mx-auto" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExport} className="min-h-11 flex-1">
              Export 2x PNG
            </Button>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}