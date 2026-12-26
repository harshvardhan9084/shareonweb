'use client'

// Glassmorphism Generator — lets you tune blur, transparency, borders and
// radius for a glass card and get clean CSS output. All work happens here in
// this tab; no values are sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function GlassmorphismGenTool() {
  const settings = useToolSettings('glassmorphism-gen-settings-v1', {
    blur: 16,
    transparency: 30,
    borderOpacity: 20,
    radius: 16,
  })

  const [blur, setBlur] = useState(settings.blur)
  const [transparency, setTransparency] = useState(settings.transparency)
  const [borderOpacity, setBorderOpacity] = useState(settings.borderOpacity)
  const [radius, setRadius] = useState(settings.radius)

  const css = `/* Glassmorphism card */\n.glass-card {\n  background: rgba(255, 255, 255, ${(transparency / 100).toFixed(2)});\n  backdrop-filter: blur(${blur}px);\n  -webkit-backdrop-filter: blur(${blur}px);\n  border: 1px solid rgba(255, 255, 255, ${(borderOpacity / 100).toFixed(2)});\n  border-radius: ${radius}px;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);\n}`

  const saveSettings = useCallback(() => {
    settings.set({ blur, transparency, borderOpacity, radius })
  }, [settings, blur, transparency, borderOpacity, radius])

  const handleChange = useCallback((setter: (v: number) => void, value: number) => {
    setter(value)
    saveSettings()
  }, [saveSettings])

  const handleCopy = useCallback(() => {
    copyWithFeedback(css)
  }, [css])

  const handleDownload = useCallback(() => {
    const filename = safeFilename('glassmorphism.css')
    downloadBlob(new Blob([css], { type: 'text/css' }), filename)
    toast.success('CSS file downloaded.')
  }, [css])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      {/* Live preview */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8">
        <div
          className="mx-auto max-w-xs p-6 text-center text-white"
          style={{
            background: `rgba(255, 255, 255, ${transparency / 100})`,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            border: `1px solid rgba(255, 255, 255, ${borderOpacity / 100})`,
            borderRadius: `${radius}px`,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
          }}
        >
          <p className="text-lg font-semibold">Glass Card</p>
          <p className="mt-1 text-sm opacity-90">Live preview — adjust the sliders below.</p>
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="blur">Blur: {blur}px</Label>
          <Slider
            id="blur"
            min={0}
            max={40}
            step={1}
            value={[blur]}
            onValueChange={(v) => handleChange(setBlur, v[0])}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="transparency">Transparency: {transparency}%</Label>
          <Slider
            id="transparency"
            min={0}
            max={100}
            step={1}
            value={[transparency]}
            onValueChange={(v) => handleChange(setTransparency, v[0])}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="border-opacity">Border opacity: {borderOpacity}%</Label>
          <Slider
            id="border-opacity"
            min={0}
            max={100}
            step={1}
            value={[borderOpacity]}
            onValueChange={(v) => handleChange(setBorderOpacity, v[0])}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="radius">Corner radius: {radius}px</Label>
          <Slider
            id="radius"
            min={0}
            max={40}
            step={1}
            value={[radius]}
            onValueChange={(v) => handleChange(setRadius, v[0])}
            className="min-h-11"
          />
        </div>
      </div>

      {/* CSS output */}
      <div className="space-y-2">
        <Label htmlFor="css-output">CSS output</Label>
        <pre
          id="css-output"
          className="max-h-64 overflow-auto rounded-md border bg-background p-4 text-sm"
        >
          {css}
        </pre>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={handleCopy} className="min-h-11 flex-1">
            <Copy className="mr-2 h-4 w-4" /> Copy CSS
          </Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
            <Download className="mr-2 h-4 w-4" /> Download .css
          </Button>
        </div>
      </div>
    </div>
  )
}
