'use client'

// Contract Audit Checklist — checks pasted contract text against 12 common
// freelancer concerns (IP, kill fee, late interest, non-compete, revisions, etc.)
// and generates negotiation notes. All matching runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { showAll: true }

interface Concern {
  id: string
  label: string
  keywords: string[]
  unclear: string[]
  suggest: string
}

const CONCERNS: Concern[] = [
  { id: 'ip', label: 'Ownership of IP', keywords: ['intellectual property', 'IP', 'work product', 'assignment of rights', 'ownership'], unclear: ['license', 'grant of rights'], suggest: 'Add: "All work product and IP created under this agreement is owned by the Client upon full payment."' },
  { id: 'killfee', label: 'Kill Fee', keywords: ['kill fee', 'cancellation fee', 'termination fee', 'abandonment'], unclear: ['cancel', 'terminate'], suggest: 'Add a kill fee clause: "If the Client cancels after work begins, a fee of 50% of the remaining balance is due."' },
  { id: 'lateinterest', label: 'Late Payment Interest', keywords: ['interest', 'late fee', 'penalty', '1.5%', 'finance charge'], unclear: ['payment terms', 'due date'], suggest: 'Add: "Invoices unpaid after 30 days accrue interest at 1.5% per month."' },
  { id: 'noncompete', label: 'Non-Compete Limits', keywords: ['non-compete', 'noncompete', 'no-compete', 'restrict'], unclear: ['exclusive', 'sole'], suggest: 'Ensure the non-compete is limited in scope and duration (e.g., 6 months, similar projects only).' },
  { id: 'revisions', label: 'Revisions Cap', keywords: ['revisions', 'rounds of changes', 'two rounds', 'three rounds'], unclear: ['changes', 'feedback'], suggest: 'Add: "The fee includes two rounds of revisions; additional rounds are billed hourly."' },
  { id: 'scope', label: 'Scope of Work Defined', keywords: ['scope of work', 'deliverables', 'project scope', 'services'], unclear: ['work', 'project'], suggest: 'Make sure deliverables and exclusions are clearly listed so scope creep is limited.' },
  { id: 'payment', label: 'Payment Schedule', keywords: ['deposit', 'upfront', '50%', 'milestone', 'payment schedule', 'upon signing'], unclear: ['invoice', 'paid'], suggest: 'Add a payment schedule: e.g., 50% upfront, 50% on delivery.' },
  { id: 'late', label: 'Late Delivery Clause', keywords: ['delivery date', 'deadline', 'timeline', 'due date'], unclear: ['schedule', 'asap'], suggest: 'Specify a delivery date and what happens if you are delayed (e.g., notice period).' },
  { id: 'indemnity', label: 'Indemnification', keywords: ['indemnif', 'hold harmless', 'defend'], unclear: ['liability'], suggest: 'Add mutual indemnification limited to the scope of the work.' },
  { id: 'confidentiality', label: 'Confidentiality', keywords: ['confidential', 'non-disclosure', 'NDA', 'proprietary'], unclear: ['private', 'secret'], suggest: 'Add a confidentiality clause covering both parties.' },
  { id: 'credit', label: 'Credit & Portfolio Rights', keywords: ['credit', 'portfolio', 'attribution', 'promote'], unclear: ['publicity'], suggest: 'Add: "The Consultant may display the work in their portfolio unless otherwise agreed in writing."' },
  { id: 'governing', label: 'Governing Law', keywords: ['governing law', 'jurisdiction', 'venue', 'state of'], unclear: ['law'], suggest: 'Add a governing law and jurisdiction clause (e.g., the state you work in).' },
]

function checkConcern(text: string, c: Concern): 'Found' | 'Missing' | 'Unclear' {
  const lower = text.toLowerCase()
  if (c.keywords.some((k) => lower.includes(k.toLowerCase()))) return 'Found'
  if (c.unclear.some((k) => lower.includes(k.toLowerCase()))) return 'Unclear'
  return 'Missing'
}

function findTrigger(text: string, c: Concern): string {
  const lower = text.toLowerCase()
  const all = [...c.keywords, ...c.unclear]
  for (const k of all) {
    const idx = lower.indexOf(k.toLowerCase())
    if (idx >= 0) {
      const start = Math.max(0, idx - 40)
      const end = Math.min(text.length, idx + k.length + 60)
      return text.slice(start, end).replace(/\s+/g, ' ').trim() + '…'
    }
  }
  return ''
}

export function ContractAuditChecklistTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ status: 'Found' | 'Missing' | 'Unclear'; concern: Concern; trigger: string }[] | null>(null)
  const [settings, set] = useToolSettings('contract-audit-checklist', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = text.trim()
    if (trimmed.length < 20) {
      toast.error('Paste your contract text first (at least a few sentences).')
      return
    }
    const checks = CONCERNS.map((c) => ({
      status: checkConcern(trimmed, c),
      concern: c,
      trigger: findTrigger(trimmed, c),
    }))
    setResult(checks)
    toast.success('Audit complete.')
  }, [text])

  const markdown = useMemo(() => {
    if (!result) return ''
    const lines = ['# Contract Audit Summary', '', 'Generated by Contract Audit Checklist (on-device)', '']
    for (const r of result) {
      lines.push(`## ${r.concern.label} — ${r.status}`)
      if (r.trigger) lines.push(`> Trigger: ${r.trigger}`)
      if (r.status !== 'Found') lines.push(`> Suggestion: ${r.concern.suggest}`)
      lines.push('')
    }
    return lines.join('\n')
  }, [result])

  const handleDownload = useCallback(() => {
    if (!markdown) return
    const blob = new Blob([markdown], { type: 'text/markdown' })
    downloadBlob(blob, 'contract-audit-summary.md')
  }, [markdown])

  const missingCount = result?.filter((r) => r.status !== 'Found').length ?? 0

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your contract text is analyzed only in this tab — it never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="contract-text">Contract text</Label>
        <Textarea
          id="contract-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your contract here…"
          className="min-h-40"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Run audit</Button>
        {result && (
          <>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(markdown)}>Copy summary</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .md</Button>
            <Button variant="ghost" className="min-h-11" onClick={() => { setResult(null); setText('') }}>Clear</Button>
          </>
        )}
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{result.length} checks</Badge>
            <Badge variant={missingCount > 0 ? 'destructive' : 'secondary'}>{missingCount} need attention</Badge>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.showAll}
                onChange={(e) => set({ showAll: e.target.checked })}
                className="h-4 w-4"
              />
              Show all items
            </label>
          </div>

          <div className="space-y-2">
            {result
              .filter((r) => settings.showAll || r.status !== 'Found')
              .map((r) => (
                <div key={r.concern.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{r.concern.label}</span>
                    <Badge
                      variant={r.status === 'Found' ? 'default' : r.status === 'Unclear' ? 'secondary' : 'destructive'}
                    >
                      {r.status}
                    </Badge>
                  </div>
                  {r.trigger && <p className="mt-1 text-xs text-muted-foreground">{r.trigger}</p>}
                  {r.status !== 'Found' && (
                    <p className="mt-1 text-xs">{r.concern.suggest}</p>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
