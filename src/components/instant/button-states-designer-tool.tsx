'use client'

// Button States Designer — design a button and auto-generate hover, active,
// and disabled CSS states. Everything runs on-device in this tab.

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  text: 'Click me',
  paddingX: 24,
  paddingY: 12,
  radius: 8,
  fontSize: 16,
  font: 'system-ui',
  base: '#3b82f6',
  hoverOverride: '',
  activeOverride: '',
  disabledOverride: ''
}

function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '')
  const num = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  let r = (num >> 16) & 0xff
  let g = (num >> 8) & 0xff
  let b = num & 0xff
  if (amount >= 0) {
    r = Math.round(r + (255 - r) * amount)
    g = Math.round(g + (255 - g) * amount)
    b = Math.round(b + (255 - b) * amount)
  } else {
    const f = 1 + amount
    r = Math.round(r * f)
    g = Math.round(g * f)
    b = Math.round(b * f)
  }
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const num = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  const r = (num >> 16) & 0xff
  const g = (num >> 8) & 0xff
  const b = num & 0xff
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function isValidHex(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
}

export function ButtonStatesDesignerTool() {
  const [settings, set] = useToolSettings('button-states-designer', DEFAULTS)
  const [disabledPreview, setDisabledPreview] = useState(false)

  const hoverColor = settings.hoverOverride || shade(settings.base, -0.15)
  const activeColor = settings.activeOverride || shade(settings.base, -0.3)
  const disabledColor = settings.disabledOverride || shade(settings.base, 0.35)

  const previewStyle = {
    padding: `${settings.paddingY}px ${settings.paddingX}px`,
    borderRadius: `${settings.radius}px`,
    fontSize: `${settings.fontSize}px`,
    fontFamily: settings.font,
    backgroundColor: settings.base,
    color: '#ffffff',
    border: 'none',
    cursor: 'pointer'
  }

  const generateCss = () => {
    return `.btn {
  background-color: ${settings.base};
  color: #ffffff;
  padding: ${settings.paddingY}px ${settings.paddingX}px;
  border-radius: ${settings.radius}px;
  font-size: ${settings.fontSize}px;
  font-family: ${settings.font};
  border: none;
  cursor: pointer;
  transition: background-color 0.2s, box-shadow 0.2s;
}

.btn:hover {
  background-color: ${hoverColor};
  box-shadow: 0 4px 12px ${hexToRgba(settings.base, 0.3)};
}

.btn:active {
  background-color: ${activeColor};
  box-shadow: 0 2px 4px ${hexToRgba(settings.base, 0.4)};
  transform: translateY(1px);
}

.btn:disabled {
  background-color: ${disabledColor};
  cursor: not-allowed;
  opacity: 0.7;
}`
  }

  const copyCss = () => {
    copyWithFeedback(generateCss())
  }

  const setColor = (field: string, value: string) => {
    if (value && !isValidHex(value)) {
      toast.error('Enter a valid hex color like #3b82f6')
      return
    }
    set({ [field]: value } as Record<string, string>)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All button styling is generated in this tab. Nothing is sent anywhere." />

      <div className="space-y-4">
        <div>
          <Label htmlFor="btn-text">Button text</Label>
          <Input
            id="btn-text"
            value={settings.text}
            onChange={(e) => set({ text: e.target.value })}
            className="min-h-11 mt-1"
          />
        </div>

        <div className="space-y-2">
          <Label>Horizontal padding — {settings.paddingX}px</Label>
          <Slider
            value={[settings.paddingX]}
            min={8}
            max={48}
            step={2}
            onValueChange={(v) => set({ paddingX: v[0] })}
            className="py-2"
          />
          <Label>Vertical padding — {settings.paddingY}px</Label>
          <Slider
            value={[settings.paddingY]}
            min={4}
            max={32}
            step={2}
            onValueChange={(v) => set({ paddingY: v[0] })}
            className="py-2"
          />
          <Label>Corner radius — {settings.radius}px</Label>
          <Slider
            value={[settings.radius]}
            min={0}
            max={40}
            step={2}
            onValueChange={(v) => set({ radius: v[0] })}
            className="py-2"
          />
          <Label>Font size — {settings.fontSize}px</Label>
          <Slider
            value={[settings.fontSize]}
            min={12}
            max={32}
            step={1}
            onValueChange={(v) => set({ fontSize: v[0] })}
            className="py-2"
          />
        </div>

        <div>
          <Label htmlFor="btn-font">Font family</Label>
          <Select value={settings.font} onValueChange={(v) => set({ font: v })}>
            <SelectTrigger id="btn-font" className="min-h-11 mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="system-ui">System UI</SelectItem>
              <SelectItem value="Georgia, serif">Georgia</SelectItem>
              <SelectItem value="'Courier New', monospace">Courier New</SelectItem>
              <SelectItem value="'Trebuchet MS', sans-serif">Trebuchet MS</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="btn-base">Base color</Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                type="color"
                id="btn-base"
                value={settings.base}
                onChange={(e) => set({ base: e.target.value })}
                className="h-11 w-14 p-1"
              />
              <Input
                value={settings.base}
                onChange={(e) => setColor('base', e.target.value)}
                className="min-h-11 flex-1"
                placeholder="#3b82f6"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="btn-hover">Hover color (optional)</Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                type="color"
                id="btn-hover"
                value={hoverColor}
                onChange={(e) => set({ hoverOverride: e.target.value })}
                className="h-11 w-14 p-1"
              />
              <Input
                value={settings.hoverOverride}
                onChange={(e) => setColor('hoverOverride', e.target.value)}
                className="min-h-11 flex-1"
                placeholder="auto (darker)"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="btn-active">Active color (optional)</Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                type="color"
                id="btn-active"
                value={activeColor}
                onChange={(e) => set({ activeOverride: e.target.value })}
                className="h-11 w-14 p-1"
              />
              <Input
                value={settings.activeOverride}
                onChange={(e) => setColor('activeOverride', e.target.value)}
                className="min-h-11 flex-1"
                placeholder="auto (darkest)"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="btn-disabled">Disabled color (optional)</Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                type="color"
                id="btn-disabled"
                value={disabledColor}
                onChange={(e) => set({ disabledOverride: e.target.value })}
                className="h-11 w-14 p-1"
              />
              <Input
                value={settings.disabledOverride}
                onChange={(e) => setColor('disabledOverride', e.target.value)}
                className="min-h-11 flex-1"
                placeholder="auto (lighter)"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/40 p-6">
        <div className="mb-3 flex items-center justify-between">
          <Label>Live preview</Label>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => setDisabledPreview(!disabledPreview)}
          >
            {disabledPreview ? 'Show enabled' : 'Show disabled'}
          </Button>
        </div>
        <div className="flex min-h-24 items-center justify-center">
          {disabledPreview ? (
            <button style={previewStyle} disabled className="opacity-70">
              {settings.text}
            </button>
          ) : (
            <button style={previewStyle}>
              {settings.text}
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Hover and click the button above to see state changes.
        </p>
      </div>

      <Button onClick={copyCss} className="min-h-11 w-full sm:w-auto">
        Copy CSS
      </Button>
    </div>
  )
}
