'use client'

// Decision Matrix — score options against weighted criteria and see the ranked winner.
// Everything runs on this device; no data leaves the browser.

import { useCallback, useState } from 'react'
import { Plus, Trash2, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DecisionMatrixTool() {
  const settings = useToolSettings('sow-decision-matrix-settings-v1', { criteria: [{ id: 'c1', name: 'Cost', weight: 5 }], options: [{ id: 'o1', name: 'Option A' }, { id: 'o2', name: 'Option B' }] })

  const [criteria, setCriteria] = useState(settings.criteria)
  const [options, setOptions] = useState(settings.options)
  const [scores, setScores] = useState<Record<string, Record<string, number>>>({})

  const setCriterion = useCallback((id: string, field: 'name' | 'weight', value: string) => {
    setCriteria(prev => prev.map(c => c.id === id ? { ...c, [field]: field === 'weight' ? Math.max(0, Math.min(10, Number(value) || 0)) : value } : c))
  }, [])

  const addCriterion = useCallback(() => {
    setCriteria(prev => [...prev, { id: `c${Date.now()}`, name: 'New criterion', weight: 1 }])
  }, [])

  const removeCriterion = useCallback((id: string) => {
    setCriteria(prev => prev.filter(c => c.id !== id))
    setScores(prev => {
      const next = { ...prev }
      Object.keys(next).forEach(o => { delete next[o][id] })
      return next
    })
  }, [])

  const setOption = useCallback((id: string, name: string) => {
    setOptions(prev => prev.map(o => o.id === id ? { ...o, name } : o))
  }, [])

  const addOption = useCallback(() => {
    setOptions(prev => [...prev, { id: `o${Date.now()}`, name: `Option ${prev.length + 1}` }])
  }, [])

  const removeOption = useCallback((id: string) => {
    setOptions(prev => prev.filter(o => o.id !== id))
    setScores(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  const setScore = useCallback((optionId: string, criterionId: string, value: string) => {
    const num = Number(value)
    if (value === '' || Number.isNaN(num)) {
      setScores(prev => ({
        ...prev,
        [optionId]: { ...(prev[optionId] || {}), [criterionId]: 0 }
      }))
      return
    }
    if (num < 0 || num > 10) {
      toast.error('Score must be between 0 and 10.')
      return
    }
    setScores(prev => ({
      ...prev,
      [optionId]: { ...(prev[optionId] || {}), [criterionId]: num }
    }))
  }, [])

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0)

  const ranked = options.map(o => {
    const total = criteria.reduce((sum, c) => sum + (scores[o.id]?.[c.id] || 0) * c.weight, 0)
    return { option: o, total: totalWeight > 0 ? total / totalWeight : 0 }
  }).sort((a, b) => b.total - a.total)

  const downloadCsv = useCallback(() => {
    if (options.length === 0) {
      toast.error('Add at least one option first.')
      return
    }
    if (criteria.length === 0) {
      toast.error('Add at least one criterion first.')
      return
    }
    const header = ['Option', ...criteria.map(c => `${c.name} (w${c.weight})`), 'Total']
    const rows = options.map(o => {
      const total = criteria.reduce((sum, c) => sum + (scores[o.id]?.[c.id] || 0) * c.weight, 0)
      return [o.name, ...criteria.map(c => String(scores[o.id]?.[c.id] || 0)), (totalWeight > 0 ? total / totalWeight : 0).toFixed(2)]
    })
    const csv = [header, ...rows].map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), safeFilename('decision-matrix.csv'))
  }, [criteria, options, scores, totalWeight])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Criteria & weights</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addCriterion}>
            <Plus className="mr-1 h-4 w-4" /> Add criterion
          </Button>
        </div>
        {criteria.map(c => (
          <div key={c.id} className="flex items-center gap-2">
            <Input
              value={c.name}
              onChange={e => setCriterion(c.id, 'name', e.target.value)}
              className="min-h-11 flex-1"
              aria-label={`Criterion name ${c.name}`}
            />
            <Input
              type="number"
              min="0"
              max="10"
              value={c.weight}
              onChange={e => setCriterion(c.id, 'weight', e.target.value)}
              className="min-h-11 w-20"
              aria-label={`Weight for ${c.name}`}
            />
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeCriterion(c.id)} aria-label={`Remove ${c.name}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Options</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addOption}>
            <Plus className="mr-1 h-4 w-4" /> Add option
          </Button>
        </div>
        {options.map(o => (
          <div key={o.id} className="space-y-2 rounded-md border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={o.name}
                onChange={e => setOption(o.id, e.target.value)}
                className="min-h-11 flex-1"
                aria-label={`Option name ${o.name}`}
              />
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeOption(o.id)} aria-label={`Remove ${o.name}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {criteria.map(c => (
                <div key={c.id} className="space-y-1">
                  <Label htmlFor={`${o.id}-${c.id}`} className="text-xs text-muted-foreground">{c.name}</Label>
                  <Input
                    id={`${o.id}-${c.id}`}
                    type="number"
                    min="0"
                    max="10"
                    value={scores[o.id]?.[c.id] ?? ''}
                    onChange={e => setScore(o.id, c.id, e.target.value)}
                    placeholder="0–10"
                    className="min-h-11"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {options.length > 0 && criteria.length > 0 && (
        <div className="space-y-2">
          <Label className="text-base font-semibold">Ranking</Label>
          <div className="space-y-2">
            {ranked.map((r, i) => (
              <div key={r.option.id} className={`flex items-center justify-between rounded-md border p-3 ${i === 0 ? 'border-primary bg-primary/5' : ''}`}>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-muted-foreground">{i + 1}</span>
                  <span className="font-medium">{r.option.name}</span>
                  {i === 0 && <span className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Winner</span>}
                </div>
                <span className="font-mono text-sm font-semibold">{r.total.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={downloadCsv}>
        <Download className="mr-2 h-4 w-4" /> Download CSV
      </Button>
    </div>
  )
}
