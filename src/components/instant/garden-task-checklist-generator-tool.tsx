'use client'

// Garden Task Checklist — builds a monthly task checklist from season and garden type
// selections, with checkable tasks saved to localStorage and markdown/text export.
// All logic runs in this tab; nothing is sent to a server.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const SEASONS = ['spring', 'summer', 'fall', 'winter'] as const
type Season = (typeof SEASONS)[number]

const GARDEN_TYPES = ['vegetable', 'flower', 'herb'] as const
type GardenType = (typeof GARDEN_TYPES)[number]

const SEASON_LABELS: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
}

const TYPE_LABELS: Record<GardenType, string> = {
  vegetable: 'Vegetable',
  flower: 'Flower',
  herb: 'Herb',
}

const TASKS: Record<Season, Record<GardenType, { month: string; task: string }[]>> = {
  spring: {
    vegetable: [
      { month: 'March', task: 'Test soil pH and amend with compost' },
      { month: 'March', task: 'Start seeds indoors for warm-season crops' },
      { month: 'April', task: 'Harden off seedlings before transplanting' },
      { month: 'April', task: 'Plant cool-season crops like lettuce and peas' },
      { month: 'May', task: 'Transplant tomatoes, peppers, and squash' },
      { month: 'May', task: 'Fertilize with balanced organic fertilizer' },
      { month: 'May', task: 'Mulch around plants to retain moisture' },
    ],
    flower: [
      { month: 'March', task: 'Cut back dead perennials from last year' },
      { month: 'March', task: 'Divide overgrown perennial clumps' },
      { month: 'April', task: 'Plant hardy annuals like pansies and snapdragons' },
      { month: 'April', task: 'Add slow-release fertilizer to beds' },
      { month: 'May', task: 'Plant summer bulbs like dahlias and lilies' },
      { month: 'May', task: 'Stake tall perennials before they bloom' },
      { month: 'May', task: 'Deadhead early bloomers to encourage more flowers' },
    ],
    herb: [
      { month: 'March', task: 'Prune woody herbs like rosemary and lavender' },
      { month: 'March', task: 'Start tender herbs indoors from seed' },
      { month: 'April', task: 'Plant hardy herbs like parsley, chives, and thyme' },
      { month: 'April', task: 'Refresh potting soil in herb containers' },
      { month: 'May', task: 'Transplant basil, cilantro, and dill outdoors' },
      { month: 'May', task: 'Pinch back herbs to promote bushy growth' },
    ],
  },
  summer: {
    vegetable: [
      { month: 'June', task: 'Water deeply in the morning, 1 inch per week' },
      { month: 'June', task: 'Side-dress tomatoes and corn with compost' },
      { month: 'July', task: 'Harvest zucchini, beans, and early tomatoes' },
      { month: 'July', task: 'Sow fall crops like carrots and beets' },
      { month: 'August', task: 'Harvest main tomato and pepper crop' },
      { month: 'August', task: 'Keep weeds pulled to reduce competition' },
      { month: 'August', task: 'Check for pests and treat organically' },
    ],
    flower: [
      { month: 'June', task: 'Water flower beds deeply during dry spells' },
      { month: 'June', task: 'Deadhead spent blooms weekly' },
      { month: 'July', task: 'Fertilize containers with liquid feed' },
      { month: 'July', task: 'Cut back leggy annuals by one-third' },
      { month: 'August', task: 'Collect seeds from favorite annuals' },
      { month: 'August', task: 'Divide and replant irises if crowded' },
    ],
    herb: [
      { month: 'June', task: 'Harvest herbs in the morning for best flavor' },
      { month: 'June', task: 'Water consistently but avoid wet foliage' },
      { month: 'July', task: 'Trim flowers off basil to keep leaves growing' },
      { month: 'July', task: 'Dry excess herbs for winter use' },
      { month: 'August', task: 'Take cuttings from tender perennials' },
      { month: 'August', task: 'Fertilize container herbs lightly' },
    ],
  },
  fall: {
    vegetable: [
      { month: 'September', task: 'Harvest winter squash and pumpkins before frost' },
      { month: 'September', task: 'Plant garlic and shallots for next year' },
      { month: 'October', task: 'Clear spent plants and add to compost' },
      { month: 'October', task: 'Cover soil with mulch or cover crops' },
      { month: 'November', task: 'Test soil and add lime or sulfur if needed' },
      { month: 'November', task: 'Store root vegetables in a cool, dark place' },
    ],
    flower: [
      { month: 'September', task: 'Plant spring bulbs like tulips and daffodils' },
      { month: 'September', task: 'Divide peonies and replant shallowly' },
      { month: 'October', task: 'Cut back perennials after first frost' },
      { month: 'October', task: 'Mulch tender perennials for winter protection' },
      { month: 'November', task: 'Lift and store tender bulbs like dahlias' },
      { month: 'November', task: 'Clean and sharpen garden tools' },
    ],
    herb: [
      { month: 'September', task: 'Harvest and dry remaining herbs' },
      { month: 'September', task: 'Divide chives and replant' },
      { month: 'October', task: 'Move tender herbs like rosemary indoors' },
      { month: 'October', task: 'Cut back hardy herbs to 2 inches' },
      { month: 'November', task: 'Mulch herb beds for winter' },
      { month: 'November', task: 'Label remaining herbs before dormancy' },
    ],
  },
  winter: {
    vegetable: [
      { month: 'December', task: 'Plan next year\'s crop rotation' },
      { month: 'December', task: 'Order seeds for spring planting' },
      { month: 'January', task: 'Start onions and leeks indoors' },
      { month: 'January', task: 'Check stored vegetables for rot' },
      { month: 'February', task: 'Start peppers and eggplants indoors' },
      { month: 'February', task: 'Clean and repair garden tools' },
    ],
    flower: [
      { month: 'December', task: 'Order seeds for next year\'s garden' },
      { month: 'December', task: 'Make a garden map for spring planting' },
      { month: 'January', task: 'Check stored bulbs for mold or rot' },
      { month: 'January', task: 'Force bulbs indoors for early blooms' },
      { month: 'February', task: 'Start hardy annuals indoors' },
      { month: 'February', task: 'Prune dormant trees and shrubs' },
    ],
    herb: [
      { month: 'December', task: 'Bring potted herbs to a bright windowsill' },
      { month: 'December', task: 'Harvest herbs sparingly from indoor pots' },
      { month: 'January', task: 'Check indoor herbs for pests' },
      { month: 'January', task: 'Water less during low-light months' },
      { month: 'February', task: 'Start perennial herb seeds indoors' },
      { month: 'February', task: 'Plan herb garden layout for spring' },
    ],
  },
}

