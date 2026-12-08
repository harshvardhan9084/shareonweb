'use client'

// Proposal Builder — the client proposal, written as you fill a form. Each
// field lands in its right place on a live printable sheet; Print calls the
// browser (whose dialog offers Save as PDF — the same honest loop as the
// Invoice and Quotation tools). Draft auto-saves in this browser.

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Printer, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface Proposal {
  yourName: string
  yourDetails: string
  clientName: string
  clientDetails: string
  project: string
  overview: string
  scope: string // one deliverable per line
  outOfScope: string
  timeline: string // one milestone per line
  investment: string
  paymentTerms: string
  validityDays: string
  terms: string
}

const LS_KEY = 'sow-proposal-v1'

const DEFAULT_PROPOSAL: Proposal = {
  yourName: 'Your name',
  yourDetails: 'Your business name\nAddress line\nemail@example.com · +91 90000 00000',
  clientName: 'Client name',
  clientDetails: 'Client company\nClient address',
  project: 'Website redesign',
  overview:
    'A short paragraph on what the client needs and why you are the right fit: the situation, the goal, and the shape of the work.',
  scope: 'Discovery call and requirement notes\nDesign of the home page and two inner templates\nDevelopment on your hosting\nTwo rounds of revisions per page\nHandover walkthrough + documentation',
  outOfScope: 'Content writing\nPaid ads setup\nOngoing maintenance after handover (can be quoted separately)',
  timeline: 'Week 1 — discovery, sitemap, design directions\nWeeks 2-3 — design refinement and approval\nWeeks 4-5 — development and content fit\nWeek 6 — testing, corrections, handover',
  investment: '₹1,50,000 — fixed, covering everything listed in the scope',
  paymentTerms: '40% to begin, 30% at design approval, 30% at handover. Bank details on the invoice.',
  validityDays: '15',
  terms: 'Two revision rounds per page are included; further changes are quoted per hour.\nAll source files transfer to the client on final payment.\nEither party may pause the project by written notice; completed work is billed.',
}

function load(): Proposal | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as { proposal?: unknown }
      if (p.proposal && typeof p.proposal === 'object') return p.proposal as Proposal
    }
  } catch {
    /* storage unavailable — start with the default draft */
  }
  return null
}

let cache: Proposal | null = null
const listeners = new Set<() => void>()

function read(): Proposal {
  if (cache) return cache
  cache = load() ?? DEFAULT_PROPOSAL
  return cache
}

