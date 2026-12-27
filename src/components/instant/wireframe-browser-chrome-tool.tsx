'use client'

// Browser Chrome Frame — draws a browser window mockup with curved tabs, an
// address bar, and optional pasted screenshot content, then exports a PNG.
// Everything is rendered with the Canvas API in this tab; nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { url: 'https://example.com', style: 'chrome', tabs: 3 }

const STYLE_COLORS = {
  chrome: { bar: '#f1f3f4', active: '#ffffff', inactive: '#e8eaed', border: '#dadce0', accent: '#4285f4' },
  safari: { bar: '#e8e8ed', active: '#ffffff', inactive: '#d8d8de', border: '#c7c7cc', accent: '#007aff' },
  firefox: { bar: '#f2f2f2', active: '#ffffff', inactive: '#e0e0e0', border: '#d0d0d0', accent: '#ff9500' },
}

export function WireframeBrowserChromeTool() {
  const [settings, set] = useToolSettings('wireframe-browser-chrome', DEFAULTS)
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const truncateUrl = useCallback((url: string) => {
    const cleaned = url.trim() || 'about:blank'
    return cleaned.length > 40 ? cleaned.slice(0, 37) + '…' : cleaned
  }, [])

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 960
    const H = 600
    canvas.width = W
    canvas.height = H

    const colors = STYLE_COLORS[settings.style as keyof typeof STYLE_COLORS]
    const tabCount = Math.max(2, Math.min(6, settings.tabs))

    // Window background + body
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    // Browser chrome bar
    ctx.fillStyle = colors.bar
    ctx.fillRect(0, 0, W, 92)
    ctx.fillStyle = colors.border
    ctx.fillRect(0, 91, W, 1)

    // Traffic-light dots (decorative)
    const dots = ['#ff5f57', '#febc2e', '#28c840']
    dots.forEach((c, i) => {
      ctx.beginPath()
      ctx.arc(28 + i * 26, 24, 6, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
    })

    // Tabs
    const tabW = Math.min(160, (W - 120) / tabCount)
    const tabH = 36
    const tabGap = 6
    const startX = 90
    const tabY = 44

    for (let i = 0; i < tabCount; i++) {
      const x = startX + i * (tabW + tabGap)
      const active = i === tabCount - 1
      ctx.beginPath()
      ctx.moveTo(x, tabY + tabH)
      ctx.lineTo(x, tabY + 12)
      ctx.quadraticCurveTo(x, tabY, x + 12, tabY)
      ctx.lineTo(x + tabW - 12, tabY)
      ctx.quadraticCurveTo(x + tabW, tabY, x + tabW, tabY + 12)
      ctx.lineTo(x + tabW, tabY + tabH)
      ctx.closePath()
      ctx.fillStyle = active ? colors.active : colors.inactive
      ctx.fill()

      // Tab label
      ctx.fillStyle = active ? '#1a1a1a' : '#6b6b6b'
      ctx.font = '12px system-ui, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(active ? truncateUrl(settings.url) : 'New Tab', x + 16, tabY + 18)
    }

    // Address bar
    const addrX = 20
    const addrY = 92
    const addrW = W - 40
    const addrH = 36
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = colors.border
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(addrX, addrY, addrW, addrH, 8)
    ctx.fill()
    ctx.stroke()

    // Lock icon (simple)
    ctx.fillStyle = colors.accent
    ctx.font = '14px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('🔒', addrX + 12, addrY + 24)

    // URL text
    ctx.fillStyle = '#2d2d2d'
    ctx.font = '14px system-ui, sans-serif'
    ctx.fillText(truncateUrl(settings.url), addrX + 36, addrY + 24)

    // Zoom controls (decorative)
    ctx.fillStyle = '#6b6b6b'
    ctx.font = '14px system-ui, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText('−', W - 60, addrY + 24)
    ctx.fillText('+', W - 30, addrY + 24)
    ctx.textAlign = 'left'

    // Content area
    const contentY = addrY + addrH + 16
    const contentH = H - contentY - 16

    if (screenshot) {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(addrW / img.width, contentH / img.height)
        const dw = img.width * scale
        const dh = img.height * scale
        const dx = (W - dw) / 2
        const dy = contentY + (contentH - dh) / 2
        ctx.drawImage(img, dx, dy, dw, dh)
      }
      img.src = screenshot
    } else {
      // Suggested placeholder content
      ctx.fillStyle = '#f7f7f7'
      ctx.fillRect(addrX, contentY, addrW, contentH)
      ctx.fillStyle = '#d0d0d0'
      ctx.font = '18px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Your screenshot will appear here', W / 2, contentY + contentH / 2)
      ctx.textAlign = 'left'
    }
  }, [settings, screenshot, truncateUrl])

  const handlePaste = useCallback((text: string) => {
    setScreenshot(text)
  }, [])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'browser-frame.png')
        toast.success('PNG downloaded')
      }
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything renders with the Canvas API in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="url-input">URL</Label>
          <Input
            id="url-input"
            value={settings.url}
            onChange={(e) => set({ url: e.target.value })}
            placeholder="https://example.com"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="style-select">Browser style</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="style-select" className="min-h-11">
              <SelectValue placeholder="Choose style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="chrome">Chrome</SelectItem>
              <SelectItem value="safari">Safari</SelectItem>
              <SelectItem value="firefox">Firefox</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tabs-slider">Tab count: {settings.tabs}</Label>
        <Slider
          id="tabs-slider"
          min={2}
          max={6}
          step={1}
          value={[settings.tabs]}
          onValueChange={(v) => set({ tabs: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <PasteButton target="screenshot" onPaste={handlePaste} />
        {screenshot && (
          <TwoStepClear
            question="Clear screenshot?"
            onErase={() => setScreenshot(null)}
            trigger={<span className="cursor-pointer text-sm underline">Clear screenshot</span>}
          />
        )}
      </div>

      <div className="space-y-2">
        <Button onClick={renderFrame} className="min-h-11 w-full sm:w-auto">
          Render frame
        </Button>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="space-y-2">
        <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto" variant="outline">
          Download PNG
        </Button>
      </div>
    </div>
  )
}