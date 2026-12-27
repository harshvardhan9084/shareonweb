'use client'

// Event Emergency Kit — build a custom emergency checklist for any event
// and export it as a printable PDF. All processing happens locally in the
// browser using the Canvas API and pdf-lib; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Copy, Plus, Trash2, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const DEFAULTS = {
  eventType: 'wedding',
  items: [
    { name: 'Safety pins', qty: 10 },
    { name: 'Stain remover', qty: 1 },
    { name: 'Power bank', qty: 1 },
    { name: 'Tape', qty: 1 },
    { name: 'Scissors', qty: 1 },
    { name: 'Band-aids', qty: 10 },
    { name: 'Breath mints', qty: 1 },
    { name: 'Tissue pack', qty: 2 },
  ],
}

const PRESETS: Record<string, { name: string; qty: number }[]> = {
  wedding: [
    { name: 'Safety pins', qty: 10 },
    { name: 'Stain remover', qty: 1 },
    { name: 'Power bank', qty: 1 },
    { name: 'Tape', qty: 1 },
    { name: 'Scissors', qty: 1 },
    { name: 'Band-aids', qty: 10 },
    { name: 'Breath mints', qty: 1 },
    { name: 'Tissue pack', qty: 2 },
  ],
  corporate: [
    { name: 'Laptop charger', qty: 1 },
    { name: 'HDMI adapter', qty: 1 },
    { name: 'Power bank', qty: 1 },
    { name: 'Sticky notes', qty: 1 },
    { name: 'Pens', qty: 5 },
    { name: 'Name tags', qty: 20 },
    { name: 'Stain remover', qty: 1 },
    { name: 'Safety pins', qty: 10 },
  ],
  outdoor: [
    { name: 'Sunscreen', qty: 1 },
    { name: 'Insect repellent', qty: 1 },
    { name: 'Water bottles', qty: 5 },
    { name: 'First aid kit', qty: 1 },
    { name: 'Power bank', qty: 1 },
    { name: 'Trash bags', qty: 3 },
    { name: 'Safety pins', qty: 10 },
    { name: 'Stain remover', qty: 1 },
  ],
}

export function EventDayEmergencyKitBuilderTool() {
  const [settings, set] = useToolSettings('event-day-emergency-kit-builder', DEFAULTS)
  const [newItem, setNewItem] = useState('')

  const applyPreset = useCallback((type: string) => {
    const preset = PRESETS[type] || DEFAULTS.items
    set({ eventType: type, items: preset.map((i) => ({ ...i })) })
  }, [set])

  const addItem = useCallback(() => {
    const name = newItem.trim()
    if (!name) {
      toast.error('Enter an item name first.')
      return
    }
    set({ items: [...settings.items, { name, qty: 1 }] })
    setNewItem('')
  }, [newItem, settings.items, set])

  const removeItem = useCallback((index: number) => {
    const items = settings.items.filter((_, i) => i !== index)
    set({ items })
  }, [settings.items, set])

  const updateQty = useCallback((index: number, qty: number) => {
    const items = settings.items.map((item, i) =>
      i === index ? { ...item, qty: Math.max(0, qty) } : item
    )
    set({ items })
  }, [settings.items, set])

  const generatePDF = useCallback(async () => {
    const doc = await PDFDocument.create()
    const page = doc.addPage([612, 792])
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)
    const margin = 50
    const lineHeight = 28
    const boxSize = 12
    let y = 720

    page.drawText('Event Emergency Kit Checklist', {
      x: margin,
      y,
      size: 20,
      font: boldFont,
      color: rgb(0, 0, 0),
    })
    y -= 30

    page.drawText(`Event type: ${settings.eventType}`, {
      x: margin,
      y,
      size: 12,
      font,
      color: rgb(0.3, 0.3, 0.3),
    })
    y -= 30

    for (const item of settings.items) {
      if (y < margin + 30) {
        const newPage = doc.addPage([612, 792])
        y = 720
      }

      page.drawRectangle({
        x: margin,
        y: y - boxSize,
        width: boxSize,
        height: boxSize,
        borderWidth: 1,
        borderColor: rgb(0, 0, 0),
      })

      page.drawText(`${item.qty} × ${item.name}`, {
        x: margin + boxSize + 8,
        y,
        size: 12,
        font,
        color: rgb(0, 0, 0),
      })

      y -= lineHeight
    }

    const bytes = await doc.save()
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'event-emergency-checklist.pdf'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Checklist PDF downloaded.')
  }, [settings.eventType, settings.items])

  const copyChecklist = useCallback(() => {
    if (settings.items.length === 0) {
      toast.error('The checklist is empty. Add items first.')
      return
    }
    const text = settings.items
      .map((item) => `[ ] ${item.qty} × ${item.name}`)
      .join('\n')
    copyWithFeedback(text)
  }, [settings.items])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your checklist never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="event-type">Event type</Label>
        <Select value={settings.eventType} onValueChange={applyPreset}>
          <SelectTrigger id="event-type" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select event type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="wedding">Wedding</SelectItem>
            <SelectItem value="corporate">Corporate</SelectItem>
            <SelectItem value="outdoor">Outdoor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <Label>Checklist items</Label>
        <div className="space-y-2">
          {settings.items.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                type="number"
                value={item.qty}
                onChange={(e) => updateQty(index, parseInt(e.target.value) || 0)}
                className="w-20 min-h-11"
                aria-label={`Quantity for ${item.name}`}
              />
              <span className="flex-1 text-sm">{item.name}</span>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeItem(index)}
                aria-label={`Remove ${item.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add custom item…"
          className="min-h-11 flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter') addItem()
          }}
          aria-label="New item name"
        />
        <Button onClick={addItem} className="min-h-11">
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
        <Button onClick={generatePDF} className="min-h-11 flex-1">
          <Download className="h-4 w-4 mr-1" /> Download PDF
        </Button>
        <Button variant="outline" onClick={copyChecklist} className="min-h-11 flex-1">
          <Copy className="h-4 w-4 mr-1" /> Copy checklist
        </Button>
      </div>
    </div>
  )
}
