'use client'

// Caffeine Tracker — tracks caffeine intake and estimates remaining caffeine in the
// body using a standard 5-hour half-life. All computation happens in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Coffee, Plus, Trash2, Clock, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Drink {
  id: string
  name: string
  caffeineMg: number
  time: string // HH:MM
}

const HALF_LIFE_HOURS = 5
const NEGLIGIBLE_MG = 5

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function currentMinutes(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

function minutesToLabel(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h <= 0) return `${m} min`
  if (m === 0) return `${h} hr`
  return `${h} hr ${m} min`
}

export function CaffeineHalfLifeTool() {
  const [settings, setSettings] = useToolSettings('caffeine-half-life', {
    drinks: [] as Drink[],
  })

  const [name, setName] = useState('')
  const [caffeineMg, setCaffeineMg] = useState('')
  const [time, setTime] = useState('')
  const [drinks, setDrinks] = useState<Drink[]>(settings.drinks)

  const addDrink = useCallback(() => {
    const mg = Number(caffeineMg)
    if (!name.trim() || !time || !mg || mg <= 0) {
      toast.error('Enter a drink name, time, and a positive caffeine amount.')
      return
    }
    if (mg > 5000) {
      toast.error('Caffeine amount looks too high. Max 5000 mg.')
      return
    }
    const newDrink: Drink = {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 50),
      caffeineMg: mg,
      time,
    }
    const updated = [...drinks, newDrink]
    setDrinks(updated)
    setSettings({ drinks: updated })
    setName('')
    setCaffeineMg('')
    setTime('')
    toast.success('Drink added.')
  }, [name, caffeineMg, time, drinks, settings])

  const removeDrink = useCallback((id: string) => {
    const updated = drinks.filter(d => d.id !== id)
    setDrinks(updated)
    setSettings({ drinks: updated })
  }, [drinks, settings])

  const { totalCaffeine, remainingCaffeine, percentRemaining, timeToNegligible } = useMemo(() => {
    const now = currentMinutes()
    let total = 0
    let remaining = 0

    for (const drink of drinks) {
      const drinkMinutes = parseTimeToMinutes(drink.time)
      const elapsed = Math.max(0, now - drinkMinutes) / 60 // hours
      const current = drink.caffeineMg * Math.pow(0.5, elapsed / HALF_LIFE_HOURS)
      total += drink.caffeineMg
      remaining += current
    }

    const percent = total > 0 ? Math.min(100, (remaining / total) * 100) : 0

    // Time until remaining is negligible
    let timeToNeg = null as number | null
    if (remaining > NEGLIGIBLE_MG) {
      const ratio = remaining / NEGLIGIBLE_MG
      const hours = HALF_LIFE_HOURS * Math.log2(ratio)
      timeToNeg = hours * 60
    }

    return { totalCaffeine: total, remainingCaffeine: remaining, percentRemaining: percent, timeToNegligible: timeToNeg }
  }, [drinks])

  const downloadResults = useCallback(() => {
    const lines = [
      'Caffeine Tracker Results',
      `Generated: ${todayYMD()} ${new Date().toLocaleTimeString()}`,
      '',
      `Total caffeine consumed: ${totalCaffeine.toFixed(0)} mg`,
      `Current caffeine in body: ${remainingCaffeine.toFixed(1)} mg`,
      `Percent remaining: ${percentRemaining.toFixed(1)}%`,
      `Estimated time to negligible (<${NEGLIGIBLE_MG} mg): ${timeToNegligible ? minutesToLabel(timeToNegligible) : 'Already negligible'}`,
      '',
      'Drinks:',
      ...drinks.map(d => `- ${d.name}: ${d.caffeineMg} mg at ${d.time}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('caffeine-tracker-results.txt'))
    toast.success('Results downloaded.')
  }, [totalCaffeine, remainingCaffeine, percentRemaining, timeToNegligible, drinks])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs on this device. Your drink entries stay in your browser." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Coffee className="h-5 w-5" />
            Add a drink
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="drink-name">Drink</Label>
              <Input
                id="drink-name"
                placeholder="e.g. Espresso"
                value={name}
                onChange={e => setName(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="caffeine-mg">Caffeine (mg)</Label>
              <Input
                id="caffeine-mg"
                type="number"
                min="1"
                max="5000"
                placeholder="95"
                value={caffeineMg}
                onChange={e => setCaffeineMg(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="drink-time">Time</Label>
              <Input
                id="drink-time"
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
          <Button onClick={addDrink} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add drink
          </Button>
        </CardContent>
      </Card>

      {drinks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-5 w-5" />
              Your drinks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {drinks.map(drink => (
              <div key={drink.id} className="flex items-center gap-2 rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{drink.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {drink.caffeineMg} mg at {drink.time}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => removeDrink(drink.id)}
                  aria-label={`Remove ${drink.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {drinks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coffee className="h-5 w-5" />
              Current caffeine in body
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Total consumed</p>
                <p className="text-2xl font-bold">{totalCaffeine.toFixed(0)} mg</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Remaining now</p>
                <p className="text-2xl font-bold">{remainingCaffeine.toFixed(1)} mg</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Time to negligible</p>
                <p className="text-2xl font-bold">
                  {timeToNegligible ? minutesToLabel(timeToNegligible) : 'Now'}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Remaining</span>
                <span>{percentRemaining.toFixed(1)}% of total</span>
              </div>
              <Progress value={percentRemaining} className="h-3" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(
                  `Caffeine in body: ${remainingCaffeine.toFixed(1)} mg (${percentRemaining.toFixed(1)}% of ${totalCaffeine.toFixed(0)} mg consumed)`
                )}
              >
                Copy summary
              </Button>
              <Button variant="outline" className="min-h-11" onClick={downloadResults}>
                <Download className="mr-2 h-4 w-4" />
                Download results
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {drinks.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Add a drink above to see how much caffeine is still in your system.
        </p>
      )}
    </div>
  )
}
