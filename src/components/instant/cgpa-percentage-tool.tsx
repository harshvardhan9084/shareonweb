'use client'

// CGPA ↔ Percentage: the one number every application form asks for,
// converted honestly. There is no single formula — institutions publish
// their own — so the tool carries four conventions and refuses to pick one
// for you: the AKTU circular's (CGPA − 0.75) × 10, CBSE's × 9.5, the plain
// linear × 10, and a custom multiplier for your own circular. Both directions
// convert live with the exact formula (and its inverse) printed beside every
// result — a conversion that hides its rule is just a rumor with a decimal
// point — and out-of-range inputs are refused with the limit named, never
// silently clamped. Nothing is stored; reload resets the panel.

import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type ConventionId = 'aktu' | 'cbse' | 'linear' | 'custom'

const CONVENTIONS: Array<{ id: ConventionId; chip: string; fwd: string; inv: string }> = [
  { id: 'aktu', chip: 'AKTU · (CGPA − 0.75) × 10', fwd: 'percentage = (CGPA − 0.75) × 10', inv: 'CGPA = percentage ÷ 10 + 0.75' },
  { id: 'cbse', chip: 'CBSE · CGPA × 9.5', fwd: 'percentage = CGPA × 9.5', inv: 'CGPA = percentage ÷ 9.5' },
  { id: 'linear', chip: 'Linear · CGPA × 10', fwd: 'percentage = CGPA × 10', inv: 'CGPA = percentage ÷ 10' },
  { id: 'custom', chip: 'Custom · CGPA × m', fwd: 'percentage = CGPA × {m}', inv: 'CGPA = percentage ÷ {m}' },
]

function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) ? n : NaN
}

/** Named refusal for out-of-range values — the limit is stated, never clamped. */
function rangeError(raw: string, n: number, hi: number, hiMsg: string, loMsg: string): string {
  if (raw.trim() === '') return ''
  if (!Number.isFinite(n)) return 'That does not read as a number — check it'
  return n > hi ? hiMsg : n < 0 ? loMsg : ''
}

