'use client'

// Sous Vide Temp Guide — provides recommended sous vide temperatures and times
// for common proteins and vegetables. Entirely client-side with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  item: 'steak',
  doneness: 'medium-rare'
}

const FOOD_DATA = {
  steak: {
    label: 'Steak',
    doneness: {
      'rare': { temp: 49, minTemp: 49, maxTemp: 52 },
      'medium-rare': { temp: 54, minTemp: 54, maxTemp: 56 },
      'medium': { temp: 57, minTemp: 57, maxTemp: 60 },
      'medium-well': { temp: 63, minTemp: 63, maxTemp: 65 },
      'well-done': { temp: 68, minTemp: 68, maxTemp: 71 }
    },
    time: '1–4 hours',
    pasteurization: 'Steak is safe after 1 hour at 54°C or above.'
  },
  chicken: {
    label: 'Chicken',
    doneness: {
      'breast': { temp: 63, minTemp: 63, maxTemp: 66 },
      'thigh': { temp: 74, minTemp: 74, maxTemp: 77 }
    },
    time: '1–2.5 hours',
    pasteurization: 'Chicken must reach 63°C for at least 30 minutes for pasteurization.'
  },
  fish: {
    label: 'Fish',
    doneness: {
      'flaky': { temp: 52, minTemp: 52, maxTemp: 55 },
      'firm': { temp: 57, minTemp: 57, maxTemp: 60 }
    },
    time: '30 minutes – 1 hour',
    pasteurization: 'Fish is safe after 30 minutes at 52°C or above.'
  },
  eggs: {
    label: 'Eggs',
    doneness: {
      'soft': { temp: 63, minTemp: 63, maxTemp: 65 },
      'hard': { temp: 75, minTemp: 75, maxTemp: 78 }
    },
    time: '45 minutes – 1 hour',
    pasteurization: 'Eggs are pasteurized after 45 minutes at 63°C or above.'
  },
  vegetables: {
    label: 'Vegetables',
    doneness: {
      'crisp-tender': { temp: 85, minTemp: 85, maxTemp: 88 },
      'soft': { temp: 90, minTemp: 90, maxTemp: 93 }
    },
    time: '1–2 hours',
    pasteurization: 'Vegetables are safe after 1 hour at 85°C or above.'
  }
}

const SAFE_MIN = 49
const SAFE_MAX = 93

export function SousVideTempGuideTool() {
  const [settings, set] = useToolSettings('sous-vide-temp-guide', DEFAULTS)
  const [selectedItem, setSelectedItem] = useState(settings.item)
  const [selectedDoneness, setSelectedDoneness] = useState(settings.doneness)

  const food = FOOD_DATA[selectedItem]
  const doneness = food.doneness[selectedDoneness] || Object.values(food.doneness)[0]
  const temp = doneness.temp
  const isSafe = temp >= SAFE_MIN && temp <= SAFE_MAX

  const timeRange = food.time
  const pasteurizationNote = food.pasteurization

  const handleItemChange = useCallback((value: string) => {
    setSelectedItem(value)
    const firstDoneness = Object.keys(FOOD_DATA[value].doneness)[0]
    setSelectedDoneness(firstDoneness)
    set({ item: value, doneness: firstDoneness })
  }, [set])

  const handleDonenessChange = useCallback((value: string) => {
    setSelectedDoneness(value)
    set({ doneness: value })
  }, [set])

  const handleTempChange = useCallback((value: number[]) => {
    const newTemp = value[0]
    let closestKey: string | null = null
    let closestDiff = Infinity
    Object.entries(food.doneness).forEach(([key, d]) => {
      const diff = Math.abs((d as { temp: number }).temp - newTemp)
      if (diff < closestDiff) {
        closestDiff = diff
        closestKey = key
      }
    })
    if (closestKey && closestKey !== selectedDoneness) {
      setSelectedDoneness(closestKey)
      set({ doneness: closestKey })
    }
  }, [food, selectedDoneness, set])

  const downloadCard = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 800, 600)
    ctx.fillStyle = '#1a1a1a'
    ctx.font = 'bold 32px Arial'
    ctx.fillText('Sous Vide Reference Card', 40, 60)

    ctx.font = '22px Arial'
    ctx.fillText(`${food.label} — ${selectedDoneness}`, 40, 120)
    ctx.fillText(`Temperature: ${temp}°C`, 40, 170)
    ctx.fillText(`Cook time: ${timeRange}`, 40, 220)
    ctx.fillText(`Safe range: ${SAFE_MIN}–${SAFE_MAX}°C`, 40, 270)

    ctx.fillStyle = '#555555'
    ctx.font = '18px Arial'
    const words = pasteurizationNote.split(' ')
    let line = ''
    let y = 340
    words.forEach(word => {
      const testLine = line + word + ' '
      if (ctx.measureText(testLine).width > 720) {
        ctx.fillText(line, 40, y)
        line = word + ' '
        y += 30
      } else {
        line = testLine
      }
    })
    ctx.fillText(line, 40, y)

    canvas.toBlob(blob => {
      if (blob) {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'sous-vide-reference-card.png'
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Reference card downloaded')
      }
    }, 'image/png')
  }, [food, selectedDoneness, temp, timeRange, pasteurizationNote])

  const printCard = useCallback(() => {
    window.print()
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen locally in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="food-item">Food item</Label>
          <Select value={selectedItem} onValueChange={handleItemChange}>
            <SelectTrigger id="food-item" className="min-h-11">
              <SelectValue placeholder="Select item" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FOOD_DATA).map(([key, item]) => (
                <SelectItem key={key} value={key}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="doneness">Doneness</Label>
          <Select value={selectedDoneness} onValueChange={handleDonenessChange}>
            <SelectTrigger id="doneness" className="min-h-11">
              <SelectValue placeholder="Select doneness" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(food.doneness).map(([key, d]) => (
                <SelectItem key={key} value={key}>{key.replace('-', ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Temperature</Label>
              <Badge variant="secondary" className="text-base">{temp}°C</Badge>
            </div>
            <Slider
              defaultValue={[temp]}
              value={[temp]}
              min={40}
              max={100}
              step={1}
              onValueChange={handleTempChange}
              className="py-4"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>40°C</span>
              <span>100°C</span>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-muted-foreground">Cook time range</Label>
              <p className="text-lg font-semibold">{timeRange}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Safe range</Label>
              <p className="text-lg font-semibold">{SAFE_MIN}–{SAFE_MAX}°C</p>
            </div>
          </div>

          {!isSafe && (
            <Alert variant="destructive">
              <AlertDescription>
                Warning: {temp}°C is outside the safe food-handling range ({SAFE_MIN}–{SAFE_MAX}°C). Adjust your temperature.
              </AlertDescription>
            </Alert>
          )}

          <div className="rounded-md border bg-muted p-3">
            <p className="text-sm text-muted-foreground">{pasteurizationNote}</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button onClick={downloadCard} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download card
        </Button>
        <Button variant="outline" onClick={printCard} className="min-h-11">
          Print
        </Button>
        <Button variant="ghost" onClick={() => copyWithFeedback(`${food.label} (${selectedDoneness}): ${temp}°C, ${timeRange}. ${pasteurizationNote}`)} className="min-h-11">
          Copy summary
        </Button>
      </div>
    </div>
  )
}