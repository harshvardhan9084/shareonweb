'use client'

// Storefront Sign Planner — plan a storefront sign layout with a proportional
// preview, a text-height recommendation using the 1-inch-per-10-feet rule,
// and a contrast check. Everything is computed locally on this device.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  signWidth: 120,
  signHeight: 36,
  wallHeight: 144,
  viewDistance: 100,
  textLines: 'Welcome',
  textColor: '#ffffff',
  bgColor: '#0f172a',
  showGrid: true,
}

function contrastRatio(a: string, b: string): number {
  const parse = (hex: string) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
    const r = parseInt(full.slice(0, 2), 16) / 255
    const g = parseInt(full.slice(2, 4), 16) / 255
    const bl = parseInt(full.slice(4, 6), 16) / 255
    const lin = (v: number) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    return { r: lin(r), g: lin(g), b: lin(bl) }
  }
  const c1 = parse(a)
  const c2 = parse(b)
  const lum = (c: { r: number; g: number; b: number }) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  const l1 = lum(c1)
  const l2 = lum(c2)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function recommendedHeight(distanceFeet: number): number {
  return Math.max(1, Math.round(distanceFeet / 10))
}

export function StorefrontSignPlantTool() {
  const [settings, set] = useToolSettings('storefront-sign-plant', DEFAULTS)

  const run = useCallback(() => {
    if (!settings.signWidth || !settings.signHeight || !settings.wallHeight || !settings.viewDistance) {
      toast.error('Fill in all dimensions first.')
      return
    }
    if (settings.signWidth <= 0 || settings.signHeight <= 0 || settings.wallHeight <= 0 || settings.viewDistance <= 0) {
      toast.error('Dimensions must be positive numbers.')
      return
    }
    if (settings.signHeight > settings.wallHeight) {
      toast.error('Sign height cannot exceed wall height.')
      return
    }
    if (!settings.textLines.trim()) {
      toast.error('Add at least one line of text.')
      return
    }
    toast.success('Preview updated.')
  }, [settings])

  const cssBlock = useCallback(() => {
    const ratio = contrastRatio(settings.textColor, settings.bgColor)
    const h = recommendedHeight(settings.viewDistance)
    return `/* Storefront Sign CSS */\n.storefront-sign {\n  width: ${settings.signWidth}in;\n  height: ${settings.signHeight}in;\n  background: ${settings.bgColor};\n  color: ${settings.textColor};\n  font-size: ${h}in;\n  line-height: 1.2;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  text-align: center;\n  font-weight: 700;\n  letter-spacing: 0.05em;\n  text-transform: uppercase;\n  border-radius: 4px;\n  box-shadow: 0 4px 12px rgba(0,0,0,0.15);\n}\n/* Contrast ratio: ${ratio.toFixed(2)}:1 */`
  }, [settings])

  const handleDownload = useCallback(() => {
    const blob = new Blob([cssBlock()], { type: 'text/css' })
    downloadBlob(blob, 'storefront-sign.css')
  }, [cssBlock])

  const wallRatio = settings.wallHeight > 0 ? settings.signWidth / settings.wallHeight : 0
  const previewHeight = 200
  const previewWidth = previewHeight * wallRatio
  const signScale = previewWidth > 0 && settings.signWidth > 0 ? previewWidth / settings.signWidth : 0
  const textSize = recommendedHeight(settings.viewDistance) * signScale
  const ratio = contrastRatio(settings.textColor, settings.bgColor)
  const passes = ratio >= 4.5

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No design data is sent anywhere." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sign-width">Sign width (in)</Label>
              <Input
                id="sign-width"
                type="number"
                value={settings.signWidth}
                onChange={(e) => set({ signWidth: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sign-height">Sign height (in)</Label>
              <Input
                id="sign-height"
                type="number"
                value={settings.signHeight}
                onChange={(e) => set({ signHeight: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wall-height">Wall height (in)</Label>
              <Input
                id="wall-height"
                type="number"
                value={settings.wallHeight}
                onChange={(e) => set({ wallHeight: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="view-distance">View distance (ft)</Label>
              <Input
                id="view-distance"
                type="number"
                value={settings.viewDistance}
                onChange={(e) => set({ viewDistance: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="text-lines">Text lines</Label>
            <Input
              id="text-lines"
              value={settings.textLines}
              onChange={(e) => set({ textLines: e.target.value })}
              className="min-h-11"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="text-color">Text color</Label>
              <Input
                id="text-color"
                type="color"
                value={settings.textColor}
                onChange={(e) => set({ textColor: e.target.value })}
                className="h-11 w-full cursor-pointer"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bg-color">Background color</Label>
              <Input
                id="bg-color"
                type="color"
                value={settings.bgColor}
                onChange={(e) => set({ bgColor: e.target.value })}
                className="h-11 w-full cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Grid overlay</Label>
            <Switch
              checked={settings.showGrid}
              onCheckedChange={(v) => set({ showGrid: v })}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={run} className="min-h-11">Update preview</Button>
            <TwoStepClear
              question="Clear all inputs?"
              onErase={() => set({ ...DEFAULTS })}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Preview</span>
              <span className="text-xs text-muted-foreground">
                {settings.signWidth}×{settings.signHeight} in on {settings.wallHeight} in wall
              </span>
            </div>
            <div
              className="relative mx-auto overflow-hidden rounded-md bg-muted"
              style={{ width: previewWidth, height: previewHeight }}
            >
              {settings.showGrid && (
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: 'linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                />
              )}
              <div
                className="absolute flex items-center justify-center px-2 text-center font-bold uppercase"
                style={{
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: previewWidth,
                  height: previewHeight,
                  backgroundColor: settings.bgColor,
                  color: settings.textColor,
                  fontSize: Math.max(8, textSize),
                  lineHeight: 1.2,
                  letterSpacing: '0.05em',
                  borderRadius: '4px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
              >
                {settings.textLines}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="text-sm font-medium text-muted-foreground">Recommended text height</div>
              <div className="mt-1 text-2xl font-bold">
                {recommendedHeight(settings.viewDistance)} in
              </div>
              <div className="text-xs text-muted-foreground">
                1 inch per 10 ft at {settings.viewDistance} ft
              </div>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="text-sm font-medium text-muted-foreground">Contrast ratio</div>
              <div className={`mt-1 text-2xl font-bold ${passes ? 'text-green-600' : 'text-red-600'}`}>
                {ratio.toFixed(2)}:1
              </div>
              <div className="text-xs text-muted-foreground">
                {passes ? 'Passes WCAG AA (4.5:1)' : 'Below WCAG AA (4.5:1)'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(cssBlock())}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy CSS
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" /> Download CSS
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