function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function CgpaPercentageTool() {
  const [conv, setConv] = useState<ConventionId>('aktu')
  const [mult, setMult] = useState('')
  const [cgpa, setCgpa] = useState('')
  const [pct, setPct] = useState('')
  const [sgpa, setSgpa] = useState('')

  const multN = num(mult)
  const customOk = Number.isFinite(multN) && multN > 0
  const ready = conv !== 'custom' || customOk
  const meta = CONVENTIONS.find((cv) => cv.id === conv)
  const rule = (meta?.fwd ?? '—').replace('{m}', String(multN))
  const inverse = (meta?.inv ?? '—').replace('{m}', String(multN))

  const toPct = (g: number): number =>
    conv === 'aktu' ? (g - 0.75) * 10 : conv === 'cbse' ? g * 9.5 : conv === 'linear' ? g * 10 : g * multN
  const toCgpa = (p: number): number =>
    conv === 'aktu' ? p / 10 + 0.75 : conv === 'cbse' ? p / 9.5 : conv === 'linear' ? p / 10 : p / multN

  const c = num(cgpa)
  const cgpaError = rangeError(cgpa, c, 10,
    'A CGPA above 10 is outside the scale the conventions convert — check the number',
    'A CGPA below 0 is outside the scale — check the number')
  const cgpaReady = ready && cgpaError === '' && cgpa.trim() !== ''

  const p = num(pct)
  const pctError = rangeError(pct, p, 100,
    'A percentage above 100 is outside the scale — check the number',
    'A percentage below 0 is outside the scale — check the number')
  const pctReady = ready && pctError === '' && pct.trim() !== ''
  const cgpaOut = toCgpa(p)
  const backInScale = pctReady && cgpaOut >= 0 && cgpaOut <= 10

  const vals: number[] = []
  let sgpaError = ''
  for (const t of sgpa.split(/[\s,]+/).filter(Boolean)) {
    const v = num(t)
    if (!Number.isFinite(v) || v < 0 || v > 10) {
      sgpaError = `"${t}" is not an SGPA on the 0–10 scale — check it`
      break
    }
    vals.push(v)
  }
  const mean = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN
  const meanReady = sgpaError === '' && vals.length > 0

  // Clear all restores the panel defaults — nothing here was worth keeping.
  const clearAll = () => { setConv('aktu'); setMult(''); setCgpa(''); setPct(''); setSgpa('') }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">Convention — each institution publishes its own formula</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion convention">
          {CONVENTIONS.map((cv) => (
            <Button
              key={cv.id}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={conv === cv.id}
              className={conv === cv.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground'}
              onClick={() => setConv(cv.id)}
            >
              {cv.chip}
            </Button>
          ))}
        </div>
        {conv === 'custom' && (
          <div className="max-w-56 space-y-1.5 pt-1">
            <Label htmlFor="cgpa-mult">Custom multiplier (m)</Label>
            <Input
              id="cgpa-mult"
              type="text"
              inputMode="decimal"
              placeholder="8.5"
              value={mult}
              onChange={(e) => setMult(e.target.value)}
            />
            {!customOk && <p className="text-xs text-destructive">Custom multiplier must be a number above 0</p>}
          </div>
        )}
      </div>

      <Tabs defaultValue="to-pct">
        <TabsList>
          <TabsTrigger value="to-pct">CGPA → %</TabsTrigger>
          <TabsTrigger value="to-cgpa">% → CGPA</TabsTrigger>
          <TabsTrigger value="semesters">Semester list</TabsTrigger>
        </TabsList>

        <TabsContent value="to-pct" className="space-y-3 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="cgpa-in">CGPA (0–10)</Label>
            <Input
              id="cgpa-in"
              type="text"
              inputMode="decimal"
              placeholder="8.6"
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              className="max-w-56"
              aria-invalid={cgpaError !== '' || undefined}
            />
            {cgpaError && <p className="text-xs text-destructive">{cgpaError}</p>}
          </div>
          <div className="rounded-xl border border-primary/40 bg-primary/10 p-4" aria-live="polite">
            <p className="text-xs font-medium text-muted-foreground">Percentage under the chosen convention</p>
            <p data-testid="cgpa-result" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
              {cgpaReady ? `${fmt(toPct(c))} %` : '—'}
            </p>
            <p data-testid="formula-line" className="mt-1 text-xs text-muted-foreground">
              {ready ? rule : '—'}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="to-cgpa" className="space-y-3 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="pct-in">Percentage (0–100)</Label>
            <Input
              id="pct-in"
              type="text"
              inputMode="decimal"
              placeholder="78.5"
              value={pct}
              onChange={(e) => setPct(e.target.value)}
              className="max-w-56"
              aria-invalid={pctError !== '' || undefined}
            />
            {pctError && <p className="text-xs text-destructive">{pctError}</p>}
          </div>
          <div className="rounded-xl border border-primary/40 bg-primary/10 p-4" aria-live="polite">
            <p className="text-xs font-medium text-muted-foreground">CGPA under the chosen convention</p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
              {pctReady ? fmt(cgpaOut) : '—'}
            </p>
            <p data-testid="formula-line" className="mt-1 text-xs text-muted-foreground">
              {ready ? inverse : '—'}
            </p>
            {pctReady && !backInScale && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                That percentage maps to a CGPA outside the 0–10 scale — the convention&rsquo;s own range ends sooner.
              </p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="semesters" className="space-y-3 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="sgpa-in">SGPAs, one per semester</Label>
            <Textarea
              id="sgpa-in"
              placeholder="8.4, 8.9, 9.1 — commas, spaces or newlines all work"
              value={sgpa}
              onChange={(e) => setSgpa(e.target.value)}
              aria-invalid={sgpaError !== '' || undefined}
            />
            {sgpaError && <p className="text-xs text-destructive">{sgpaError}</p>}
          </div>
          <div className="rounded-xl border border-primary/40 bg-primary/10 p-4" aria-live="polite">
            <p className="text-xs font-medium text-muted-foreground">Equal-credit mean of the listed SGPAs</p>
            <p data-testid="sgpa-mean" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
              {meanReady ? fmt(mean) : '—'}
            </p>
            <p data-testid="formula-line" className="mt-1 text-xs text-muted-foreground">
              {meanReady ? `mean = sum of SGPAs ÷ ${vals.length} — ${vals.length} semesters` : '—'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Equal-credit mean — real CGPAs are credit-weighted, and the transcript&rsquo;s credits make the official
              number.
            </p>
          </div>
        </TabsContent>
      </Tabs>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The conventions differ because institutions publish their own: the same 8.6 CGPA reads 78.5% under the AKTU
        circular and 81.7% under CBSE&rsquo;s × 9.5, which is why the tool shows each formula before you choose rather
        than defaulting to one. Your university&rsquo;s circular wins over any converter, including this one — if the
        numbers disagree, the circular is right and the tool is wrong. Nothing here is an official transcript; for
        applications, use the document your controller of examinations signed.
      </p>

      <PrivacyStrip detail="The conversion runs in this tab per keystroke — nothing is sent anywhere and nothing is stored: no localStorage key exists, so reload resets every field." />
    </div>
  )
}
