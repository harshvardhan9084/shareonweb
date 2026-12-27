'use client'

// Lease Renewal Compare — compares current lease terms with a proposed renewal
// offer side by side, computes total cost over term, and gives a recommendation.
// All math happens locally with plain browser APIs; nothing leaves this device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currentRent: '1500',
  currentTerm: '12',
  currentDeposit: '1500',
  currentUtilities: '150',
  proposedRent: '1650',
  proposedTerm: '12',
  proposedDeposit: '1650',
  proposedUtilities: '150',
}

function parseNum(v: string): number {
  const n = parseFloat(v)
  return isNaN(n) || n < 0 ? 0 : n
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export function LeaseRenewalCompareTool() {
  const [settings, set] = useToolSettings('lease-renewal-compare', DEFAULTS)

  const current = useMemo(() => ({
    rent: parseNum(settings.currentRent),
    term: parseNum(settings.currentTerm),
    deposit: parseNum(settings.currentDeposit),
    utilities: parseNum(settings.currentUtilities),
  }), [settings.currentRent, settings.currentTerm, settings.currentDeposit, settings.currentUtilities])

  const proposed = useMemo(() => ({
    rent: parseNum(settings.proposedRent),
    term: parseNum(settings.proposedTerm),
    deposit: parseNum(settings.proposedDeposit),
    utilities: parseNum(settings.proposedUtilities),
  }), [settings.proposedRent, settings.proposedTerm, settings.proposedDeposit, settings.proposedUtilities])

  const totals = useMemo(() => {
    const currentTotal = current.rent * current.term + current.deposit + current.utilities * current.term
    const proposedTotal = proposed.rent * proposed.term + proposed.deposit + proposed.utilities * proposed.term
    return { currentTotal, proposedTotal, diff: proposedTotal - currentTotal }
  }, [current, proposed])

  const recommendation = useMemo(() => {
    if (current.term === 0 && proposed.term === 0) return 'Enter both lease terms to see a comparison.'
    if (current.term === 0) return 'Add your current lease term to compare.'
    if (proposed.term === 0) return 'Add the proposed renewal term to compare.'
    if (totals.diff === 0) return 'Both leases cost the same over their terms.'
    if (totals.diff < 0) return 'The renewal offer is cheaper over its term.'
    return 'The current lease is cheaper over its term.'
  }, [current.term, proposed.term, totals.diff])

  const buildCopyText = useCallback(() => {
    const lines = [
      'Lease Renewal Comparison',
      '─────────────────────────',
      '',
      'Current Lease:',
      `  Monthly rent: ${formatMoney(current.rent)}`,
      `  Term: ${current.term} months`,
      `  Deposit: ${formatMoney(current.deposit)}`,
      `  Utilities/month: ${formatMoney(current.utilities)}`,
      `  Total over term: ${formatMoney(totals.currentTotal)}`,
      '',
      'Proposed Renewal:',
      `  Monthly rent: ${formatMoney(proposed.rent)}`,
      `  Term: ${proposed.term} months`,
      `  Deposit: ${formatMoney(proposed.deposit)}`,
      `  Utilities/month: ${formatMoney(proposed.utilities)}`,
      `  Total over term: ${formatMoney(totals.proposedTotal)}`,
      '',
      `Difference: ${formatMoney(Math.abs(totals.diff))} ${totals.diff < 0 ? 'less' : 'more'} over term`,
      `Recommendation: ${recommendation}`,
    ]
    return lines.join('\n')
  }, [current, proposed, totals, recommendation])

  const copyTable = useCallback(async () => {
    const table = [
      ['Metric', 'Current', 'Proposed'],
      ['Monthly rent', formatMoney(current.rent), formatMoney(proposed.rent)],
      ['Term (months)', String(current.term), String(proposed.term)],
      ['Deposit', formatMoney(current.deposit), formatMoney(proposed.deposit)],
      ['Utilities/month', formatMoney(current.utilities), formatMoney(proposed.utilities)],
      ['Total over term', formatMoney(totals.currentTotal), formatMoney(totals.proposedTotal)],
    ]
    const colWidths = [0, 1, 2].map(i => Math.max(...table.map(r => r[i].length)))
    const text = table
      .map(r => r.map((cell, i) => cell.padEnd(colWidths[i])).join('  |  '))
      .join('\n') + `\n\n${recommendation}`
    const ok = await copyWithFeedback(text)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [current, proposed, totals, recommendation])

  const copyText = useCallback(async () => {
    const ok = await copyWithFeedback(buildCopyText())
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [buildCopyText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your lease numbers are processed only in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="text-sm font-semibold">Current Lease</h2>
            <div className="space-y-2">
              <Label htmlFor="current-rent">Monthly rent</Label>
              <Input id="current-rent" type="number" min="0" inputMode="decimal" value={settings.currentRent} onChange={(e) => set({ currentRent: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="current-term">Lease duration (months)</Label>
              <Input id="current-term" type="number" min="0" inputMode="numeric" value={settings.currentTerm} onChange={(e) => set({ currentTerm: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="current-deposit">Deposit</Label>
              <Input id="current-deposit" type="number" min="0" inputMode="decimal" value={settings.currentDeposit} onChange={(e) => set({ currentDeposit: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="current-utilities">Included utilities / month</Label>
              <Input id="current-utilities" type="number" min="0" inputMode="decimal" value={settings.currentUtilities} onChange={(e) => set({ currentUtilities: e.target.value })} className="min-h-11" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="text-sm font-semibold">Proposed Renewal</h2>
            <div className="space-y-2">
              <Label htmlFor="proposed-rent">Monthly rent</Label>
              <Input id="proposed-rent" type="number" min="0" inputMode="decimal" value={settings.proposedRent} onChange={(e) => set({ proposedRent: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proposed-term">Lease duration (months)</Label>
              <Input id="proposed-term" type="number" min="0" inputMode="numeric" value={settings.proposedTerm} onChange={(e) => set({ proposedTerm: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proposed-deposit">Deposit</Label>
              <Input id="proposed-deposit" type="number" min="0" inputMode="decimal" value={settings.proposedDeposit} onChange={(e) => set({ proposedDeposit: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proposed-utilities">Included utilities / month</Label>
              <Input id="proposed-utilities" type="number" min="0" inputMode="decimal" value={settings.proposedUtilities} onChange={(e) => set({ proposedUtilities: e.target.value })} className="min-h-11" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <h2 className="text-sm font-semibold">Comparison</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Current total over term</p>
              <p className="text-lg font-semibold">{formatMoney(totals.currentTotal)}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Proposed total over term</p>
              <p className="text-lg font-semibold">{formatMoney(totals.proposedTotal)}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Difference</p>
              <p className="text-lg font-semibold">{totals.diff === 0 ? '$0' : `${formatMoney(Math.abs(totals.diff))} ${totals.diff < 0 ? 'less' : 'more'}`}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={totals.diff <= 0 ? 'default' : 'outline'}>{recommendation}</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copyTable} className="min-h-11">Copy Table</Button>
            <Button onClick={copyText} variant="outline" className="min-h-11">Copy Text</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}