function write(next: Proposal) {
  cache = next
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify({ proposal: next }))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Cross-tab 'storage' events are not free: notifying while the cache still
  // holds the old object makes getSnapshot return the same reference, so
  // useSyncExternalStore bails out and the other tab's write never renders
  // (the next local write would then silently overwrite it). Drop the cache
  // first — the next getSnapshot re-reads storage and returns a fresh object.
  const onStorage = () => {
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #proposal-sheet, #proposal-sheet * { visibility: visible !important; }
  #proposal-sheet {
    position: absolute !important;
    left: 0 !important; top: 0 !important;
    width: 100% !important;
    max-width: none !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
  }
  @page { margin: 14mm; }
}
`

function Lines({ text, bullet = true }: { text: string; bullet?: boolean }) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) return <p className="text-xs italic text-muted-foreground">— not filled in —</p>
  return (
    <ul className="space-y-1">
      {lines.map((l, i) => (
        <li key={i} className="flex gap-2 text-[13px] leading-relaxed">
          {bullet && <span aria-hidden="true">•</span>}
          <span>{l}</span>
        </li>
      ))}
    </ul>
  )
}

export function ProposalBuilderTool() {
  const proposal = useSyncExternalStore(subscribe, read, () => DEFAULT_PROPOSAL)
  // Neutral first paint: `issued` and `validUntil` derive from the device
  // clock, which must not be baked into the statically prerendered sheet
  // (a render-time new Date() would ship "Valid until <build date + 15d>").
  // They fill in after mount.
  const [issued, setIssued] = useState('')
  const [mounted, setMounted] = useState(false)

  /* eslint-disable react-hooks/set-state-in-effect -- mount-only fill is deliberate: issued/validUntil derive from the device clock and must not bake into the statically prerendered sheet */
  useEffect(() => {
    setIssued(todayYMD())
    setMounted(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  const set = useCallback(
    (patch: Partial<Proposal>) => write({ ...proposal, ...patch }),
    [proposal],
  )

  const reset = useCallback(() => write(DEFAULT_PROPOSAL), [])

  // '—' until mounted; only the mounted render may consult the clock
  const validUntil = (() => {
    if (!mounted) return '—'
    const days = Math.max(0, Math.round(Number(proposal.validityDays) || 0))
    if (!days) return null
    // setDate walks the calendar, so a validity that crosses a DST boundary
    // keeps the same wall-clock date — plain ms arithmetic (Date.now() +
    // days * 86400000) lands an hour off and reads as the wrong day.
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  })()

  const field = (
    id: keyof Proposal,
    label: string,
    multiline = false,
    rows = 4,
    placeholder = '',
  ) => (
    <div>
      <Label htmlFor={`pb-${id}`} className="text-xs font-medium text-muted-foreground">{label}</Label>
      {multiline ? (
        <Textarea
          id={`pb-${id}`}
          value={proposal[id]}
          onChange={(e) => set({ [id]: e.target.value } as Partial<Proposal>)}
          rows={rows}
          className="mt-1.5 text-sm"
          placeholder={placeholder}
          aria-label={label}
        />
      ) : (
        <Input
          id={`pb-${id}`}
          value={proposal[id]}
          onChange={(e) => set({ [id]: e.target.value })}
          className="mt-1.5"
          aria-label={label}
        />
      )}
    </div>
  )

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ------------------------------------------------------ the form */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">Fill the fields — the sheet on the right is the proposal</p>
            <span className="ml-auto">
              <TwoStepClear
                question="Reset the proposal to the template? Your edits are erased."
                onErase={reset}
                confirmLabel="Reset"
                trigger={<><RotateCcw className="size-3.5" aria-hidden="true" /> Reset to template</>}
              />
            </span>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Parties</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {field('yourName', 'Your name')}
              {field('clientName', 'Client name')}
              {field('yourDetails', 'Your details', true, 3, 'business, address, contacts')}
              {field('clientDetails', 'Client details', true, 3, 'company, address')}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The work</p>
            <div className="mt-3 space-y-3">
              {field('project', 'Project title')}
              {field('overview', 'Overview — the situation, the goal, the shape of the work', true, 4)}
              {field('scope', 'Scope — one deliverable per line', true, 6)}
              {field('outOfScope', 'Out of scope — what this price does not include', true, 3)}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Money & time</p>
            <div className="mt-3 space-y-3">
              {field('timeline', 'Timeline — one milestone per line', true, 5, 'Week 1 — discovery…')}
              {field('investment', 'Investment — the price and what it covers')}
              {field('paymentTerms', 'Payment terms')}
              <div className="grid grid-cols-2 gap-3">
                {field('validityDays', 'Quote valid for (days)')}
                <div>
                  <Label htmlFor="pb-issued" className="text-xs font-medium text-muted-foreground">Date on the sheet</Label>
                  <Input id="pb-issued" type="date" value={issued} onChange={(e) => setIssued(e.target.value)} className="mt-1.5" aria-label="Issue date" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Terms</p>
            <div className="mt-3">{field('terms', 'Terms — one clause per line', true, 4)}</div>
          </div>
        </div>

        {/* ---------------------------------------------------- the sheet */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div id="proposal-sheet" className="rounded-xl border bg-white p-8 text-[#111827] shadow-sm" style={{ colorScheme: 'light' }}>
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#0f766e] pb-4">
              <div>
                <p className="text-lg font-bold">{proposal.yourName || 'Your name'}</p>
                <div className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-[#4b5563]">{proposal.yourDetails}</div>
              </div>
              <div className="text-right text-[12px] text-[#4b5563]">
                <p className="text-[11px] font-semibold uppercase tracking-wide">Proposal</p>
                <p className="mt-0.5">{issued ? new Date(issued + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>
                {validUntil && <p className="mt-0.5">Valid until {validUntil}</p>}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">Prepared for</p>
                <p className="mt-0.5 text-sm font-semibold">{proposal.clientName || '—'}</p>
                <div className="mt-0.5 whitespace-pre-line text-[12px] leading-relaxed text-[#4b5563]">{proposal.clientDetails}</div>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">Project</p>
                <p className="mt-0.5 text-sm font-semibold">{proposal.project || '—'}</p>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Overview</p>
                <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed">{proposal.overview}</p>
              </section>
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Scope of work</p>
                <div className="mt-1.5"><Lines text={proposal.scope} /></div>
              </section>
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Out of scope</p>
                <div className="mt-1.5"><Lines text={proposal.outOfScope} /></div>
              </section>
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Timeline</p>
                <div className="mt-1.5"><Lines text={proposal.timeline} /></div>
              </section>
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Investment</p>
                <p className="mt-1 whitespace-pre-line text-[13px] font-semibold leading-relaxed">{proposal.investment}</p>
                <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-[#4b5563]">{proposal.paymentTerms}</p>
              </section>
              <section>
                <p className="text-sm font-bold text-[#0f766e]">Terms</p>
                <div className="mt-1.5"><Lines text={proposal.terms} /></div>
              </section>
            </div>

            <div className="mt-6 grid gap-6 border-t pt-4 sm:grid-cols-2">
              <div>
                <div className="h-10 border-b border-[#111827]" />
                <p className="mt-1 text-[11px] text-[#4b5563]">{proposal.yourName || 'Your name'} — date & signature</p>
              </div>
              <div>
                <div className="h-10 border-b border-[#111827]" />
                <p className="mt-1 text-[11px] text-[#4b5563]">{proposal.clientName || 'Client name'} — acceptance, date & signature</p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={() => window.print()} className="gap-2">
              <Printer className="size-4" aria-hidden="true" /> Print proposal
            </Button>
            <p className="text-xs text-muted-foreground">Print dialog also offers “Save as PDF”. The draft auto-saves in this browser.</p>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="The proposal is composed and printed entirely in this tab; the draft lives in this browser's localStorage. Nothing is uploaded anywhere — the client never sees a server." />
    </div>
  )
}
