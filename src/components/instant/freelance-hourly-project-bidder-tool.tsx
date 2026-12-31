'use client'

// Project Bid Calculator — builds a freelance proposal with line-item budget,
// payment schedule, and a buffer slider that updates the total live. All
// processing happens in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Phase = { name: string; hours: string }

const DEFAULTS = {
  description: '',
  rate: '75',
  buffer: 15,
  phases: [
    { name: 'Discovery & Planning', hours: '8' },
    { name: 'Design & Development', hours: '24' },
    { name: 'Testing & Delivery', hours: '8' },
  ] as Phase[],
}

function buildPdf(text: string): Blob {
  // Minimal PDF builder using plain browser APIs (Blob + TextEncoder).
  const lines = text.split('\n')
  const contents = lines
    .map((line, i) => {
      const y = 820 - i * 14
      if (y < 40) return ''
      const esc = line.replace(/[()\\]/g, '')
      return `BT /F1 11 Tf 50 ${y} Td (${esc}) Tj ET`
    })
    .join('\n')
  const pdf = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n5 0 obj << /Length ${contents.length} >> stream\n${contents}\nendstream endobj\ntrailer << /Root 1 0 R >>\n%%EOF`
  return new Blob([pdf], { type: 'application/pdf' })
}

export function FreelanceHourlyProjectBidderTool() {
  const [settings, set] = useToolSettings('freelance-hourly-project-bidder', DEFAULTS)
  const [description, setDescription] = useState(settings.description)
  const [rate, setRate] = useState(settings.rate)
  const [buffer, setBuffer] = useState(settings.buffer)
  const [phases, setPhases] = useState<Phase[]>(settings.phases)

  const parseHours = (v: string) => {
    const n = parseFloat(v)
    return isNaN(n) || n < 0 ? 0 : n
  }

  const totals = useMemo(() => {
    const rateNum = parseFloat(rate)
    const validRate = isNaN(rateNum) || rateNum < 0 ? 0 : rateNum
    const raw = phases.reduce((sum, p) => sum + parseHours(p.hours), 0) * validRate
    const bufferAmt = raw * (buffer / 100)
    const total = raw + bufferAmt
    return { raw, bufferAmt, total, validRate }
  }, [phases, rate, buffer])

  const buildProposalText = useCallback(() => {
    const rateNum = totals.validRate
    const lines = [
      'FREELANCE PROJECT PROPOSAL',
      '============================',
      '',
      `Project: ${description.trim() || 'Untitled project'}`,
      '',
      'BUDGET LINE ITEMS',
      '------------------',
      ...phases.map(
        (p) =>
          `${p.name || 'Phase'}: ${parseHours(p.hours)} hrs × $${rateNum.toFixed(2)} = $${(
            parseHours(p.hours) * rateNum
          ).toFixed(2)}`,
      ),
      '',
      `Subtotal: $${totals.raw.toFixed(2)}`,
      `Buffer (${buffer}%): $${totals.bufferAmt.toFixed(2)}`,
      `TOTAL BID: $${totals.total.toFixed(2)}`,
      '',
      'PAYMENT SCHEDULE',
      '-----------------',
      `Deposit (30%): $${(totals.total * 0.3).toFixed(2)}`,
      `Milestone (40%): $${(totals.total * 0.4).toFixed(2)}`,
      `Final (30%): $${(totals.total * 0.3).toFixed(2)}`,
      '',
      'This proposal is valid for 30 days.',
    ]
    return lines.join('\n')
  }, [description, phases, buffer, totals])

  const handlePhaseChange = useCallback((index: number, field: 'name' | 'hours', value: string) => {
    setPhases((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)))
  }, [])

  const addPhase = useCallback(() => {
    setPhases((prev) => [...prev, { name: '', hours: '' }])
  }, [])

  const removePhase = useCallback((index: number) => {
    setPhases((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev))
  }, [])

  const handleDownload = useCallback(() => {
    const text = buildProposalText()
    if (!totals.validRate || !description.trim()) {
      toast.error('Please add a project description and a valid hourly rate.')
      return
    }
    const blob = buildPdf(text)
    const filename = safeFilename(`proposal-${description.trim().slice(0, 20) || 'project'}`, 'proposal.pdf')
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast.success('PDF downloaded.')
  }, [buildProposalText, description, totals])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your proposal details never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="proj-desc">Project description</Label>
        <Textarea
          id="proj-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Redesign company website with CMS integration"
          className="min-h-24"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="hourly-rate">Target hourly rate ($)</Label>
        <Input
          id="hourly-rate"
          type="number"
          min="0"
          step="0.01"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="buffer-slider">Buffer: {buffer}%</Label>
        </div>
        <Slider
          id="buffer-slider"
          min={5}
          max={30}
          step={1}
          value={[buffer]}
          onValueChange={(v) => setBuffer(v[0])}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">Adds contingency to your bid.</p>
      </div>

      <div className="space-y-3">
        <Label>Estimated hours by phase</Label>
        {phases.map((phase, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_90px_auto] gap-2 items-center">
            <Input
              aria-label={`Phase ${idx + 1} name`}
              value={phase.name}
              onChange={(e) => handlePhaseChange(idx, 'name', e.target.value)}
              placeholder={`Phase ${idx + 1}`}
              className="min-h-11"
            />
            <Input
              aria-label={`Phase ${idx + 1} hours`}
              type="number"
              min="0"
              step="0.5"
              value={phase.hours}
              onChange={(e) => handlePhaseChange(idx, 'hours', e.target.value)}
              placeholder="hrs"
              className="min-h-11"
            />
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => removePhase(idx)}
              disabled={phases.length === 1}
              aria-label={`Remove phase ${idx + 1}`}
            >
              ✕
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="min-h-11" onClick={addPhase}>
          + Add phase
        </Button>
      </div>

      <div className="rounded-lg border p-4 space-y-2 bg-muted/30">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>${totals.raw.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Buffer ({buffer}%)</span>
          <span>${totals.bufferAmt.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-semibold text-base border-t pt-2">
          <span>Total bid</span>
          <span>${totals.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="rounded-lg border p-4 space-y-1 bg-muted/20">
        <p className="text-sm font-medium">Payment schedule</p>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Deposit (30%)</span>
          <span>${(totals.total * 0.3).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Milestone (40%)</span>
          <span>${(totals.total * 0.4).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Final (30%)</span>
          <span>${(totals.total * 0.3).toFixed(2)}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={handleDownload} className="min-h-11 flex-1">
          Download PDF
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => {
            if (!totals.validRate || !description.trim()) {
              toast.error('Please add a project description and a valid hourly rate.')
              return
            }
            copyWithFeedback(buildProposalText())
          }}
        >
          Copy as text
        </Button>
      </div>
    </div>
  )
}
