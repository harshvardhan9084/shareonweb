'use client'

// Expense Allocator — splits a bill equally, by percentage, or by custom
// shares. All math happens locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { mode: 'equal' }

interface Person {
  id: number
  name: string
  share: string
}

export function ExpenseAllocatorTool() {
  const [settings, set] = useToolSettings('expense-allocator', DEFAULTS)
  const [total, setTotal] = useState('')
  const [people, setPeople] = useState<Person[]>([
    { id: 1, name: 'Person 1', share: '' },
    { id: 2, name: 'Person 2', share: '' },
  ])

  const addPerson = useCallback(() => {
    setPeople((prev) => [
      ...prev,
      { id: Date.now(), name: `Person ${prev.length + 1}`, share: '' },
    ])
  }, [])

  const removePerson = useCallback((id: number) => {
    setPeople((prev) => {
      if (prev.length <= 1) {
        toast.error('Keep at least one person.')
        return prev
      }
      return prev.filter((p) => p.id !== id)
    })
  }, [])

  const updatePerson = useCallback((id: number, field: 'name' | 'share', value: string) => {
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    )
  }, [])

  const totalNum = useMemo(() => {
    const n = parseFloat(total)
    return isNaN(n) ? 0 : n
  }, [total])

  const split = useMemo(() => {
    if (people.length === 0) return []
    if (totalNum === 0) return people.map(() => 0)

    if (settings.mode === 'equal') {
      return people.map(() => totalNum / people.length)
    }

    if (settings.mode === 'percentage') {
      const shares = people.map((p) => {
        const v = parseFloat(p.share)
        return isNaN(v) ? 0 : v
      })
      const sum = shares.reduce((a, b) => a + b, 0)
      if (sum === 0) return people.map(() => 0)
      return shares.map((s) => (totalNum * s) / sum)
    }

    // custom shares
    const shares = people.map((p) => {
      const v = parseFloat(p.share)
      return isNaN(v) ? 0 : v
    })
    const sum = shares.reduce((a, b) => a + b, 0)
    if (sum === 0) return people.map(() => 0)
    return shares.map((s) => (totalNum * s) / sum)
  }, [people, totalNum, settings.mode])

  const allocatedTotal = useMemo(() => {
    return split.reduce((a, b) => a + b, 0)
  }, [split])

  const matchesTotal = Math.abs(allocatedTotal - totalNum) < 0.001

  const buildSummary = useCallback(() => {
    const lines = people.map(
      (p, i) => `${p.name || `Person ${i + 1}`}: $${split[i].toFixed(2)}`
    )
    return [
      `Total: $${totalNum.toFixed(2)}`,
      `Split: ${settings.mode}`,
      ...lines,
      `Allocated: $${allocatedTotal.toFixed(2)}`,
    ].join('\n')
  }, [people, split, totalNum, allocatedTotal, settings.mode])

  const handleCopy = useCallback(() => {
    if (people.length === 0) {
      toast.error('Add at least one person first.')
      return
    }
    if (totalNum === 0) {
      toast.error('Enter a total greater than zero.')
      return
    }
    copyWithFeedback(buildSummary())
  }, [people.length, totalNum, buildSummary])

  const showShareInput = settings.mode !== 'equal'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total">Total bill amount</Label>
          <Input
            id="total"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mode">Split method</Label>
          <Select
            value={settings.mode}
            onValueChange={(v: string) => set({ mode: v })}
          >
            <SelectTrigger id="mode" className="min-h-11 w-full">
              <span className="capitalize">{settings.mode}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="equal">Equal</SelectItem>
              <SelectItem value="percentage">Percentage</SelectItem>
              <SelectItem value="custom">Custom shares</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>People</Label>
          <Button
            variant="outline"
            size="sm"
            onClick={addPerson}
            className="min-h-11"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add person
          </Button>
        </div>

        <div className="space-y-2">
          {people.map((p, i) => (
            <div key={p.id} className="flex items-center gap-2">
              <Input
                aria-label={`Person ${i + 1} name`}
                value={p.name}
                onChange={(e) => updatePerson(p.id, 'name', e.target.value)}
                placeholder={`Person ${i + 1}`}
                className="min-h-11 flex-1"
              />
              {showShareInput && (
                <Input
                  aria-label={`Person ${i + 1} ${settings.mode} share`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={p.share}
                  onChange={(e) => updatePerson(p.id, 'share', e.target.value)}
                  placeholder={settings.mode === 'percentage' ? '%' : '$'}
                  className="min-h-11 w-24 sm:w-28"
                />
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removePerson(p.id)}
                aria-label={`Remove ${p.name || `Person ${i + 1}`}`}
                className="min-h-11 min-w-11 shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {people.length > 0 && (
        <div className="rounded-md border bg-background p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-medium">Summary</h3>
            <span
              className={cn(
                'text-xs font-medium',
                matchesTotal ? 'text-green-600' : 'text-red-600'
              )}
            >
              {matchesTotal ? '✓ Total matches' : '⚠ Total mismatch'}
            </span>
          </div>
          <div className="space-y-1">
            {people.map((p, i) => (
              <div key={p.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {p.name || `Person ${i + 1}`}
                </span>
                <span className="font-medium">${split[i].toFixed(2)}</span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t pt-2 text-sm">
              <span className="font-medium">Allocated</span>
              <span className="font-medium">${allocatedTotal.toFixed(2)}</span>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleCopy}
            className="mt-3 min-h-11 w-full"
          >
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}
