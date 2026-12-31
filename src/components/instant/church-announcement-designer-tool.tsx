'use client'

// Church Announcement Designer — creates a clean text-based one-page flyer
// for a church event. All formatting happens locally via the Canvas API;
// nothing is uploaded or sent anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  title: '',
  date: '',
  body: '',
  detailTime: '',
  detailLocation: '',
  detailContact: ''
}

export function ChurchAnnouncementDesignerTool() {
  const [settings, set] = useToolSettings('church-announcement-designer', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const update = useCallback((field: string, value: string) => {
    set({ [field]: value } as Record<string, string>)
  }, [set])

  const hasValidContent = settings.title.trim() && settings.body.trim()

  const buildText = useCallback(() => {
    const lines: string[] = []
    lines.push(settings.title.trim().toUpperCase())
    lines.push('')
    if (settings.date.trim()) lines.push(`Date: ${settings.date.trim()}`)
    if (settings.detailTime.trim()) lines.push(`Time: ${settings.detailTime.trim()}`)
    if (settings.detailLocation.trim()) lines.push(`Location: ${settings.detailLocation.trim()}`)
    lines.push('')
    lines.push(settings.body.trim())
    if (settings.detailContact.trim()) {
      lines.push('')
      lines.push(`Contact: ${settings.detailContact.trim()}`)
    }
    return lines.join('\n')
  }, [settings])

  const renderToCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const text = buildText()
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 800
    canvas.height = 600
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = '#1f2937'
    ctx.font = 'bold 32px Georgia, serif'
    const lines = text.split('\n')
    let y = 60
    ctx.textAlign = 'center'
    const cx = canvas.width / 2

    lines.forEach((line) => {
      if (line === '') {
        y += 20
        return
      }
      ctx.fillText(line, cx, y)
      y += 36
    })
  }, [buildText])

  const exportPng = useCallback(() => {
    renderToCanvas()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        const filename = `${settings.title.trim().replace(/\s+/g, '-').toLowerCase() || 'announcement'}.png`
        downloadBlob(blob, filename)
      }
    }, 'image/png')
  }, [renderToCanvas, settings.title])

  const copyText = useCallback(() => {
    copyWithFeedback(buildText())
  }, [buildText])

  const clearAll = useCallback(() => {
    set({ title: '', date: '', body: '', detailTime: '', detailLocation: '', detailContact: '' })
    toast.success('All fields cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ann-title">Title</Label>
            <Input
              id="ann-title"
              value={settings.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Sunday Morning Service"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ann-date">Date</Label>
            <Input
              id="ann-date"
              value={settings.date}
              onChange={(e) => update('date', e.target.value)}
              placeholder="March 24, 2025"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ann-body">Body Text</Label>
            <Textarea
              id="ann-body"
              value={settings.body}
              onChange={(e) => update('body', e.target.value)}
              placeholder="Join us for a time of worship and fellowship..."
              className="min-h-32"
            />
            <p className="text-sm text-muted-foreground">
              {settings.body.length} characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ann-time">Time (optional)</Label>
            <Input
              id="ann-time"
              value={settings.detailTime}
              onChange={(e) => update('detailTime', e.target.value)}
              placeholder="10:00 AM"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ann-location">Location (optional)</Label>
            <Input
              id="ann-location"
              value={settings.detailLocation}
              onChange={(e) => update('detailLocation', e.target.value)}
              placeholder="Main Sanctuary"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ann-contact">Contact (optional)</Label>
            <Input
              id="ann-contact"
              value={settings.detailContact}
              onChange={(e) => update('detailContact', e.target.value)}
              placeholder="office@church.org"
              className="min-h-11"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={exportPng} disabled={!hasValidContent} className="min-h-11">
              Download PNG
            </Button>
            <Button onClick={copyText} disabled={!hasValidContent} variant="outline" className="min-h-11">
              Copy Text
            </Button>
            <TwoStepClear
              question="Clear all announcement fields?"
              onErase={clearAll}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="rounded-lg border border-border bg-background p-4">
            {hasValidContent ? (
              <pre className="whitespace-pre-wrap font-serif text-sm leading-6 text-foreground">
                {buildText()}
              </pre>
            ) : (
              <p className="text-sm text-muted-foreground">
                Enter a title and body text to see your flyer here.
              </p>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  )
}
