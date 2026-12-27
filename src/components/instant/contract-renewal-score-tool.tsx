'use client'

// Contract Renewal Score — a weighted scoring sheet for vendor contract
// renewal decisions. All scoring happens locally in this tab; nothing is
// sent to any server.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  pricing: 3,
  support: 3,
  uptime: 3,
  features: 3,
  roadmap: 3,
  terms: 3,
  risk: 3,
  adoption: 3,
}

const ATTRIBUTES = [
  { key: 'pricing', label: 'Pricing', weight: 0.2 },
  { key: 'support', label: 'Support', weight: 0.15 },
  { key: 'uptime', label: 'Uptime', weight: 0.15 },
  { key: 'features', label: 'Features', weight: 0.1 },
  { key: 'roadmap', label: 'Roadmap', weight: 0.1 },
  { key: 'terms', label: 'Contract Terms', weight: 0.1 },
  { key: 'risk', label: 'Vendor Risk', weight: 0.1 },
  { key: 'adoption', label: 'Internal Adoption', weight: 0.1 },
] as const

export function ContractRenewalScoreTool() {
  const [settings, set] = useToolSettings('contract-renewal-score', DEFAULTS)

  const score = useMemo(() => {
    const total = ATTRIBUTES.reduce((sum, attr) => {
      return sum + (settings[attr.key] || 0) * attr.weight
    }, 0)
    return Math.round(total * 10) / 10
  }, [settings])

  const verdict = useMemo(() => {
    if (score >= 4) return { label: 'Renew', tone: 'bg-green-100 text-green-800' }
    if (score >= 3) return { label: 'Renegotiate', tone: 'bg-amber-100 text-amber-800' }
    return { label: 'Drop', tone: 'bg-red-100 text-red-800' }
  }, [score])

  const makeSummary = useCallback(() => {
    const lines = [
      'Contract Renewal Score Summary',
      '==============================',
      '',
      `Overall Score: ${score} / 5`,
      `Verdict: ${verdict.label}`,
      '',
      'Attribute Scores:',
      ...ATTRIBUTES.map((a) => `${a.label}: ${settings[a.key]} / 5 (weight ${a.weight * 100}%)`),
      '',
      'Generated locally on this device. No data was uploaded.',
    ]
    return lines.join('\n')
  }, [score, verdict, settings])

  const exportSummary = useCallback(() => {
    const blob = new Blob([makeSummary()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'contract-renewal-score.txt')
  }, [makeSummary])

  const resetScores = useCallback(() => {
    set({ ...DEFAULTS })
    toast.success('Scores reset to defaults.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All scoring happens in this tab. Nothing is sent anywhere." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Weighted Total</p>
              <p className="text-3xl font-bold">{score} <span className="text-base font-normal text-muted-foreground">/ 5</span></p>
            </div>
            <Badge className={cn('min-h-8 px-3 py-1 text-sm font-semibold', verdict.tone)}>
              {verdict.label}
            </Badge>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                score >= 4 ? 'bg-green-500' : score >= 3 ? 'bg-amber-500' : 'bg-red-500'
              )}
              style={{ width: `${(score / 5) * 100}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-5">
        {ATTRIBUTES.map((attr) => (
          <div key={attr.key} className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={attr.key} className="text-sm font-medium">{attr.label}</Label>
              <span className="text-sm text-muted-foreground">{settings[attr.key]} / 5</span>
            </div>
            <Slider
              id={attr.key}
              min={1}
              max={5}
              step={1}
              value={[settings[attr.key]]}
              onValueChange={(v) => set({ [attr.key]: v[0] })}
              className="min-h-11"
            />
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
          <Button onClick={exportSummary} className="min-h-11">Export Summary</Button>
        </div>
        <TwoStepClear
          question="Are you sure you want to reset all scores to defaults?"
          onErase={resetScores}
          confirmLabel="Reset"
          keepLabel="Cancel"
        />
      </div>
    </div>
  )
}