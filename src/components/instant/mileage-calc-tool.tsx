'use client'

// Mileage Calculator — computes real fuel economy from odometer and fuel fill
// records entirely in the browser. No data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, Trash2, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'kmpl' }

interface FillRecord {
  id: number
  odometer: string
  liters: string
}

export function MileageCalcTool() {
  const [settings, set] = useToolSettings('mileage-calc', DEFAULTS)
  const [fills, setFills] = useState<FillRecord[]>([
    { id: 1, odometer: '', liters: '' },
  ])
  const [nextId, setNextId] = useState(2)
  const [results, setResults] = useState<{ perFill: number[]; overall: number | null }>({ perFill: [], overall: null })

  const addFill = useCallback(() => {
    setFills((prev) => [...prev, { id: nextId, odometer: '', liters: '' }])
    setNextId((id) => id + 1)
  }, [nextId])

  const removeFill = useCallback((id: number) => {
    setFills((prev) => prev.filter((f) => f.id !== id))
  }, [])

  const updateFill = useCallback((id: number, field: 'odometer' | 'liters', value: string) => {
    setFills((prev) => prev.map((f) => (f.id === id ? { ...f, [field]: value } : f)))
  }, [])

  const calculate = useCallback(() => {
    const parsed = fills.map((f) => ({
      odometer: parseFloat(f.odometer),
      liters: parseFloat(f.liters),
    }))

    if (parsed.some((p) => isNaN(p.odometer) || isNaN(p.liters) || p.odometer < 0 || p.liters <= 0)) {
      toast.error('Enter valid numbers for every fill.')
      setResults({ perFill: [], overall: null })
      return
    }

    if (parsed.length < 2) {
      toast.error('Add at least two fills to calculate mileage.')
      setResults({ perFill: [], overall: null })
      return
    }

    const perFill: number[] = []
    for (let i = 1; i < parsed.length; i++) {
      const dist = parsed[i].odometer - parsed[i - 1].odometer
      if (dist <= 0) {
        toast.error('Odometer must increase with each fill.')
        setResults({ perFill: [], overall: null })
        return
      }
      perFill.push(dist / parsed[i].liters)
    }

    const totalDist = parsed[parsed.length - 1].odometer - parsed[0].odometer
    const totalLiters = parsed.slice(1).reduce((sum, p) => sum + p.liters, 0)
    const overall = totalDist / totalLiters
    setResults({ perFill, overall })
  }, [fills])

  const formatNumber = useCallback((n: number) => n.toFixed(2), [])

  const convertToMpg = useCallback((kmpl: number) => kmpl * 2.35215, [])

  const formatValue = useCallback((n: number) => {
    return settings.unit === 'mpg' ? convertToMpg(n) : n
  }, [settings.unit, convertToMpg])

  const unitLabel = settings.unit === 'mpg' ? 'MPG' : 'km/L'

  const summaryText = useCallback(() => {
    if (results.overall === null) return ''
    const lines = [
      `Overall: ${formatNumber(formatValue(results.overall))} ${unitLabel}`,
    ]
    results.perFill.forEach((v, i) => {
      lines.push(`Fill ${i + 1}: ${formatNumber(formatValue(v))} ${unitLabel}`)
    })
    return lines.join('\n')
  }, [results, unitLabel, formatValue, formatNumber])

  const copySummary = useCallback(() => {
    const text = summaryText()
    if (!text) {
      toast.error('Calculate first.')
      return
    }
    copyWithFeedback(text)
  }, [summaryText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your fuel records are processed only in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-56">
            <span>{settings.unit === 'mpg' ? 'Miles per gallon' : 'Kilometers per liter'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="kmpl">km/L</SelectItem>
            <SelectItem value="mpg">MPG</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-6">
          {fills.map((fill, idx) => (
            <div key={fill.id} className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end">
              <div className="flex h-11 items-center text-sm font-medium text-muted-foreground">
                #{idx + 1}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`odometer-${fill.id}`}>Odometer (km)</Label>
                <Input
                  id={`odometer-${fill.id}`}
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="e.g. 45230"
                  value={fill.odometer}
                  onChange={(e) => updateFill(fill.id, 'odometer', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`liters-${fill.id}`}>Liters</Label>
                <Input
                  id={`liters-${fill.id}`}
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="e.g. 38.5"
                  value={fill.liters}
                  onChange={(e) => updateFill(fill.id, 'liters', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeFill(fill.id)}
                disabled={fills.length === 1}
                aria-label={`Remove fill ${idx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={addFill}>
            <Plus className="mr-2 h-4 w-4" />
            Add fill
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
          Calculate
        </Button>
        {results.overall !== null && (
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copySummary}>
            <Copy className="mr-2 h-4 w-4" />
            Copy summary
          </Button>
        )}
      </div>

      {results.overall !== null && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-muted-foreground">Overall average</span>
              <span className="text-2xl font-bold">
                {formatNumber(formatValue(results.overall))} <span className="text-base font-normal text-muted-foreground">{unitLabel}</span>
              </span>
            </div>
            <div className="space-y-1.5">
              {results.perFill.map((v, i) => (
                <div key={i} className="flex items-center justify-between border-t pt-2 text-sm">
                  <span className="text-muted-foreground">Fill {i + 1}</span>
                  <span className="font-medium">
                    {formatNumber(formatValue(v))} {unitLabel}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
