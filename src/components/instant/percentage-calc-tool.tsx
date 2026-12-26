'use client'

// Percentage Calculator — handles 'what is X% of Y', 'X is what percent of Y',
// and percentage increase/decrease. All math happens locally in the browser.

import { useMemo, useState } from 'react'
import { Copy, Eraser } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PercentageCalcTool() {
  const [mode, setMode] = useState('of')
  const [valA, setValA] = useState('')
  const [valB, setValB] = useState('')
  const [settings, setSettings] = useToolSettings('percentage-calc', { mode: 'of' })

  const handleModeChange = (value: string) => {
    setMode(value)
    settings.mode = value
  }

  const result = useMemo(() => {
    const a = parseFloat(valA)
    const b = parseFloat(valB)
    if (isNaN(a) || isNaN(b)) return null

    switch (mode) {
      case 'of':
        return `${(a / 100) * b}`
      case 'is-what-percent':
        if (b === 0) return null
        return `${(a / b) * 100}`
      case 'increase':
        return `${b * (1 + a / 100)}`
      case 'decrease':
        return `${b * (1 - a / 100)}`
      default:
        return null
    }
  }, [mode, valA, valB])

  const formatResult = (value: string) => {
    const num = parseFloat(value)
    if (isNaN(num)) return value
    return num.toLocaleString('en-US', { maximumFractionDigits: 4 })
  }

  const clearAll = () => {
    setValA('')
    setValB('')
    toast.info('Cleared all fields.')
  }

  const copyResult = () => {
    if (result !== null) {
      copyWithFeedback(formatResult(result))
    } else {
      toast.error('Enter valid numbers first.')
    }
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <Tabs value={mode} onValueChange={handleModeChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="of" className="min-h-11">Of</TabsTrigger>
          <TabsTrigger value="is-what-percent" className="min-h-11">Is what %</TabsTrigger>
          <TabsTrigger value="increase" className="min-h-11">Increase</TabsTrigger>
          <TabsTrigger value="decrease" className="min-h-11">Decrease</TabsTrigger>
        </TabsList>

        <TabsContent value="of" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pct-of">Percentage (%)</Label>
              <Input id="pct-of" type="number" inputMode="decimal" placeholder="15" value={valA} onChange={(e) => setValA(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="num-of">Number</Label>
              <Input id="num-of" type="number" inputMode="decimal" placeholder="200" value={valB} onChange={(e) => setValB(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">What is {valA || '…'}% of {valB || '…'}?</p>
        </TabsContent>

        <TabsContent value="is-what-percent" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="val-a-pct">Value A</Label>
              <Input id="val-a-pct" type="number" inputMode="decimal" placeholder="30" value={valA} onChange={(e) => setValA(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="val-b-pct">Value B</Label>
              <Input id="val-b-pct" type="number" inputMode="decimal" placeholder="150" value={valB} onChange={(e) => setValB(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{valA || '…'} is what percent of {valB || '…'}?</p>
        </TabsContent>

        <TabsContent value="increase" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pct-inc">Increase by (%)</Label>
              <Input id="pct-inc" type="number" inputMode="decimal" placeholder="25" value={valA} onChange={(e) => setValA(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="num-inc">Original number</Label>
              <Input id="num-inc" type="number" inputMode="decimal" placeholder="80" value={valB} onChange={(e) => setValB(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{valB || '…'} increased by {valA || '…'}% = ?</p>
        </TabsContent>

        <TabsContent value="decrease" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pct-dec">Decrease by (%)</Label>
              <Input id="pct-dec" type="number" inputMode="decimal" placeholder="10" value={valA} onChange={(e) => setValA(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="num-dec">Original number</Label>
              <Input id="num-dec" type="number" inputMode="decimal" placeholder="120" value={valB} onChange={(e) => setValB(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{valB || '…'} decreased by {valA || '…'}% = ?</p>
        </TabsContent>
      </Tabs>

      {result !== null ? (
        <div className="rounded-lg border bg-background p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Result</p>
              <p className="text-2xl font-semibold" aria-live="polite">{formatResult(result)}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
                <Eraser className="mr-2 h-4 w-4" /> Clear
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed bg-background p-4 text-center text-sm text-muted-foreground">
          Enter numbers above to see the result.
        </div>
      )}
    </div>
  )
}
