'use client'

// Decision Matrix — score options against weighted criteria and see the ranked
// winner. Everything runs on-device: no data ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  options: ['Option A', 'Option B'],
  criteria: ['Cost', 'Quality'],
  weights: [3, 4],
  scores: [
    [5, 7],
    [8, 6]
  ]
}

export function DecisionMatrixTool() {
  const [settings, set] = useToolSettings('decision-matrix', DEFAULTS)
  const [copying, setCopying] = useState(false)

  const addOption = useCallback(() => {
    set({
      options: [...settings.options, `Option ${settings.options.length + 1}`],
      scores: settings.scores.map(row => [...row, 5])
    })
  }, [settings.options, settings.scores, set])

  const removeOption = useCallback((idx: number) => {
    if (settings.options.length <= 1) {
      toast.error('Keep at least one option.')
      return
    }
    set({
      options: settings.options.filter((_, i) => i !== idx),
      scores: settings.scores.filter((_, i) => i !== idx)
    })
  }, [settings.options, settings.scores, set])

  const addCriterion = useCallback(() => {
    set({
      criteria: [...settings.criteria, `Criterion ${settings.criteria.length + 1}`],
      weights: [...settings.weights, 3],
      scores: settings.scores.map(row => [...row, 5])
    })
  }, [settings.criteria, settings.weights, settings.scores, set])

  const removeCriterion = useCallback((idx: number) => {
    if (settings.criteria.length <= 1) {
      toast.error('Keep at least one criterion.')
      return
    }
    set({
      criteria: settings.criteria.filter((_, i) => i !== idx),
      weights: settings.weights.filter((_, i) => i !== idx),
      scores: settings.scores.map(row => row.filter((_, i) => i !== idx))
    })
  }, [settings.criteria, settings.weights, settings.scores, set])

  const setOptionName = useCallback((idx: number, value: string) => {
    const options = [...settings.options]
    options[idx] = value
    set({ options })
  }, [settings.options, set])

  const setCriterionName = useCallback((idx: number, value: string) => {
    const criteria = [...settings.criteria]
    criteria[idx] = value
    set({ criteria })
  }, [settings.criteria, set])

  const setWeight = useCallback((idx: number, value: number) => {
    const weights = [...settings.weights]
    weights[idx] = value
    set({ weights })
  }, [settings.weights, set])

  const setScore = useCallback((optIdx: number, critIdx: number, value: number) => {
    const scores = settings.scores.map(row => [...row])
    scores[optIdx][critIdx] = value
    set({ scores })
  }, [settings.scores, set])

  const totals = useMemo(() => {
    return settings.options.map((option, optIdx) => {
      let total = 0
      settings.criteria.forEach((_, critIdx) => {
        total += (settings.scores[optIdx]?.[critIdx] ?? 0) * (settings.weights[critIdx] ?? 0)
      })
      return { name: option, total, optIdx }
    }).sort((a, b) => b.total - a.total)
  }, [settings.options, settings.criteria, settings.scores, settings.weights])

  const handleCopy = useCallback(async () => {
    const lines = [
      'Decision Matrix Results',
      '======================',
      ''
    ]
    totals.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} — ${item.total} points`)
    })
    lines.push('')
    lines.push('Scores (1–10) × weights (1–5):')
    settings.options.forEach((opt, optIdx) => {
      const scores = settings.criteria.map((crit, critIdx) => `${crit}: ${settings.scores[optIdx]?.[critIdx] ?? 0}`).join(', ')
      lines.push(`${opt}: ${scores}`)
    })
    const ok = await copyWithFeedback(lines.join('\n'))
    setCopying(ok)
  }, [totals, settings.options, settings.criteria, settings.scores])

  const resetAll = useCallback(() => {
    set(DEFAULTS)
    toast.success('Matrix reset to defaults.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All scoring and ranking happens in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Options</Label>
        <div className="space-y-2">
          {settings.options.map((option, optIdx) => (
            <div key={optIdx} className="flex items-center gap-2">
              <Input
                value={option}
                onChange={(e) => setOptionName(optIdx, e.target.value)}
                aria-label={`Option ${optIdx + 1}`}
                className="min-h-11 flex-1"
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeOption(optIdx)}
                aria-label={`Remove option ${optIdx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addOption}>
          <Plus className="mr-1 h-4 w-4" /> Add option
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Criteria &amp; weights</Label>
        <div className="space-y-2">
          {settings.criteria.map((criterion, critIdx) => (
            <div key={critIdx} className="flex items-center gap-2">
              <Input
                value={criterion}
                onChange={(e) => setCriterionName(critIdx, e.target.value)}
                aria-label={`Criterion ${critIdx + 1}`}
                className="min-h-11 flex-1"
              />
              <Input
                type="number"
                min={1}
                max={5}
                value={settings.weights[critIdx]}
                onChange={(e) => setWeight(critIdx, Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
                aria-label={`Weight for ${criterion}`}
                className="min-h-11 w-20"
              />
              <Badge variant="outline" className="hidden sm:inline-flex">wt</Badge>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeCriterion(critIdx)}
                aria-label={`Remove criterion ${critIdx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addCriterion}>
          <Plus className="mr-1 h-4 w-4" /> Add criterion
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Score each option (1–10)</Label>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="border p-2 text-left text-sm font-medium">Option</th>
                {settings.criteria.map((criterion, critIdx) => (
                  <th key={critIdx} className="border p-2 text-center text-sm font-medium">{criterion}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {settings.options.map((option, optIdx) => (
                <tr key={optIdx}>
                  <td className="border p-2 text-sm">{option}</td>
                  {settings.criteria.map((_, critIdx) => (
                    <td key={critIdx} className="border p-2">
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={settings.scores[optIdx]?.[critIdx] ?? 5}
                        onChange={(e) => setScore(optIdx, critIdx, Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                        aria-label={`${option} score for ${settings.criteria[critIdx]}`}
                        className="min-h-11 w-16 text-center"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Ranked results</Label>
        <div className="space-y-2">
          {totals.map((item, idx) => (
            <div
              key={item.optIdx}
              className={`flex items-center justify-between rounded-md border p-3 ${idx === 0 ? 'border-primary bg-primary/5' : ''}`}
            >
              <div className="flex items-center gap-2">
                <Badge variant={idx === 0 ? 'default' : 'outline'}>{idx + 1}</Badge>
                <span className="text-sm font-medium">{item.name}</span>
                {idx === 0 && <Badge>Winner</Badge>}
              </div>
              <span className="text-sm font-semibold">{item.total} pts</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button className="min-h-11" onClick={handleCopy} disabled={copying}>
          Copy results
        </Button>
        <TwoStepClear
          question="Reset the matrix to defaults?"
          onErase={resetAll}
        />
      </div>
    </div>
  )
}