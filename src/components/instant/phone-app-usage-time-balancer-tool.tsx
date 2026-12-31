'use client'

// App Time Balancer — categorizes screen time minutes per app into social,
// productivity and games, shows a stacked bar and suggests rebalance targets.
// All math happens in this tab with plain browser APIs; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { socialTarget: 20, productivityTarget: 60, gamesTarget: 20 }

const CATEGORIES = ['social', 'productivity', 'games'] as const
const CATEGORY_LABELS: Record<string, string> = {
  social: 'Social',
  productivity: 'Productivity',
  games: 'Games'
}

const DEFAULT_APPS = [
  { name: 'Instagram', minutes: 45, category: 'social' as const },
  { name: 'YouTube', minutes: 30, category: 'social' as const },
  { name: 'Notion', minutes: 60, category: 'productivity' as const },
  { name: 'Candy Crush', minutes: 25, category: 'games' as const }
]

interface AppEntry {
  name: string
  minutes: number
  category: 'social' | 'productivity' | 'games'
}

function parseMinutes(value: string): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function PhoneAppUsageTimeBalancerTool() {
  const [apps, setApps] = useState<AppEntry[]>(DEFAULT_APPS)
  const [settings, set] = useToolSettings('phone-app-usage-time-balancer', DEFAULTS)

  const totalMinutes = useMemo(() => apps.reduce((sum, a) => sum + a.minutes, 0), [apps])

  const categoryTotals = useMemo(() => {
    const totals = { social: 0, productivity: 0, games: 0 }
    for (const app of apps) {
      totals[app.category] += app.minutes
    }
    return totals
  }, [apps])

  const targets = useMemo(() => {
    const targetMinutes = {
      social: (totalMinutes * settings.socialTarget) / 100,
      productivity: (totalMinutes * settings.productivityTarget) / 100,
      games: (totalMinutes * settings.gamesTarget) / 100
    }
    return {
      social: Math.round(targetMinutes.social),
      productivity: Math.round(targetMinutes.productivity),
      games: Math.round(targetMinutes.games)
    }
  }, [totalMinutes, settings])

  const updateApp = useCallback((index: number, patch: Partial<AppEntry>) => {
    setApps(prev => prev.map((app, i) => (i === index ? { ...app, ...patch } : app)))
  }, [])

  const addApp = useCallback(() => {
    setApps(prev => [...prev, { name: '', minutes: 0, category: 'social' }])
  }, [])

  const removeApp = useCallback((index: number) => {
    setApps(prev => prev.filter((_, i) => i !== index))
  }, [])

  const handleClear = useCallback(() => {
    setApps([])
    set({ socialTarget: 20, productivityTarget: 60, gamesTarget: 20 })
  }, [set])

  const handleDownload = useCallback(() => {
    if (apps.length === 0) {
      toast.error('Add at least one app first.')
      return
    }
    if (apps.some(app => app.name.trim() === '')) {
      toast.error('Give every app a name before downloading.')
      return
    }
    const sanitize = (value: string) => value.replace(/,/g, ' ').replace(/\n/g, ' ')
    const header = 'App,Category,Minutes,Suggested Target Minutes\n'
    const rows = apps.map(app => {
      const target = targets[app.category]
      return `${sanitize(app.name) || 'Unnamed'},${CATEGORY_LABELS[app.category]},${app.minutes},${target}`
    }).join('\n')
    const csv = header + rows
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'app-time-balance.csv')
  }, [apps, targets])

  const barSegments = useMemo(() => {
    if (totalMinutes === 0) return []
    return CATEGORIES.map(cat => ({
      category: cat,
      width: (categoryTotals[cat] / totalMinutes) * 100,
      color: cat === 'social' ? 'bg-rose-500' : cat === 'productivity' ? 'bg-emerald-500' : 'bg-indigo-500'
    }))
  }, [categoryTotals, totalMinutes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your screen time data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="total">Total screen time</Label>
        <Input id="total" value={totalMinutes} readOnly className="min-h-11 bg-muted" />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Apps</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addApp}>Add app</Button>
        </div>
        {apps.length === 0 && (
          <p className="text-sm text-muted-foreground">No apps yet. Add one to start balancing.</p>
        )}
        {apps.map((app, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center">
            <div className="flex-1 space-y-1">
              <Label htmlFor={`app-name-${index}`} className="text-xs">App name</Label>
              <Input
                id={`app-name-${index}`}
                value={app.name}
                onChange={e => updateApp(index, { name: e.target.value })}
                placeholder="e.g. Instagram"
                className="min-h-11"
              />
            </div>
            <div className="w-full space-y-1 sm:w-28">
              <Label htmlFor={`app-minutes-${index}`} className="text-xs">Minutes</Label>
              <Input
                id={`app-minutes-${index}`}
                type="number"
                min={0}
                value={app.minutes}
                onChange={e => updateApp(index, { minutes: parseMinutes(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="w-full space-y-1 sm:w-40">
              <Label htmlFor={`app-category-${index}`} className="text-xs">Category</Label>
              <Select value={app.category} onValueChange={(value: string) => updateApp(index, { category: value as AppEntry['category'] })}>
                <SelectTrigger id={`app-category-${index}`} className="min-h-11">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{CATEGORY_LABELS[cat]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeApp(index)} aria-label={`Remove ${app.name || 'app'}`}>
              ✕
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label>Current distribution</Label>
        <div className="flex h-6 w-full overflow-hidden rounded-md border">
          {barSegments.map(seg => (
            <div
              key={seg.category}
              className={`${seg.color} h-full`}
              style={{ width: `${seg.width}%` }}
              title={`${CATEGORY_LABELS[seg.category]}: ${categoryTotals[seg.category]} min`}
            />
          ))}
          {barSegments.length === 0 && <div className="h-full w-full bg-muted" />}
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          {CATEGORIES.map(cat => (
            <div key={cat} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-sm ${cat === 'social' ? 'bg-rose-500' : cat === 'productivity' ? 'bg-emerald-500' : 'bg-indigo-500'}`} />
              <span>{CATEGORY_LABELS[cat]}: {categoryTotals[cat]} min</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Target split (%)</Label>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map(cat => (
            <div key={cat} className="space-y-1">
              <Label htmlFor={`target-${cat}`} className="text-xs">{CATEGORY_LABELS[cat]}</Label>
              <Input
                id={`target-${cat}`}
                type="number"
                min={0}
                max={100}
                value={settings[`${cat}Target`]}
                onChange={e => set({ [`${cat}Target`]: parseMinutes(e.target.value) })}
                className="min-h-11"
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Suggested targets: Social {targets.social} min · Productivity {targets.productivity} min · Games {targets.games} min</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleDownload} disabled={apps.length === 0} className="min-h-11 flex-1">
          Download CSV
        </Button>
        <TwoStepClear
          question="Clear all apps and reset targets?"
          onErase={handleClear}
        />
      </div>
    </div>
  )
}
