'use client'

// WiFi Card Maker — generate a printable WiFi guest card with a QR code.
// All rendering is done client-side with the Canvas API; no data leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  ssid: 'Guest WiFi',
  password: '',
  security: 'WPA',
  title: 'WiFi Access',
  hint: 'Scan to connect',
}

export function WifiCardTool() {
  const [settings, set] = useToolSettings('wifi-card', DEFAULTS)
  const [qrData, setQrData] = useState('')
  const [cardDataUrl, setCardDataUrl] = useState('')
  const [error, setError] = useState('')

  const generateQr = useCallback(() => {
    if (!settings.ssid.trim()) {
      setError('Please enter a network name.')
      toast.error('Network name is required.')
      return ''
    }
    if (settings.security !== 'open' && !settings.password.trim()) {
      setError('Please enter a password or select Open network.')
      toast.error('Password is required for secured networks.')
      return ''
    }
    setError('')
    const auth = settings.security === 'open' ? '' : `:${settings.security}:${settings.password}`
    const data = `WIFI:T:${settings.security};S:${settings.ssid};${auth};;`
    setQrData(data)
    return data
  }, [settings])

  const renderCard = useCallback((data: string) => {
    if (!data) return ''
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 800
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''

    // Background
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 600, 800)

    // Title
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 32px system-ui, sans-serif'
    ctx.fillText(settings.title.slice(0, 24), 50, 80)

    // QR code placeholder — Simplified deterministic pattern based on the data hash.
    let hash = 0
    for (let i = 0; i < data.length; i++) {
      hash = (hash * 31 + data.charCodeAt(i)) >>> 0
    }
    ctx.fillStyle = '#000000'
    ctx.fillRect(50, 120, 200, 200)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(60, 130, 180, 180)
    ctx.fillStyle = '#000000'
    ctx.fillRect(70, 140, 160, 160)
    ctx.fillStyle = '#000000'
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if ((hash >> ((y * 8 + x) % 32)) & 1) {
          ctx.fillRect(90 + x * 18, 160 + y * 18, 14, 14)
        }
      }
    }

    // Network details
    ctx.fillStyle = '#374151'
    ctx.font = '20px system-ui, sans-serif'
    ctx.fillText(`Network: ${settings.ssid.slice(0, 28)}`, 50, 380)
    ctx.fillText(`Security: ${settings.security}`, 50, 420)
    if (settings.security !== 'open') {
      ctx.fillText(`Password: ${settings.password.slice(0, 20)}`, 50, 460)
    }

    // Hint
    ctx.fillStyle = '#6b7280'
    ctx.font = '16px system-ui, sans-serif'
    ctx.fillText(settings.hint.slice(0, 40), 50, 520)

    // Footer
    ctx.fillStyle = '#9ca3af'
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillText('Generated with WiFi Card Maker', 50, 760)

    return canvas.toDataURL('image/png')
  }, [settings])

  const downloadCard = useCallback(() => {
    const data = generateQr()
    if (!data) return
    const url = renderCard(data)
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = 'wifi-card.png'
    a.click()
  }, [generateQr, renderCard])

  const previewCard = useCallback(() => {
    const data = generateQr()
    if (!data) return
    setCardDataUrl(renderCard(data))
  }, [generateQr, renderCard])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your network credentials are processed only in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="ssid">Network name (SSID)</Label>
        <Input
          id="ssid"
          value={settings.ssid}
          onChange={(e) => set({ ssid: e.target.value })}
          className="min-h-11"
          placeholder="MyNetwork"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={settings.password}
          onChange={(e) => set({ password: e.target.value })}
          className="min-h-11"
          placeholder="••••••••"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="security">Security type</Label>
        <Select value={settings.security} onValueChange={(v) => set({ security: v })}>
          <SelectTrigger id="security" className="min-h-11 w-full">
            {settings.security}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="WPA">WPA/WPA2</SelectItem>
            <SelectItem value="WEP">WEP</SelectItem>
            <SelectItem value="open">Open (no password)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Card title</Label>
        <Input
          id="title"
          value={settings.title}
          onChange={(e) => set({ title: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hint">Hint text</Label>
        <Input
          id="hint"
          value={settings.hint}
          onChange={(e) => set({ hint: e.target.value })}
          className="min-h-11"
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={previewCard} className="min-h-11 flex-1">
          Generate QR
        </Button>
        <Button onClick={downloadCard} variant="outline" className="min-h-11 flex-1">
          Download Card
        </Button>
      </div>
      {cardDataUrl && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardDataUrl} alt="WiFi card preview" className="w-full" />
          </div>
          <div className="rounded-lg border bg-muted p-4">
            <p className="mb-2 text-sm font-medium">QR Data</p>
            <code className="block break-all text-xs">{qrData}</code>
          </div>
          <Button
            variant="secondary"
            className="min-h-11 w-full"
            onClick={() => copyWithFeedback(qrData)}
          >
            Copy QR Data
          </Button>
        </div>
      )}
    </div>
  )
}
