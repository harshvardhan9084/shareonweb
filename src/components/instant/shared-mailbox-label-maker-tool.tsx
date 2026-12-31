'use client'

// Shared Mailbox Labels — build a printable sheet of mailbox labels for up to
// six roommates. Renders labels live on a canvas so printing and PNG export
// work fully on-device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  font: 'sans',
}

const FONTS = {
  sans: 'sans-serif',
  serif: 'Georgia, serif',
  mono: 'monospace',
  script: 'cursive',
}

const COLORS = ['#4f46e5', '#059669', '#d97706', '#dc2626', '#0891b2', '#7c3aed']

const LABEL_W = 400
const LABEL_H = 200

function drawLabel(
  canvas: HTMLCanvasElement,
  name: string,
  color: string,
  font: string,
) {
  canvas.width = LABEL_W
  canvas.height = LABEL_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = color
  ctx.fillRect(0, 0, LABEL_W, LABEL_H)
  ctx.fillStyle = '#ffffff'
  const fontSize = name.length > 12 ? 36 : 48
  ctx.font = `700 ${fontSize}px ${font}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(name.slice(0, 20), 24, LABEL_H / 2)
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.fillRect(LABEL_W - 56, 16, 40, 40)
}

function downloadPng(canvas: HTMLCanvasElement, filename: string) {
  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = filename
  a.click()
}

export function SharedMailboxLabelMakerTool() {
  const [names, setNames] = useState<string[]>(['', '', '', '', '', ''])
  const [colors, setColors] = useState<string[]>(COLORS)
  const [settings, set] = useToolSettings('shared-mailbox-label-maker', DEFAULTS)
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])

  const uniqueNames = useMemo(() => {
    const counts = new Map<string, number>()
    return names.map((name) => {
      const trimmed = name.trim()
      if (!trimmed) return ''
      const count = (counts.get(trimmed) ?? 0) + 1
      counts.set(trimmed, count)
      return count > 1 ? `${trimmed} (${count})` : trimmed
    })
  }, [names])

  const handleName = useCallback((i: number, value: string) => {
    setNames((prev) => prev.map((n, idx) => (idx === i ? value : n)))
  }, [])

  const handleColor = useCallback((i: number, value: string) => {
    setColors((prev) => prev.map((c, idx) => (idx === i ? value : c)))
  }, [])

  const renderLabels = useCallback(() => {
    let changed = false
    names.forEach((name, i) => {
      const canvas = canvasRefs.current[i]
      if (canvas && name.trim()) {
        drawLabel(canvas, uniqueNames[i], colors[i], FONTS[settings.font as keyof typeof FONTS])
        changed = true
      }
    })
    return changed
  }, [names, colors, uniqueNames, settings.font])

  const printSheet = useCallback(() => {
    if (!renderLabels()) {
      toast.error('Enter at least one name to print.')
      return
    }
    window.print()
  }, [renderLabels])

  const downloadLabel = useCallback(
    (i: number) => {
      const canvas = canvasRefs.current[i]
      if (!canvas || !names[i].trim()) {
        toast.error('That label is empty.')
        return
      }
      drawLabel(canvas, uniqueNames[i], colors[i], FONTS[settings.font as keyof typeof FONTS])
      downloadPng(canvas, `${safeFilename(uniqueNames[i], 'label')}.png`)
    },
    [names, uniqueNames, colors, settings.font],
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="font-select">Font style</Label>
        <Select
          value={settings.font}
          onValueChange={(v) => set({ font: v })}
        >
          <SelectTrigger id="font-select" className="min-h-11 w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sans">Sans</SelectItem>
            <SelectItem value="serif">Serif</SelectItem>
            <SelectItem value="mono">Mono</SelectItem>
            <SelectItem value="script">Script</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {names.map((name, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-border p-4">
            <div className="flex items-center gap-2">
              <Label htmlFor={`name-${i}`} className="min-w-14">Name {i + 1}</Label>
              <Input
                id={`name-${i}`}
                value={name}
                onChange={(e) => handleName(i, e.target.value)}
                placeholder="Roommate name"
                className="min-h-11 flex-1"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor={`color-${i}`} className="min-w-14">Color</Label>
              <input
                id={`color-${i}`}
                type="color"
                value={colors[i]}
                onChange={(e) => handleColor(i, e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background p-1"
              />
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => downloadLabel(i)}
                disabled={!name.trim()}
              >
                Download PNG
              </Button>
            </div>
            <div className="flex justify-center">
              <canvas
                ref={(el) => { canvasRefs.current[i] = el }}
                className="h-24 w-48 rounded-md border border-border"
                aria-label={`Preview of label for ${uniqueNames[i] || `name ${i + 1}`}`}
              />
            </div>
          </div>
        ))}
      </div>

      <Button onClick={printSheet} className="min-h-11 w-full sm:w-auto">
        Print sheet
      </Button>
    </div>
  )
}
