'use client'

// Proposal Template Builder — builds a plain-text project proposal outline with
// client info, scope, milestones, pricing, and optional sections. All text is
// generated and formatted on this device; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Plus, Trash2, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  includeDeliverables: true,
  includeAssumptions: true,
  includePaymentTerms: true,
  includeSignature: true,
}

type Milestone = { label: string; date: string }
type PriceRow = { label: string; amount: string }

export function FreelanceProposalTemplateBuilderTool() {
  const [settings, set] = useToolSettings('freelance-proposal-template-builder', DEFAULTS)

  const [clientName, setClientName] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [scope, setScope] = useState([''])
  const [milestones, setMilestones] = useState<Milestone[]>([{ label: '', date: '' }])
  const [pricing, setPricing] = useState<PriceRow[]>([{ label: '', amount: '' }])
  const [deliverables, setDeliverables] = useState([''])
  const [assumptions, setAssumptions] = useState([''])
  const [paymentTerms, setPaymentTerms] = useState('')

  const updateScope = (i: number, v: string) =>
    setScope((prev) => prev.map((item, idx) => (idx === i ? v : item)))
  const addScope = () => setScope((prev) => [...prev, ''])
  const removeScope = (i: number) => setScope((prev) => prev.filter((_, idx) => idx !== i))

  const updateMilestone = (i: number, field: keyof Milestone, v: string) =>
    setMilestones((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: v } : m)))
  const addMilestone = () => setMilestones((prev) => [...prev, { label: '', date: '' }])
  const removeMilestone = (i: number) =>
    setMilestones((prev) => prev.filter((_, idx) => idx !== i))

  const updatePricing = (i: number, field: keyof PriceRow, v: string) =>
    setPricing((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: v } : p)))
  const addPricing = () => setPricing((prev) => [...prev, { label: '', amount: '' }])
  const removePricing = (i: number) =>
    setPricing((prev) => prev.filter((_, idx) => idx !== i))

  const updateDeliverable = (i: number, v: string) =>
    setDeliverables((prev) => prev.map((item, idx) => (idx === i ? v : item)))
  const addDeliverable = () => setDeliverables((prev) => [...prev, ''])
  const removeDeliverable = (i: number) =>
    setDeliverables((prev) => prev.filter((_, idx) => idx !== i))

  const updateAssumption = (i: number, v: string) =>
    setAssumptions((prev) => prev.map((item, idx) => (idx === i ? v : item)))
  const addAssumption = () => setAssumptions((prev) => [...prev, ''])
  const removeAssumption = (i: number) =>
    setAssumptions((prev) => prev.filter((_, idx) => idx !== i))

  const proposal = useMemo(() => {
    const cleanScope = scope.map((s) => s.trim()).filter(Boolean)
    const cleanMilestones = milestones.filter((m) => m.label.trim() || m.date.trim())
    const cleanPricing = pricing.filter((p) => p.label.trim() || p.amount.trim())
    const cleanDeliverables = deliverables.map((d) => d.trim()).filter(Boolean)
    const cleanAssumptions = assumptions.map((a) => a.trim()).filter(Boolean)

    const lines: string[] = []
    lines.push('PROJECT PROPOSAL')
    lines.push('================')
    lines.push('')
    lines.push('Prepared for: ' + (clientName.trim() || '[Client name]'))
    lines.push('Project: ' + (projectTitle.trim() || '[Project title]'))
    lines.push('Prepared by: [Your name]')
    lines.push('Date: ' + new Date().toLocaleDateString())
    lines.push('')

    lines.push('1. SCOPE OF WORK')
    lines.push('----------------')
    if (cleanScope.length === 0) {
      lines.push('- [Describe the work to be done]')
    } else {
      cleanScope.forEach((s) => lines.push('- ' + s))
    }
    lines.push('')

    lines.push('2. TIMELINE')
    lines.push('-----------')
    if (cleanMilestones.length === 0) {
      lines.push('- [Milestone] — [Date]')
    } else {
      cleanMilestones.forEach((m) =>
        lines.push('- ' + (m.label.trim() || '[Milestone]') + (m.date.trim() ? ' — ' + m.date.trim() : ''))
      )
    }
    lines.push('')

    lines.push('3. PRICING')
    lines.push('----------')
    if (cleanPricing.length === 0) {
      lines.push('- [Item] — $[amount]')
    } else {
      cleanPricing.forEach((p) =>
        lines.push('- ' + (p.label.trim() || '[Item]') + (p.amount.trim() ? ' — $' + p.amount.trim() : ''))
      )
    }
    lines.push('')

    let section = 4
    if (settings.includeDeliverables) {
      lines.push(section + '. DELIVERABLES')
      lines.push('-'.repeat(section.toString().length + 14))
      if (cleanDeliverables.length === 0) {
        lines.push('- [Deliverable]')
      } else {
        cleanDeliverables.forEach((d) => lines.push('- ' + d))
      }
      lines.push('')
      section++
    }

    if (settings.includeAssumptions) {
      lines.push(section + '. ASSUMPTIONS')
      lines.push('-'.repeat(section.toString().length + 13))
      if (cleanAssumptions.length === 0) {
        lines.push('- [Assumption]')
      } else {
        cleanAssumptions.forEach((a) => lines.push('- ' + a))
      }
      lines.push('')
      section++
    }

    if (settings.includePaymentTerms) {
      lines.push(section + '. PAYMENT TERMS')
      lines.push('-'.repeat(section.toString().length + 15))
      lines.push(paymentTerms.trim() || '[Describe payment terms, e.g. 50% upfront, 50% on completion]')
      lines.push('')
      section++
    }

    if (settings.includeSignature) {
      lines.push(section + '. SIGNATURES')
      lines.push('-'.repeat(section.toString().length + 12))
      lines.push('')
      lines.push('_________________________          _________________________')
      lines.push('Client                           Freelancer')
      lines.push('')
      lines.push('Date: ____________               Date: ____________')
    }

    return lines.join('\n')
  }, [clientName, projectTitle, scope, milestones, pricing, deliverables, assumptions, paymentTerms, settings])

  const handleCopy = useCallback(() => {
    copyWithFeedback(proposal)
  }, [proposal])

  const handleDownload = useCallback(() => {
    const blob = new Blob([proposal], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename((projectTitle.trim() || 'proposal') + '.txt'))
  }, [proposal, projectTitle])

  const handleGenerate = useCallback(() => {
    if (!clientName.trim() && !projectTitle.trim()) {
      toast.error('Enter a client name or project title first.')
      return
    }
    if (scope.every((s) => !s.trim()) && milestones.every((m) => !m.label.trim() && !m.date.trim()) && pricing.every((p) => !p.label.trim() && !p.amount.trim())) {
      toast.error('Add at least one scope item, milestone, or price.')
      return
    }
    toast.success('Proposal generated.')
  }, [clientName, projectTitle, scope, milestones, pricing])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="client-name">Client name</Label>
            <Input id="client-name" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Acme Inc." className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-title">Project title</Label>
            <Input id="project-title" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="Website redesign" className="min-h-11" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Scope of work</Label>
          {scope.map((s, i) => (
            <div key={i} className="flex gap-2">
              <Input value={s} onChange={(e) => updateScope(i, e.target.value)} placeholder="Deliverable or task" className="min-h-11" />
              {scope.length > 1 && (
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={() => removeScope(i)} aria-label="Remove scope item">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" className="min-h-11" onClick={addScope}>
            <Plus className="mr-2 h-4 w-4" /> Add scope item
          </Button>
        </div>

        <div className="space-y-2">
          <Label>Timeline milestones</Label>
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-2">
              <Input value={m.label} onChange={(e) => updateMilestone(i, 'label', e.target.value)} placeholder="Milestone" className="min-h-11" />
              <Input value={m.date} onChange={(e) => updateMilestone(i, 'date', e.target.value)} placeholder="Date" className="min-h-11" />
              {milestones.length > 1 && (
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={() => removeMilestone(i)} aria-label="Remove milestone">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" className="min-h-11" onClick={addMilestone}>
            <Plus className="mr-2 h-4 w-4" /> Add milestone
          </Button>
        </div>

        <div className="space-y-2">
          <Label>Pricing table</Label>
          {pricing.map((p, i) => (
            <div key={i} className="flex gap-2">
              <Input value={p.label} onChange={(e) => updatePricing(i, 'label', e.target.value)} placeholder="Item" className="min-h-11" />
              <Input value={p.amount} onChange={(e) => updatePricing(i, 'amount', e.target.value)} placeholder="Amount" className="min-h-11" />
              {pricing.length > 1 && (
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={() => removePricing(i)} aria-label="Remove price row">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" className="min-h-11" onClick={addPricing}>
            <Plus className="mr-2 h-4 w-4" /> Add price row
          </Button>
        </div>

        {settings.includeDeliverables && (
          <div className="space-y-2">
            <Label>Deliverables</Label>
            {deliverables.map((d, i) => (
              <div key={i} className="flex gap-2">
                <Input value={d} onChange={(e) => updateDeliverable(i, e.target.value)} placeholder="Final file or asset" className="min-h-11" />
                {deliverables.length > 1 && (
                  <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={() => removeDeliverable(i)} aria-label="Remove deliverable">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="outline" size="sm" className="min-h-11" onClick={addDeliverable}>
              <Plus className="mr-2 h-4 w-4" /> Add deliverable
            </Button>
          </div>
        )}

        {settings.includeAssumptions && (
          <div className="space-y-2">
            <Label>Assumptions</Label>
            {assumptions.map((a, i) => (
              <div key={i} className="flex gap-2">
                <Input value={a} onChange={(e) => updateAssumption(i, e.target.value)} placeholder="Assumption" className="min-h-11" />
                {assumptions.length > 1 && (
                  <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={() => removeAssumption(i)} aria-label="Remove assumption">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="outline" size="sm" className="min-h-11" onClick={addAssumption}>
              <Plus className="mr-2 h-4 w-4" /> Add assumption
            </Button>
          </div>
        )}

        {settings.includePaymentTerms && (
          <div className="space-y-2">
            <Label htmlFor="payment-terms">Payment terms</Label>
            <Textarea id="payment-terms" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} placeholder="50% upfront, 50% on completion" className="min-h-24" />
          </div>
        )}

        <div className="space-y-3 rounded-md border p-4">
          <Label>Optional sections</Label>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="toggle-deliverables" className="text-sm font-normal">Deliverables</Label>
              <Switch id="toggle-deliverables" checked={settings.includeDeliverables} onCheckedChange={(v) => set({ includeDeliverables: v })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="toggle-assumptions" className="text-sm font-normal">Assumptions</Label>
              <Switch id="toggle-assumptions" checked={settings.includeAssumptions} onCheckedChange={(v) => set({ includeAssumptions: v })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="toggle-payment" className="text-sm font-normal">Payment terms</Label>
              <Switch id="toggle-payment" checked={settings.includePaymentTerms} onCheckedChange={(v) => set({ includePaymentTerms: v })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="toggle-signature" className="text-sm font-normal">Signature lines</Label>
              <Switch id="toggle-signature" checked={settings.includeSignature} onCheckedChange={(v) => set({ includeSignature: v })} />
            </div>
          </div>
        </div>
      </div>

      <Button onClick={handleGenerate} className="min-h-11 w-full sm:w-auto">
        Generate proposal
      </Button>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
          Copy
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>

      <div>
        <Label>Preview</Label>
        <pre className="mt-2 max-h-96 overflow-auto rounded-md border bg-background p-4 text-xs whitespace-pre-wrap">{proposal}</pre>
      </div>
    </div>
  )
}