const DEFAULTS = {
  seasons: ['spring'] as Season[],
  gardenType: 'vegetable' as GardenType,
}

function ensureSeason(value: unknown): Season {
  return SEASONS.includes(value as Season) ? (value as Season) : 'spring'
}

function ensureType(value: unknown): GardenType {
  return GARDEN_TYPES.includes(value as GardenType) ? (value as GardenType) : 'vegetable'
}

const STORAGE_KEY = 'kontivo-garden-task-checklist-generator-v1'
const MAX_CHECKS = 200

/** Read the saved checks back: only boolean true entries survive, keys are
 *  capped in length and count, and anything structural drops the whole book
 *  back to null (an empty checklist). */
function loadStored(): Record<string, boolean> | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const checks: Record<string, boolean> = {}
    for (const [k, v] of Object.entries(parsed).slice(0, MAX_CHECKS)) {
      if (v !== true) continue
      if (k.length === 0 || k.length > 300) continue
      checks[k] = true
    }
    return checks
  } catch {
    return null
  }
}

export function GardenTaskChecklistGeneratorTool() {
  const [settings, set] = useToolSettings('garden-task-checklist-generator', DEFAULTS)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the first render
  // shows an unchecked list on both server and client, and saved checks land
  // a tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setChecked(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the check marks once the deferred load has landed; before that,
  // a save would echo the empty first render back down into storage. Only
  // true entries are written, which is also what loadStored accepts.
  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      const trues = Object.fromEntries(Object.entries(checked).filter(([, v]) => v))
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trues))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [checked, loaded])

  const toggleSeason = useCallback(
    (season: Season) => {
      const has = settings.seasons.includes(season)
      const next = has ? settings.seasons.filter((s) => s !== season) : [...settings.seasons, season]
      if (next.length === 0) {
        toast.error('Pick at least one season.')
        return
      }
      set({ seasons: next })
    },
    [settings.seasons, set],
  )

  const tasks = useMemo(() => {
    const merged = settings.seasons.flatMap((season) =>
      TASKS[season][settings.gardenType].map((t) => ({
        ...t,
        season,
        id: `${season}-${t.month}-${t.task}`,
      })),
    )
    const order = { March: 1, April: 2, May: 3, June: 4, July: 5, August: 6, September: 7, October: 8, November: 9, December: 10, January: 11, February: 12 }
    return [...merged].sort((a, b) => order[a.month] - order[b.month])
  }, [settings.seasons, settings.gardenType])

  const toggleTask = useCallback(
    (id: string) => {
      setChecked((prev) => ({ ...prev, [id]: !prev[id] }))
    },
    [],
  )

  const markdown = useMemo(() => {
    const typeLabel = TYPE_LABELS[settings.gardenType]
    const seasonLabel = settings.seasons.map((s) => SEASON_LABELS[s]).join(' + ')
    const lines = [`# ${typeLabel} Garden Checklist — ${seasonLabel}`, '']
    const byMonth = new Map<string, typeof tasks>()
    for (const t of tasks) {
      if (!byMonth.has(t.month)) byMonth.set(t.month, [])
      byMonth.get(t.month)!.push(t)
    }
    for (const [month, monthTasks] of byMonth) {
      lines.push(`## ${month}`, '')
      for (const t of monthTasks) {
        lines.push(`- [${checked[t.id] ? 'x' : ' '}] ${t.task}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }, [tasks, checked, settings])

  const printableText = useMemo(() => {
    const typeLabel = TYPE_LABELS[settings.gardenType]
    const seasonLabel = settings.seasons.map((s) => SEASON_LABELS[s]).join(' + ')
    const lines = [`${typeLabel} Garden Checklist — ${seasonLabel}`, '='.repeat(50), '']
    const byMonth = new Map<string, typeof tasks>()
    for (const t of tasks) {
      if (!byMonth.has(t.month)) byMonth.set(t.month, [])
      byMonth.get(t.month)!.push(t)
    }
    for (const [month, monthTasks] of byMonth) {
      lines.push(month, '-' .repeat(month.length), '')
      for (const t of monthTasks) {
        lines.push(`${checked[t.id] ? '[x]' : '[ ]'} ${t.task}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }, [tasks, checked, settings])

  const download = useCallback(
    (format: 'md' | 'txt') => {
      const text = format === 'md' ? markdown : printableText
      const ext = format === 'md' ? 'md' : 'txt'
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      downloadBlob(blob, `garden-checklist.${ext}`)
      toast.success(`${format === 'md' ? 'Markdown' : 'Text'} downloaded.`)
    },
    [markdown, printableText],
  )

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    setChecked({})
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* storage blocked; the in-memory clear still happens */
    }
    toast.success('All checks cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your checklist and progress stay on this device." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label>Season</Label>
            <div className="flex flex-wrap gap-2">
              {SEASONS.map((season) => (
                <Button
                  key={season}
                  type="button"
                  variant={settings.seasons.includes(season) ? 'default' : 'outline'}
                  className="min-h-11"
                  onClick={() => toggleSeason(season)}
                >
                  {SEASON_LABELS[season]}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="garden-type">Garden type</Label>
            <Select value={settings.gardenType} onValueChange={(v) => set({ gardenType: ensureType(v) })}>
              <SelectTrigger id="garden-type" className="min-h-11 w-full">
                <SelectValue placeholder="Pick a garden type" />
              </SelectTrigger>
              <SelectContent>
                {GARDEN_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      {tasks.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">Checklist</h2>
                {settings.seasons.map((s) => (
                  <Badge key={s} variant="secondary">
                    {SEASON_LABELS[s]}
                  </Badge>
                ))}
                <Badge>{TYPE_LABELS[settings.gardenType]}</Badge>
              </div>
              <span className="text-sm text-muted-foreground">
                {Object.values(checked).filter(Boolean).length} / {tasks.length} done
              </span>
            </div>
            <Separator />
            <div className="max-h-96 space-y-4 overflow-y-auto pr-2">
              {Array.from(new Set(tasks.map((t) => t.month))).map((month) => (
                <div key={month} className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground">{month}</h3>
                  {tasks.filter((t) => t.month === month).map((t) => (
                    <div key={t.id} className="flex items-start gap-3 rounded-md border p-3">
                      <Checkbox
                        id={t.id}
                        checked={!!checked[t.id]}
                        onCheckedChange={() => toggleTask(t.id)}
                        className="mt-0.5 h-5 w-5"
                      />
                      <label
                        htmlFor={t.id}
                        className={`text-sm leading-relaxed ${checked[t.id] ? 'text-muted-foreground line-through' : ''}`}
                      >
                        {t.task}
                      </label>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <Separator />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(markdown)}>
                Copy Markdown
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => download('md')}>
                Download .md
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => download('txt')}>
                Download .txt
              </Button>
              <TwoStepClear
                question="Clear all checked tasks?"
                onErase={clearAll}
                confirmLabel="Clear"
                keepLabel="Cancel"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}