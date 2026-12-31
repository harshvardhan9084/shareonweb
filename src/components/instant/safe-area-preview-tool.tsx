'use client'

// Safe Area Preview — visualize iOS/Android safe areas over your design specs.
// All rendering is done with the Canvas API in this tab; nothing is uploaded.

import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  device: 'iphone-14',
  showSafeArea: true,
  scale: 1
}

const DEVICES: Record<string, { width: number; height: number; insets: { top: number; right: number; bottom: number; left: number }; label: string }> = {
  'iphone-14': { width: 390, height: 844, insets: { top: 47, right: 0, bottom: 34, left: 0 }, label: 'iPhone 14' },
  'iphone-14-pro': { width: 393, height: 852, insets: { top: 59, right: 0, bottom: 34, left: 0 }, label: 'iPhone 14 Pro' },
  'iphone-se': { width: 375, height: 667, insets: { top: 20, right: 0, bottom: 0, left: 0 }, label: 'iPhone SE' },
  'pixel-7': { width: 412, height: 915, insets: { top: 46, right: 0, bottom: 48, left: 0 }, label: 'Pixel 7' },
  'galaxy-s23': { width: 360, height: 780, insets: { top: 32, right: 0, bottom: 24, left: 0 }, label: 'Galaxy S23' }
}

export function SafeAreaPreviewTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('safe-area-preview', DEFAULTS)

  const device = DEVICES[settings.device]

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const baseW = device.width * settings.scale
    const baseH = device.height * settings.scale
    canvas.style.width = `${baseW}px`
    canvas.style.height = `${baseH}px`
    canvas.width = Math.floor(baseW * dpr)
    canvas.height = Math.floor(baseH * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, baseW, baseH)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(0, 0, baseW, baseH)
    const s = settings.scale
    if (settings.showSafeArea) {
      const { top, right, bottom, left } = device.insets
      ctx.strokeStyle = '#3b82f6'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.strokeRect(left * s, top * s, (device.width - left - right) * s, (device.height - top - bottom) * s)
      ctx.setLineDash([])
      ctx.fillStyle = '#3b82f6'
      ctx.font = '12px sans-serif'
      ctx.fillText(`top ${top}`, 8, top * s - 6)
      ctx.fillText(`bottom ${bottom}`, 8, device.height * s - bottom * s + 16)
      ctx.fillText(`left ${left}`, left * s + 6, 16)
      ctx.fillText(`right ${right}`, device.width * s - right * s - 60, 16)
    }
  }, [device, settings.scale, settings.showSafeArea])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Canvas not ready yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate image.')
        return
      }
      downloadBlob(blob, 'safe-area-preview.png')
    }, 'image/png')
  }, [])

  const copyInsets = useCallback(() => {
    const { top, right, bottom, left } = device.insets
    const text = `Safe area insets for ${device.label}: top ${top}px, right ${right}px, bottom ${bottom}px, left ${left}px`
    copyWithFeedback(text).then((ok) => {
      if (ok) toast.success('Insets copied to clipboard.')
      else toast.error('Could not copy insets.')
    })
  }, [device])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool draws everything with the Canvas API in this tab. Your design and settings never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="device-select" className="text-sm font-medium">Device</Label>
          <Select value={settings.device} onValueChange={(v) => set({ device: v })}>
            <SelectTrigger id="device-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose device" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DEVICES).map(([key, d]) => (
                <SelectItem key={key} value={key}>{d.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="scale-slider" className="text-sm font-medium">Scale: {settings.scale.toFixed(2)}x</Label>
          <Slider
            id="scale-slider"
            min={0.5}
            max={2}
            step={0.05}
            value={[settings.scale]}
            onValueChange={([v]) => set({ scale: v })}
            className="py-2"
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Switch
            id="show-safe-area"
            checked={settings.showSafeArea}
            onCheckedChange={(v) => set({ showSafeArea: v })}
          />
          <Label htmlFor="show-safe-area" className="text-sm">Show safe area guide</Label>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyInsets}>
            Copy insets
          </Button>
          <Button size="sm" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
        </div>
      </div>
      <div className="flex justify-center overflow-auto rounded-lg border bg-background p-4">
        <canvas ref={canvasRef} className="rounded-md shadow-sm" />
      </div>
      <div className="text-xs text-muted-foreground">
        Safe area insets are approximations for {device.label} based on public device specifications.
      </div>
    </div>
  )
}
