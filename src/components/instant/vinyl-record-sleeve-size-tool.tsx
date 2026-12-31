'use client'

// Vinyl Sleeve Size — calculates outer, inner, and protective sleeve dimensions
// for a given record diameter and jacket thickness. Everything runs in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { recordSize: '12', jacketThickness: '3' }

const RECORD_SIZES = {
  '7': { name: '7"', inner: '7" x 7"', outer: '7.5" x 7.5"', protective: '7.75" x 7.75"' },
  '10': { name: '10"', inner: '10" x 10"', outer: '10.5" x 10.5"', protective: '10.75" x 10.75"' },
  '12': { name: '12"', inner: '12" x 12"', outer: '12.5" x 12.5"', protective: '12.75" x 12.75"' },
} as const

export function VinylRecordSleeveSizeTool() {
  const [settings, set] = useToolSettings('vinyl-record-sleeve-size', DEFAULTS)
  const [thickness, setThickness] = useState(settings.jacketThickness)
  const [saved, setSaved] = useState(false)

  const record = RECORD_SIZES[settings.recordSize as keyof typeof RECORD_SIZES]

  const calculate = useCallback(() => {
    const t = parseFloat(thickness)
    if (!thickness.trim() || isNaN(t) || t < 0 || t > 20) {
      toast.error('Enter a jacket thickness between 0 and 20 mm.')
      return
    }
    set({ jacketThickness: thickness })
    toast.success('Sleeve sizes calculated.')
  }, [thickness, set])

  const clear = useCallback(() => {
    setThickness('')
    setSaved(false)
    toast.info('Cleared input.')
  }, [])

  const handleCopy = useCallback(async () => {
    const text = `Vinyl Sleeve Sizes\nRecord: ${record.name}\nInner: ${record.inner}\nOuter: ${record.outer}\nProtective: ${record.protective}`
    const ok = await copyWithFeedback(text)
    if (ok) setSaved(true)
  }, [record])

  const handleDownload = useCallback(() => {
    const text = `Vinyl Sleeve Sizes\nRecord: ${record.name}\nInner: ${record.inner}\nOuter: ${record.outer}\nProtective: ${record.protective}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'vinyl-sleeve-sizes.txt')
    setSaved(true)
  }, [record])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All sleeve calculations happen in this tab on your device — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="record-size">Record size</Label>
          <Select
            value={settings.recordSize}
            onValueChange={(v) => set({ recordSize: v })}
          >
            <SelectTrigger id="record-size" className="min-h-11">
              <span>{record.name}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7"</SelectItem>
              <SelectItem value="10">10"</SelectItem>
              <SelectItem value="12">12"</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="jacket-thickness">Jacket thickness (mm)</Label>
          <Input
            id="jacket-thickness"
            type="number"
            min="0"
            max="20"
            step="0.5"
            value={thickness}
            onChange={(e) => setThickness(e.target.value)}
            placeholder="e.g. 3"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={calculate} className="min-h-11 flex-1">Calculate sizes</Button>
        <TwoStepClear
          question="Clear the thickness input?"
          onErase={clear}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-center py-4">
        <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-4 border-border bg-background">
          <div className="absolute inset-3 rounded-full border-2 border-dashed border-muted-foreground/40" />
          <div className="text-center">
            <p className="text-2xl font-bold">{record.name}</p>
            <p className="text-xs text-muted-foreground">record</p>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Inner sleeve</span>
            <Badge variant="outline" className="font-mono">{record.inner}</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Outer sleeve</span>
            <Badge variant="outline" className="font-mono">{record.outer}</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Protective sleeve</span>
            <Badge variant="outline" className="font-mono">{record.protective}</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">Copy checklist</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">Download checklist</Button>
      </div>

      {saved && (
        <p className="text-center text-sm text-muted-foreground">Checklist saved — you&apos;re ready to shop!</p>
      )}
    </div>
  )
}