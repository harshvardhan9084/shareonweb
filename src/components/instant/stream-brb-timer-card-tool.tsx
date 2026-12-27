'use client'

// BRB Timer Card — creates a custom countdown card image for stream breaks.
// All rendering uses the Canvas API in this tab; nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  message: 'Be right back!',
  duration: 5,
  background: '#1e1e2e',
  accent: '#f9f9f9',
}

const MAX_MESSAGE = 60
const CARD_WIDTH = 1280
const CARD_HEIGHT = 720

export function StreamBrbTimerCardTool() {
  const [settings, set] = useToolSettings('stream-brb-timer-card', DEFAULTS)
  const [durationInput, setDurationInput] = useState(String(settings.duration))
  const [durationError, setDurationError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = CARD_WIDTH
    canvas.height = CARD_HEIGHT

    // Background
    ctx.fillStyle = settings.background
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

    // Accent bar at top
    ctx.fillStyle = settings.accent
    ctx.fillRect(0, 0, CARD_WIDTH, 12)

    // Timer text: Back in X:XX
    const minutes = settings.duration
    const timeStr = `Back in ${minutes}:00`
    ctx.fillStyle = settings.accent
    ctx.font = 'bold 96px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(timeStr, CARD_WIDTH / 2, 260)

    // Message text, truncated with ellipsis
    let msg = settings.message.trim()
    if (msg.length > MAX_MESSAGE) {
      msg = msg.slice(0, MAX_MESSAGE - 1) + '…'
    }
    ctx.font = '48px Arial, sans-serif'
    ctx.fillStyle = settings.accent
    ctx.globalAlpha = 0.85
    ctx.fillText(msg, CARD_WIDTH / 2, 440)
    ctx.globalAlpha = 1

    // Small accent dot below message
    ctx.fillStyle = settings.accent
    ctx.beginPath()
    ctx.arc(CARD_WIDTH / 2, 520, 8, 0, Math.PI * 2)
    ctx.fill()

    // Update preview URL
    const url = canvas.toDataURL('image/png')
    setPreviewUrl(url)
  }, [settings])

  useEffect(() => {
    renderCard()
  }, [renderCard])

  const handleDurationChange = (value: string) => {
    setDurationInput(value)
    if (value.trim() === '') {
      setDurationError('')
      return
    }
    const num = Number(value)
    if (!Number.isInteger(num)) {
      setDurationError('Minutes must be a whole number.')
      return
    }
    if (num < 1 || num > 30) {
      setDurationError('Duration must be between 1 and 30 minutes.')
      return
    }
    setDurationError('')
    set({ duration: num })
  }

  const handleDownload = () => {
    if (durationError) {
      toast.error('Fix the duration before downloading.')
      return
    }
    if (!settings.message.trim()) {
      toast.error('Add a message first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      downloadBlob(blob, 'brb-timer-card.png')
    }, 'image/png')
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — your text and colors never leave this device." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Input
              id="message"
              value={settings.message}
              maxLength={MAX_MESSAGE}
              onChange={(e) => set({ message: e.target.value })}
              className="min-h-11"
              placeholder="Be right back!"
            />
            <p className="text-xs text-muted-foreground">
              {settings.message.length}/{MAX_MESSAGE} characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min={1}
              max={30}
              step={1}
              value={durationInput}
              onChange={(e) => handleDurationChange(e.target.value)}
              className="min-h-11"
            />
            {durationError && (
              <p className="text-sm text-destructive">{durationError}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bg-color">Background color</Label>
            <div className="flex items-center gap-3">
              <Input
                id="bg-color"
                type="color"
                value={settings.background}
                onChange={(e) => set({ background: e.target.value })}
                className="h-11 w-20 cursor-pointer p-1"
              />
              <span className="text-sm text-muted-foreground">{settings.background}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="accent-color">Accent color</Label>
            <div className="flex items-center gap-3">
              <Input
                id="accent-color"
                type="color"
                value={settings.accent}
                onChange={(e) => set({ accent: e.target.value })}
                className="h-11 w-20 cursor-pointer p-1"
              />
              <span className="text-sm text-muted-foreground">{settings.accent}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleDownload} className="min-h-11">
              Download PNG
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <Label>Preview</Label>
          <div className="overflow-hidden rounded-lg border border-border">
            <canvas ref={canvasRef} className="hidden" />
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="BRB timer card preview" className="w-full" />
            ) : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">
                Generating preview…
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
