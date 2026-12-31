'use client'

// Maintenance Request Sorter — sorts and categorizes maintenance request
// descriptions by urgency and type using simple keyword rules. All logic
// runs on-device; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { detailLevel: 'full' }

interface RequestItem {
  id: number
  original: string
  category: string
  priority: string
}

const CATEGORY_RULES: Array<{ name: string; keywords: string[] }> = [
  { name: 'Plumbing', keywords: ['leak', 'pipe', 'toilet', 'sink', 'drain', 'faucet', 'water', 'plumbing', 'dripping', 'clogged', 'burst'] },
  { name: 'Electrical', keywords: ['electrical', 'outlet', 'wiring', 'breaker', 'fuse', 'short circuit', 'spark', 'flicker', 'socket', 'panel', 'voltage'] },
  { name: 'HVAC', keywords: ['hvac', 'heating', 'cooling', 'ac ', 'air conditioner', 'furnace', 'thermostat', 'vent', 'filter', 'humidity', 'boiler'] },
  { name: 'Appliance', keywords: ['refrigerator', 'fridge', 'oven', 'stove', 'dishwasher', 'washer', 'dryer', 'microwave', 'appliance', 'freezer', 'toaster', 'kettle'] },
  { name: 'Structural', keywords: ['wall', 'ceiling', 'floor', 'roof', 'door', 'window', 'crack', 'hole', 'paint', 'drywall', 'foundation', 'stair'] },
  { name: 'Safety', keywords: ['smoke', 'carbon monoxide', 'fire', 'alarm', 'lock', 'security', 'hazard', 'emergency', 'unsafe', 'exposed', 'broken glass'] },
  { name: 'Pest', keywords: ['pest', 'bug', 'rodent', 'mouse', 'rat', 'roach', 'termite', 'ant', 'wasp', 'infestation'] },
  { name: 'Grounds', keywords: ['lawn', 'grass', 'snow', 'ice', 'landscaping', 'trash', 'litter', 'leaf', 'garden', 'sidewalk', 'parking lot'] },
  { name: 'General', keywords: ['general', 'other', 'misc', 'repair', 'fix', 'issue', 'problem', 'broken', 'not working', 'needs attention'] },
]

const PRIORITY_RULES: Array<{ level: string; score: number; keywords: string[] }> = [
  { level: 'High', score: 3, keywords: ['emergency', 'urgent', 'flood', 'leak', 'fire', 'smoke', 'carbon monoxide', 'spark', 'no power', 'no water', 'gas', 'unsafe', 'hazard', 'burst', 'sewage'] },
  { level: 'Medium', score: 2, keywords: ['not working', 'broken', 'crack', 'clogged', 'leaking', 'flickering', 'loud', 'noisy', 'slow', 'intermittent', 'damaged'] },
  { level: 'Low', score: 1, keywords: ['cosmetic', 'minor', 'paint', 'touch up', 'clean', 'replace filter', 'routine', 'scheduled', 'aesthetic', 'cracked tile'] },
]

function categorize(text: string): string {
  const lower = text.toLowerCase()
  let bestCategory = 'General'
  let bestScore = 0
  for (const rule of CATEGORY_RULES) {
    let score = 0
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) score++
    }
    if (score > bestScore) {
      bestScore = score
      bestCategory = rule.name
    }
  }
  return bestCategory
}

function prioritize(text: string): string {
  const lower = text.toLowerCase()
  let totalScore = 0
  for (const rule of PRIORITY_RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) totalScore += rule.score
    }
  }
  if (totalScore >= 3) return 'High'
  if (totalScore >= 2) return 'Medium'
  return 'Low'
}

const PRIORITY_ORDER: Record<string, number> = { High: 0, Medium: 1, Low: 2 }

export function MaintenanceRequestSorterTool() {
  const [input, setInput] = useState('')
  const [requests, setRequests] = useState<RequestItem[]>([])
  const [settings, set] = useToolSettings('maintenance-request-sorter', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split(/\n+/).map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste at least one request description first.')
      return
    }
    const items: RequestItem[] = lines.map((line, i) => ({
      id: i + 1,
      original: line,
      category: categorize(line),
      priority: prioritize(line),
    }))
    items.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
    setRequests(items)
    toast.success(`Sorted ${items.length} request${items.length === 1 ? '' : 's'}.`)
  }, [input])

  const summary = useMemo(() => {
    if (requests.length === 0) return ''
    const counts = requests.reduce<Record<string, number>>((acc, r) => {
      acc[r.priority] = (acc[r.priority] || 0) + 1
      return acc
    }, {})
    const parts = [`${requests.length} request${requests.length === 1 ? '' : 's'}`]
    if (counts.High) parts.push(`${counts.High} high`)
    if (counts.Medium) parts.push(`${counts.Medium} medium`)
    if (counts.Low) parts.push(`${counts.Low} low`)
    return `${parts.join(', ')} urgency`
  }, [requests])

  const copySummary = useCallback(() => {
    if (!summary) {
      toast.error('Sort requests first.')
      return
    }
    copyWithFeedback(summary)
  }, [summary])

  const downloadResult = useCallback(() => {
    if (requests.length === 0) {
      toast.error('Sort requests first.')
      return
    }
    const header = 'Priority\tCategory\tRequest'
    const rows = requests.map((r) => `${r.priority}\t${r.category}\t${r.original}`)
    const blob = new Blob([header + '\n' + rows.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'maintenance-requests.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [requests])

  const files = useMemo(() => {
    if (requests.length === 0) return []
    const header = 'Priority\tCategory\tRequest'
    const rows = requests.map((r) => `${r.priority}\t${r.category}\t${r.original}`)
    const blob = new Blob([header + '\n' + rows.join('\n')], { type: 'text/plain;charset=utf-8' })
    return [{ name: 'maintenance-requests.txt', blob }]
  }, [requests])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All sorting happens in this tab. Your request descriptions never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="requests-input">Request descriptions (one per line)</Label>
        <Textarea
          id="requests-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Kitchen sink is leaking under the cabinet&#10;Smoke alarm beeping in hallway&#10;Paint chipping near the front door"
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Sort &amp; Categorize</Button>
        <TwoStepClear
          question="Clear all input and results?"
          onErase={() => {
            setInput('')
            setRequests([])
          }}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="detail-select">Output detail</Label>
        <Select
          value={settings.detailLevel}
          onValueChange={(v) => set({ detailLevel: v })}
        >
          <SelectTrigger id="detail-select" className="w-full sm:w-48 min-h-11">
            <span>{settings.detailLevel === 'full' ? 'Full list' : 'Summary only'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="full">Full list</SelectItem>
            <SelectItem value="summary">Summary only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {summary && settings.detailLevel === 'summary' && (
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm font-medium">{summary}</p>
        </div>
      )}

      {requests.length > 0 && settings.detailLevel === 'full' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{summary}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>Copy summary</Button>
              <DownloadAllButton files={files} archiveName="maintenance-requests.zip" />
            </div>
          </div>
          <ul className="space-y-2">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words text-sm">{r.original}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="secondary">{r.category}</Badge>
                  <Badge className={r.priority === 'High' ? 'bg-red-500 text-white' : r.priority === 'Medium' ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'}>{r.priority}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}