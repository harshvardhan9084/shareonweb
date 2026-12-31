'use client'

// Quiet Hours Sign Maker — builds a printable A4 sign with quiet hours,
// roommate names, and house rules. Uses the Canvas API for PNG export and
// the browser's print dialog; everything stays on this device.

import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  heading: 'Quiet Hours',
  roommates: 'Alex, Jordan, Sam',
  weekdayStart: '23:00',
  weekdayEnd: '08:00',
  weekendStart: '01:00',
  weekendEnd: '09:00',
  rules: '',
}

const sanitize = (s: string) => s.replace(/<[^>]*>/g, '')

export function RoommateNoiseMeterSignTool() {
  const [settings, set] = useToolSettings('roommate-noise-meter-sign', DEFAULTS)
  const previewRef = useRef<HTMLDivElement>(null)

  const setField = useCallback(
    (field: keyof typeof DEFAULTS, value: string) => set({ [field]: value }),
    [set]
  )

  const downloadPNG = useCallback(async () => {
    const el = previewRef.current
    if (!el) return
    const canvas = document.createElement('canvas')
    canvas.width = 794
    canvas.height = 1123
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 6
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40)
    ctx.fillStyle = '#1f2937'
    ctx.font = 'bold 44px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(sanitize(settings.heading) || 'Quiet Hours', canvas.width / 2, 120)
    ctx.font = '28px Arial, sans-serif'
    ctx.fillText('Roommates: ' + sanitize(settings.roommates), canvas.width / 2, 180)
    ctx.font = 'bold 32px Arial, sans-serif'
    ctx.fillText('Weekday Quiet Hours', 60, 260)
    ctx.font = '28px Arial, sans-serif'
    ctx.fillText(settings.weekdayStart + ' – ' + settings.weekdayEnd, 60, 300)
    ctx.font = 'bold 32px Arial, sans-serif'
    ctx.fillText('Weekend Quiet Hours', 60, 360)
    ctx.font = '28px Arial, sans-serif'
    ctx.fillText(settings.weekendStart + ' – ' + settings.weekendEnd, 60, 400)
    const rules = sanitize(settings.rules)
    if (rules) {
      ctx.font = 'bold 32px Arial, sans-serif'
      ctx.fillText('House Rules', 60, 460)
      ctx.font = '26px Arial, sans-serif'
      const lines = rules.split('\n').slice(0, 12)
      lines.forEach((line, i) => {
        ctx.fillText(line, 60, 500 + i * 40)
      })
    }
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) {
      toast.error('Could not create the image.')
      return
    }
    downloadBlob(blob, 'quiet-hours-sign.png')
  }, [settings])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const copyRules = useCallback(() => {
    const text = sanitize(settings.rules)
    if (!text) {
      toast.error('Add some house rules first.')
      return
    }
    copyWithFeedback(text)
  }, [settings.rules])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This sign is built entirely on this device — nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="heading">Heading</Label>
            <Input
              id="heading"
              value={settings.heading}
              onChange={(e) => setField('heading', e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roommates">Roommate names</Label>
            <Input
              id="roommates"
              value={settings.roommates}
              onChange={(e) => setField('roommates', e.target.value)}
              className="min-h-11"
              placeholder="Alex, Jordan, Sam"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="weekday-start">Weekday start</Label>
              <Input
                id="weekday-start"
                type="time"
                value={settings.weekdayStart}
                onChange={(e) => setField('weekdayStart', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weekday-end">Weekday end</Label>
              <Input
                id="weekday-end"
                type="time"
                value={settings.weekdayEnd}
                onChange={(e) => setField('weekdayEnd', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weekend-start">Weekend start</Label>
              <Input
                id="weekend-start"
                type="time"
                value={settings.weekendStart}
                onChange={(e) => setField('weekendStart', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weekend-end">Weekend end</Label>
              <Input
                id="weekend-end"
                type="time"
                value={settings.weekendEnd}
                onChange={(e) => setField('weekendEnd', e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rules">House rules</Label>
            <Textarea
              id="rules"
              value={settings.rules}
              onChange={(e) => setField('rules', e.target.value)}
              placeholder="No loud music after hours…"
              className="min-h-28"
            />
            <p className="text-xs text-muted-foreground">
              HTML tags are removed automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadPNG} className="min-h-11">
              Download PNG
            </Button>
            <Button variant="outline" onClick={handlePrint} className="min-h-11">
              Print
            </Button>
            <Button variant="ghost" onClick={copyRules} className="min-h-11">
              Copy rules
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            ref={previewRef}
            className="mx-auto aspect-[794/1123] w-full max-w-sm rounded-lg border-4 border-border bg-background p-6 shadow-sm"
          >
            <div className="flex h-full flex-col items-center text-center">
              <Moon className="size-10 text-primary" />
              <h3 className="mt-2 text-2xl font-bold">
                {sanitize(settings.heading) || 'Quiet Hours'}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Roommates: {sanitize(settings.roommates)}
              </p>
              <div className="mt-4 w-full space-y-3 text-left">
                <div>
                  <p className="font-semibold">Weekday Quiet Hours</p>
                  <p className="text-sm">
                    {settings.weekdayStart} – {settings.weekdayEnd}
                  </p>
                </div>
                <div>
                  <p className="font-semibold">Weekend Quiet Hours</p>
                  <p className="text-sm">
                    {settings.weekendStart} – {settings.weekendEnd}
                  </p>
                </div>
                {sanitize(settings.rules) && (
                  <div>
                    <p className="font-semibold">House Rules</p>
                    <pre className="whitespace-pre-wrap font-sans text-sm">
                      {sanitize(settings.rules)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
