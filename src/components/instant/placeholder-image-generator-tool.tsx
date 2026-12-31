'use client'

// Placeholder Image Generator — creates sized placeholder images with custom
// text for design mockups, entirely on-device using the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { width: 800, height: 600, bg: '#e2e8f0', fg: '#334155' }

export function PlaceholderImageGeneratorTool() {
  const [text, setText] = useState('800 × 600')
  const [preview, setPreview] = useState<string | null>(null)
  const [settings, set] = useToolSettings('placeholder-image-generator', DEFAULTS)

  const dataURLToBlob = (dataURL: string) => {
    const [meta, data] = dataURL.split(',')
    const mime = meta.match(/:(.*?);/)?.[1] || 'image/png'
    const binary = atob(data)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new Blob([bytes], { type: mime })
  }

  const generate = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some placeholder text first.')
      return
    }
    if (settings.width < 10 || settings.height < 10) {
      toast.error('Width and height must be at least 10px.')
      return
    }
    if (settings.width > 5000 || settings.height > 5000) {
      toast.error('Width and height must be 5000px or less.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = settings.width
    canvas.height = settings.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = settings.bg
    ctx.fillRect(0, 0, settings.width, settings.height)
    const fontSize = Math.max(12, Math.floor(Math.min(settings.width, settings.height) / 12))
    ctx.fillStyle = settings.fg
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, settings.width / 2, settings.height / 2)
    setPreview(canvas.toDataURL('image/png'))
  }, [text, settings])

  const download = useCallback(() => {
    if (!preview) return
    const blob = dataURLToBlob(preview)
    downloadBlob(blob, `placeholder-${settings.width}x${settings.height}.png`)
  }, [preview, settings])

  const copyImage = useCallback(async () => {
    if (!preview) return
    const blob = dataURLToBlob(preview)
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Image copied to clipboard.')
    } catch {
      toast.error('Could not copy image.')
    }
  }, [preview])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your mockup never leaves your device." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ph-width">Width (px)</Label>
          <Input
            id="ph-width"
            type="number"
            min={10}
            max={5000}
            value={settings.width}
            onChange={(e) => set({ width: Math.min(5000, Math.max(10, parseInt(e.target.value) || 10)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ph-height">Height (px)</Label>
          <Input
            id="ph-height"
            type="number"
            min={10}
            max={5000}
            value={settings.height}
            onChange={(e) => set({ height: Math.min(5000, Math.max(10, parseInt(e.target.value) || 10)) })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ph-text">Placeholder Text</Label>
        <Input
          id="ph-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 800 × 600"
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ph-bg">Background</Label>
          <Input
            id="ph-bg"
            type="color"
            value={settings.bg}
            onChange={(e) => set({ bg: e.target.value })}
            className="min-h-11 h-11 p-1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ph-fg">Text Color</Label>
          <Input
            id="ph-fg"
            type="color"
            value={settings.fg}
            onChange={(e) => set({ fg: e.target.value })}
            className="min-h-11 h-11 p-1"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={generate} className="min-h-11 flex-1">Generate</Button>
        {preview && (
          <>
            <Button variant="outline" onClick={download} className="min-h-11 flex-1">Download PNG</Button>
            <Button variant="outline" onClick={copyImage} className="min-h-11 flex-1">Copy Image</Button>
          </>
        )}
      </div>
      {preview && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="rounded-md border bg-background p-4">
            <img src={preview} alt="Generated placeholder" className="mx-auto max-w-full rounded" />
          </div>
        </div>
      )}
    </div>
  )
}
