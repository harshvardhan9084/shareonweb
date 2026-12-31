'use client'

// Glassmorphism Generator — tune blur, transparency, and border settings to
// generate CSS for a glass card. Everything runs in this tab with plain
// browser APIs; no server involvement.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  blur: 16,
  transparency: 60,
  borderOpacity: 30,
  radius: 20,
  highlight: 40,
}

export function GlassmorphismGenTool() {
  const [settings, set] = useToolSettings('glassmorphism-gen', DEFAULTS)

  const css = `/* Glassmorphism card */
.glass-card {
  background: rgba(255, 255, 255, ${settings.transparency / 100});
  backdrop-filter: blur(${settings.blur}px);
  -webkit-backdrop-filter: blur(${settings.blur}px);
  border: 1px solid rgba(255, 255, 255, ${settings.borderOpacity / 100});
  border-radius: ${settings.radius}px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, ${settings.highlight / 100});
}`

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(css)
    if (!ok) toast.error('Could not copy CSS.')
  }, [css])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — your settings never leave this device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="blur-slider">Backdrop blur: {settings.blur}px</Label>
            <Slider
              id="blur-slider"
              min={0}
              max={40}
              step={1}
              value={[settings.blur]}
              onValueChange={(v) => set({ blur: v[0] })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="transparency-slider">Transparency: {settings.transparency}%</Label>
            <Slider
              id="transparency-slider"
              min={0}
              max={100}
              step={1}
              value={[settings.transparency]}
              onValueChange={(v) => set({ transparency: v[0] })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="border-slider">Border opacity: {settings.borderOpacity}%</Label>
            <Slider
              id="border-slider"
              min={0}
              max={100}
              step={1}
              value={[settings.borderOpacity]}
              onValueChange={(v) => set({ borderOpacity: v[0] })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="radius-slider">Corner radius: {settings.radius}px</Label>
            <Slider
              id="radius-slider"
              min={0}
              max={50}
              step={1}
              value={[settings.radius]}
              onValueChange={(v) => set({ radius: v[0] })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="highlight-slider">Highlight: {settings.highlight}%</Label>
            <Slider
              id="highlight-slider"
              min={0}
              max={100}
              step={1}
              value={[settings.highlight]}
              onValueChange={(v) => set({ highlight: v[0] })}
            />
          </div>
        </div>

        <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-border bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400">
          <div
            className="w-48 h-32 p-4"
            style={{
              background: `rgba(255, 255, 255, ${settings.transparency / 100})`,
              backdropFilter: `blur(${settings.blur}px)`,
              WebkitBackdropFilter: `blur(${settings.blur}px)`,
              border: `1px solid rgba(255, 255, 255, ${settings.borderOpacity / 100})`,
              borderRadius: `${settings.radius}px`,
              boxShadow: `0 8px 32px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, ${settings.highlight / 100})`,
            }}
            aria-label="Glass card preview"
            role="img"
          >
            <p className="text-sm font-medium text-slate-800">Glass card</p>
            <p className="text-xs text-slate-700">Live preview</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS output</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <pre
            id="css-output"
            className="flex-1 overflow-x-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap"
          >
            {css}
          </pre>
          <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">
            Copy CSS
          </Button>
        </div>
      </div>
    </div>
  )
}
