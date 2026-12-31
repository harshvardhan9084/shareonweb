'use client'

// Bill Splitter — split a bill by items, shares, or percentages.
// Everything is computed locally with plain browser APIs; no data ever leaves
// this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  mode: 'even',
  people: 2,
  percentage: 50,
  round: false,
}

export function SplitBillTool() {
  const [settings, set] = useToolSettings('split-bill', DEFAULTS)
  const [total, setTotal] = useState('')
  const [names, setNames] = useState<string[]>(['Person 1', 'Person 2'])

  const numericTotal = useMemo(() => {
    const n = parseFloat(total)
    return isNaN(n) || n < 0 ? 0 : n
  }, [total])

  const updateNames = useCallback((index: number, value: string) => {
    setNames(prev => prev.map((n, i) => i === index ? value : n))
  }, [])

  const addPerson = useCallback(() => {
    setNames(prev => [...prev, `Person ${prev.length + 1}`])
    set({ people: settings.people + 1 })
  }, [settings.people, set])

  const removePerson = useCallback(() => {
    if (names.length <= 1) return
    setNames(prev => prev.slice(0, -1))
    set({ people: Math.max(1, settings.people - 1) })
  }, [names.length, settings.people, set])

  const amounts = useMemo(() => {
    if (numericTotal <= 0 || names.length === 0) return []
    if (settings.mode === 'even') {
      const each = numericTotal / names.length
      return names.map((name, i) => ({
        name,
        amount: settings.round ? Math.round(each) : Math.round(each * 100) / 100,
      }))
    }
    if (settings.mode === 'share') {
      const share = numericTotal / settings.people
      return names.map((name, i) => ({
        name,
        amount: settings.round ? Math.round(share) : Math.round(share * 100) / 100,
      }))
    }
    // percentage mode
    const amount = numericTotal * (settings.percentage / 100)
    return names.map((name, i) => ({
      name,
      amount: settings.round ? Math.round(amount) : Math.round(amount * 100) / 100,
    }))
  }, [numericTotal, names, settings.mode, settings.people, settings.percentage, settings.round])

  const buildBreakdown = useCallback(() => {
    if (numericTotal <= 0) {
      toast.error('Enter a bill total first.')
      return ''
    }
    const lines = [`Bill Split — ${new Date().toLocaleDateString()}`, `Total: $${numericTotal.toFixed(2)}`, '']
    amounts.forEach(({ name, amount }) => {
      lines.push(`${name}: $${amount.toFixed(2)}`)
    })
    return lines.join('\n')
  }, [numericTotal, amounts])

  const handleCopy = useCallback(() => {
    const text = buildBreakdown()
    if (text) copyWithFeedback(text)
  }, [buildBreakdown])

  const handleDownload = useCallback(() => {
    const text = buildBreakdown()
    if (!text) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'bill-split.txt')
    toast.success('Breakdown downloaded.')
  }, [buildBreakdown])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="bill-total">Bill total</Label>
        <Input
          id="bill-total"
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
        <Label htmlFor="split-mode">Split mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="split-mode" className="min-h-11 w-full">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="even">Evenly</SelectItem>
            <SelectItem value="share">By share</SelectItem>
            <SelectItem value="percentage">By percentage</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'share' && (
        <div className="space-y-2">
          <Label htmlFor="share-count">Number of shares</Label>
          <Input
            id="share-count"
            type="number"
            min="1"
            value={settings.people}
            onChange={(e) => set({ people: Math.max(1, parseInt(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      )}

      {settings.mode === 'percentage' && (
        <div className="space-y-2">
          <Label htmlFor="split-percentage">Percentage per person</Label>
          <Input
            id="split-percentage"
            type="number"
            min="0"
            max="100"
            value={settings.percentage}
            onChange={(e) => set({ percentage: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
            className="min-h-11"
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="round-switch">Round to whole dollars</Label>
        <Switch
          id="round-switch"
          checked={settings.round}
          onCheckedChange={(v) => set({ round: v })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>People</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={addPerson}>
              + Add
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={removePerson}>
              − Remove
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          {names.map((name, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                aria-label={`Person ${i + 1} name`}
                value={name}
                onChange={(e) => updateNames(i, e.target.value)}
                className="min-h-11 flex-1"
              />
              <span className="w-20 text-right text-sm text-muted-foreground">
                ${amounts[i]?.amount.toFixed(2) ?? '0.00'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="min-h-11 flex-1" onClick={handleCopy}>
          Copy breakdown
        </Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
          Download .txt
        </Button>
      </div>

      <TwoStepClear
        question="Clear the bill splitter?"
        onErase={() => {
          setTotal('')
          setNames(['Person 1', 'Person 2'])
          set({ people: 2, percentage: 50, mode: 'even', round: false })
        }}
      />
    </div>
  )
}