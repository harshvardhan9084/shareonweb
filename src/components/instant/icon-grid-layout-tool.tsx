'use client'

// Icon Grid Layout — arrange up to 20 icons in a grid with margins, gutters,
// and optical alignment guides. Everything stays in this tab using only
// browser APIs; no files ever leave this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip, DropZone, PasteButton } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  margin: 24,
  gutter: 16,
  showGuides: true,
}

interface IconItem {
  id: number
  name: string
  svg?: string
  pngDataUrl?: string
  width: number
  height: number
}

const MAX_ICONS = 20

export function IconGridLayoutTool() {
  const [settings, set] = useToolSettings('icon-grid-layout', DEFAULTS)
  const [icons, setIcons] = useState<IconItem[]>([])
  const [pasteValue, setPasteValue] = useState('')
  const [activeIcon, setActiveIcon] = useState<number | null>(null)

  const addIcons = useCallback((files: File[]) => {
    const remaining = MAX_ICONS - icons.length
    if (remaining <= 0) {
      toast.error('You can add up to 20 icons.')
      return
    }
    const toAdd = files.slice(0, remaining)
    toAdd.forEach((file, idx) => {
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = reader.result as string
        const img = new Image()
        img.onload = () => {
          const item: IconItem = {
            id: Date.now() + idx,
            name: safeFilename(file.name, 'icon'),
            pngDataUrl: file.type.includes('png') ? dataUrl : undefined,
            svg: file.type.includes('svg') ? dataUrl : undefined,
            width: img.width,
            height: img.height,
          }
          setIcons((prev) => {
            if (prev.length >= MAX_ICONS) return prev
            return [...prev, item]
          })
        }
        img.src = dataUrl
      }
      reader.readAsDataURL(file)
    })
    if (files.length > remaining) {
      toast.info(`Only ${remaining} icon slot(s) left — added the first ${remaining}.`)
    }
  }, [icons.length])

  const handlePaste = useCallback((text: string) => {
    if (icons.length >= MAX_ICONS) {
      toast.error('You can add up to 20 icons.')
      return
    }
    const svgMatch = text.match(/<svg[\s\S]*?<\/svg>/i)
    if (!svgMatch) {
      toast.error('Paste valid SVG code (starts with <svg>).')
      return
    }
    const svg = svgMatch[0]
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const item: IconItem = {
        id: Date.now(),
        name: 'pasted-icon',
        svg,
        width: img.width,
        height: img.height,
      }
      setIcons((prev) => (prev.length >= MAX_ICONS ? prev : [...prev, item]))
      URL.revokeObjectURL(url)
      setPasteValue('')
      toast.success('Icon added to grid.')
    }
    img.src = url
  }, [icons.length])

  const removeIcon = useCallback((id: number) => {
    setIcons((prev) => prev.filter((i) => i.id !== id))
    if (activeIcon === id) setActiveIcon(null)
  }, [activeIcon])

  const gridCss = useMemo(() => {
    const cols = Math.ceil(Math.sqrt(icons.length)) || 1
    const rows = Math.ceil(icons.length / cols)
    return `display: grid;
grid-template-columns: repeat(${cols}, 1fr);
grid-template-rows: repeat(${rows}, 1fr);
gap: ${settings.gutter}px;
padding: ${settings.margin}px;
width: 100%;
height: 100%;
box-sizing: border-box;`
  }, [icons.length, settings.gutter, settings.margin])

  const svgTemplate = useMemo(() => {
    const cols = Math.ceil(Math.sqrt(icons.length)) || 1
    const rows = Math.ceil(icons.length / cols)
    const cellW = 100 / cols
    const cellH = 100 / rows
    const gutterPct = (settings.gutter / 800) * 100
    const marginPct = (settings.margin / 800) * 100
    const rects = icons.map((_, i) => {
      const r = Math.floor(i / cols)
      const c = i % cols
      const x = marginPct + c * (cellW + gutterPct)
      const y = marginPct + r * (cellH + gutterPct)
      return `<rect x="${x.toFixed(2)}%" y="${y.toFixed(2)}%" width="${cellW.toFixed(2)}%" height="${cellH.toFixed(2)}%" fill="none" stroke="#94a3b8" stroke-width="0.5" rx="4" />`
    }).join('\n  ')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <rect width="800" height="800" fill="#ffffff" />
  ${rects}
</svg>`
  }, [icons.length, settings.gutter, settings.margin])

  const downloadSvg = useCallback(() => {
    if (icons.length === 0) {
      toast.error('Add at least one icon first.')
      return
    }
    const blob = new Blob([svgTemplate], { type: 'image/svg+xml' })
    downloadBlob(blob, 'icon-grid-layout.svg')
  }, [icons.length, svgTemplate])

  const renderIconPreview = useCallback((icon: IconItem) => {
    if (icon.svg) {
      return <div dangerouslySetInnerHTML={{ __html: icon.svg }} className="h-full w-full" />
    }
    if (icon.pngDataUrl) {
      return <img src={icon.pngDataUrl} alt={icon.name} className="h-full w-full object-contain" />
    }
    return null
  }, [])

  const cols = Math.ceil(Math.sqrt(icons.length)) || 1

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All icons and grid data are processed on this device. Nothing is uploaded." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Add icons</Label>
            <DropZone
              onFiles={addIcons}
              title="Drop icon files here"
              hint="SVG or PNG, up to 20"
              accept=".svg,.png"
              multiple={true}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="paste-svg">Or paste SVG code</Label>
            <PasteButton target="SVG input" onPaste={handlePaste} />
            <Input
              id="paste-svg"
              placeholder="<svg>...</svg>"
              value={pasteValue}
              onChange={(e) => setPasteValue(e.target.value)}
              className="min-h-11 font-mono text-sm"
            />
            <Button
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => {
                if (!pasteValue.trim()) {
                  toast.error('Paste SVG code first.')
                  return
                }
                handlePaste(pasteValue)
              }}
            >
              Add pasted SVG
            </Button>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <div className="space-y-2">
              <Label htmlFor="margin-slider">Margin: {settings.margin}px</Label>
              <Slider
                id="margin-slider"
                min={0}
                max={120}
                step={4}
                value={[settings.margin]}
                onValueChange={(v) => set({ margin: v[0] })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gutter-slider">Gutter: {settings.gutter}px</Label>
              <Slider
                id="gutter-slider"
                min={0}
                max={80}
                step={4}
                value={[settings.gutter]}
                onValueChange={(v) => set({ gutter: v[0] })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="guides-switch">Show alignment guides</Label>
              <Switch
                id="guides-switch"
                checked={settings.showGuides}
                onCheckedChange={(v) => set({ showGuides: v })}
              />
            </div>
          </div>

          {icons.length > 0 && (
            <div className="space-y-2">
              <Label>Icons ({icons.length}/{MAX_ICONS})</Label>
              <div className="flex flex-wrap gap-2">
                {icons.map((icon) => (
                  <div key={icon.id} className="relative">
                    <button
                      type="button"
                      className="flex h-14 w-14 items-center justify-center rounded-md border bg-background p-2 hover:bg-accent"
                      onClick={() => setActiveIcon(icon.id)}
                      aria-label={`Select ${icon.name}`}
                    >
                      {renderIconPreview(icon)}
                    </button>
                    <button
                      type="button"
                      className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
                      onClick={() => removeIcon(icon.id)}
                      aria-label={`Remove ${icon.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Label>Preview</Label>
          {icons.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed">
              <p className="text-sm text-muted-foreground">Add icons to see your grid preview.</p>
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-lg border"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, 1fr)`,
                gap: `${settings.gutter}px`,
                padding: `${settings.margin}px`,
                backgroundImage: 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              {icons.map((icon) => (
                <div
                  key={icon.id}
                  className="flex aspect-square items-center justify-center rounded-sm bg-white p-2 shadow-sm"
                >
                  {renderIconPreview(icon)}
                </div>
              ))}
            </div>
          )}
          {settings.showGuides && icons.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-0.5 w-6 bg-red-400" />
              Optical alignment guides on
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <Label>Grid template</Label>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label>CSS</Label>
            <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 text-xs">
              <code>{gridCss}</code>
            </pre>
            <Button
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => copyWithFeedback(gridCss)}
            >
              Copy CSS
            </Button>
          </div>
          <div className="space-y-2">
            <Label>SVG template</Label>
            <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 text-xs">
              <code>{svgTemplate.slice(0, 400)}...</code>
            </pre>
            <Button
              variant="outline"
              className="min-h-11 w-full"
              onClick={downloadSvg}
            >
              Download SVG
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
