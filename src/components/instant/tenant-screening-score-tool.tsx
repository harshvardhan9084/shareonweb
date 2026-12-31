'use client'

// Tenant Screening Score — scores a pasted resume or screening form on a
// 0–100 scale using adjustable weights for credit, employment, references,
// and negative marks. All text processing happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { credit: 30, employment: 30, reference: 20, negative: 20 }

const CREDIT_KEYWORDS = ['credit score', 'fico', 'credit report', 'credit history', 'debt-to-income', 'vantage']
const EMPLOYMENT_KEYWORDS = ['employed', 'employment', 'salary', 'income', 'job', 'position', 'years at', 'manager']
const REFERENCE_KEYWORDS = ['reference', 'landlord', 'prior landlord', 'previous landlord', 'renter', 'rental history']
const NEGATIVE_KEYWORDS = ['eviction', 'evicted', 'late payment', 'late payments', 'owed', 'balance due', 'court', 'lawsuit', 'broken lease', 'notice to quit']

export function TenantScreeningScoreTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('tenant-screening-score', DEFAULTS)

  const result = useMemo(() => {
    if (!text.trim()) return null
    const lower = text.toLowerCase()
    const count = (words: string[]) => words.filter((w) => lower.includes(w)).length

    const creditHits = count(CREDIT_KEYWORDS)
    const employmentHits = count(EMPLOYMENT_KEYWORDS)
    const referenceHits = count(REFERENCE_KEYWORDS)
    const negativeHits = count(NEGATIVE_KEYWORDS)

    const creditScore = Math.min(100, creditHits * 25)
    const employmentScore = Math.min(100, employmentHits * 20)
    const referenceScore = Math.min(100, referenceHits * 25)
    const negativeScore = Math.max(0, 100 - negativeHits * 33)

    const total = Math.round(
      (creditScore * settings.credit + employmentScore * settings.employment + referenceScore * settings.reference + negativeScore * settings.negative) / 100
    )

    const issues: string[] = []
    if (negativeHits > 0) issues.push(`${negativeHits} negative mark${negativeHits > 1 ? 's' : ''} found (eviction / late payment)`)
    if (creditHits === 0) issues.push('No credit history keywords found — credit score is minimal.')
    if (employmentHits === 0) issues.push('No employment or income details found — employment score is minimal.')
    if (referenceHits === 0) issues.push('No landlord or rental references found — reference score is minimal.')
    if (text.trim().length < 100) issues.push('Text is short — score may be unreliable.')

    return { total, creditHits, employmentHits, referenceHits, negativeHits, issues }
  }, [text, settings])

  const buildSummary = useCallback(() => {
    if (!result) return ''
    const lines = [
      `Tenant Screening Score: ${result.total}/100`,
      `Credit hits: ${result.creditHits} | Employment hits: ${result.employmentHits}`,
      `Reference hits: ${result.referenceHits} | Negative marks: ${result.negativeHits}`,
      'Flagged issues:',
      ...result.issues.map((i) => `- ${i}`),
    ]
    return lines.join('\n')
  }, [result])

  const handleCopy = useCallback(async () => {
    const summary = buildSummary()
    if (!summary) {
      toast.error('Paste some application text first.')
      return
    }
    const ok = await copyWithFeedback(summary)
    if (!ok) toast.error('Copy failed — try again.')
  }, [buildSummary])

  const scoreColor = result ? (result.total >= 70 ? 'bg-green-100 text-green-800' : result.total >= 40 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800') : ''

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All text is processed locally in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="applicant-text">Paste resume or screening form</Label>
        <Textarea
          id="applicant-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the applicant's resume, rental application, or screening notes here…"
          className="min-h-40"
        />
      </div>
      <Separator />
      <div className="space-y-4">
        <h3 className="text-sm font-medium">Adjust scoring weights</h3>
        {([['Credit history', 'credit'], ['Employment / income', 'employment'], ['References', 'reference'], ['Negative marks penalty', 'negative']] as const).map(([label, key]) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between">
              <Label htmlFor={`weight-${key}`} className="text-sm">{label}</Label>
              <span className="text-sm text-muted-foreground">{settings[key]}%</span>
            </div>
            <Slider
              id={`weight-${key}`}
              value={[settings[key]]}
              onValueChange={([v]) => set({ [key]: v })}
              min={0}
              max={50}
              step={5}
              className="min-h-11"
            />
          </div>
        ))}
      </div>
      <Separator />
      {result ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold">{result.total}</span>
            <span className="text-sm text-muted-foreground">/ 100</span>
            <Badge className={scoreColor}>{(result.total >= 70 ? 'Low risk' : result.total >= 40 ? 'Review needed' : 'High risk')}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-md border p-2 text-center"><div className="text-lg font-semibold">{result.creditHits}</div><div className="text-xs text-muted-foreground">Credit hits</div></div>
            <div className="rounded-md border p-2 text-center"><div className="text-lg font-semibold">{result.employmentHits}</div><div className="text-xs text-muted-foreground">Employment hits</div></div>
            <div className="rounded-md border p-2 text-center"><div className="text-lg font-semibold">{result.referenceHits}</div><div className="text-xs text-muted-foreground">Reference hits</div></div>
            <div className="rounded-md border p-2 text-center"><div className="text-lg font-semibold">{result.negativeHits}</div><div className="text-xs text-muted-foreground">Negative marks</div></div>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Flagged issues</h4>
            {result.issues.length === 0 ? (
              <p className="text-sm text-muted-foreground">No issues flagged.</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.issues.map((issue, i) => (
                  <li key={i}>{issue}</li>
                ))}
              </ul>
            )}
          </div>
          <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">Copy evaluation summary</Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Paste text above to see the score.</p>
      )}
    </div>
  )
}
