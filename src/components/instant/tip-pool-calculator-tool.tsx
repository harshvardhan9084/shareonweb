'use client'

// Tip Pool Splitter — splits a pooled tip amount among staff by hours or points,
// rounds to the penny, and shows the leftover remainder. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { total: '', members: [{ name: '', weight: '' }] }

type Member = { name: string; weight: string }

export function TipPoolCalculatorTool() {
  const [settings, set] = useToolSettings('tip-pool-calculator', DEFAULTS)
  const [result, setResult] = useState<{ name: string; amount: number }[] | null>(null)
  const [leftover, setLeftover] = useState(0)

  const total = parseFloat(settings.total) || 0

  const weights = useMemo(() => {
    return settings.members.map((m) => {
      const w = parseFloat(m.weight) || 0
      return { name: m.name.trim(), weight: w }
    })
  }, [settings.members])

  const totalWeight = useMemo(() => weights.reduce((s, m) => s + m.weight, 0), [weights])

  const run = useCallback(() => {
    if (!settings.total.trim()) {
      toast.error('Enter the total tip pool first.')
      return
    }
    if (total <= 0) {
      toast.error('Total tip pool must be greater than zero.')
      return
    }
    const valid = weights.filter((m) => m.name && m.weight > 0)
    if (valid.length === 0) {
      toast.error('Add at least one staff member with a name and hours/points.')
      return
    }
    const validWeight = valid.reduce((s, m) => s + m.weight, 0)
    if (validWeight <= 0) {
      toast.error('Total hours/points must be greater than zero.')
      return
    }
    const shares = valid.map((m) => ({
      name: m.name,
      amount: (total * m.weight) / validWeight,
    }))
    const rounded = shares.map((s) => ({ ...s, amount: Math.floor(s.amount * 100) / 100 }))
    const sumRounded = rounded.reduce((s, r) => s + r.amount, 0)
    const leftover = Math.round((total - sumRounded) * 100) / 100
    setResult(rounded)
    setLeftover(leftover)
  }, [settings.total, weights, total])

  useRunShortcut(run)

  const addMember = useCallback(() => {
    set({ members: [...settings.members, { name: '', weight: '' }] })
  }, [settings.members, set])

  const updateMember = useCallback(
    (index: number, field: keyof Member, value: string) => {
      const members = settings.members.map((m, i) => (i === index ? { ...m, [field]: value } : m))
      set({ members })
      setResult(null)
    },
    [settings.members, set]
  )

  const removeMember = useCallback(
    (index: number) => {
      if (settings.members.length === 1) {
        toast.error('At least one staff member is required.')
        return
      }
      const members = settings.members.filter((_, i) => i !== index)
      set({ members })
      setResult(null)
    },
    [settings.members, set]
  )

  const copyResults = useCallback(async () => {
    if (!result) return
    const lines = result.map((r) => `${r.name}: $${r.amount.toFixed(2)}`)
    lines.push(`Leftover remainder: $${leftover.toFixed(2)}`)
    await copyWithFeedback(lines.join('\n'))
  }, [result, leftover])

  const downloadFiles = useMemo(() => {
    if (!result) return []
    const lines = result.map((r) => `${r.name}: $${r.amount.toFixed(2)}`)
    lines.push(`Leftover remainder: $${leftover.toFixed(2)}`)
    return [{ name: 'tip-pool-breakdown.txt', blob: new Blob([lines.join('\n')], { type: 'text/plain' }) }]
  }, [result, leftover])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All tip math happens in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="tip-total">Total pooled tips ($)</Label>
        <Input
          id="tip-total"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={settings.total}
          onChange={(e) => {
            set({ total: e.target.value })
            setResult(null)
          }}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Staff members</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addMember}>
            <Plus className="mr-2 h-4 w-4" /> Add member
          </Button>
        </div>
        {settings.members.map((member, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <Label htmlFor={`member-name-${index}`}>Name</Label>
              <Input
                id={`member-name-${index}`}
                value={member.name}
                onChange={(e) => updateMember(index, 'name', e.target.value)}
                placeholder="Server name"
                className="min-h-11"
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor={`member-weight-${index}`}>Hours / points</Label>
              <Input
                id={`member-weight-${index}`}
                type="number"
                min="0"
                step="0.5"
                value={member.weight}
                onChange={(e) => updateMember(index, 'weight', e.target.value)}
                placeholder="0"
                className="min-h-11"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeMember(index)}
              aria-label={`Remove ${member.name || 'member'}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Split tips
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="rounded-md border p-3">
            <div className="space-y-2">
              {result.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span className="tabular-nums">${r.amount.toFixed(2)}</span>
                </div>
              ))}
              <div className="border-t pt-2 text-sm text-muted-foreground">
                Leftover remainder: <span className="font-medium tabular-nums">${leftover.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={copyResults}>
              Copy breakdown
            </Button>
            <DownloadAllButton files={downloadFiles} archiveName="tip-pool.txt" />
          </div>
        </div>
      )}
    </div>
  )
}
