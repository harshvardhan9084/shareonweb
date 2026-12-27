'use client'

// Freelance Experience Adder — paste raw gig notes, get polished resume bullets.
// Everything is processed on-device with plain browser APIs; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeEmptyFlag: true }

interface RawGig {
  title: string
  company: string
  dateText: string
  bullets: string[]
}

interface FormattedGig {
  title: string
  company: string
  dateLabel: string
  bullets: string[]
  hasDate: boolean
  emptyBullets: boolean
}

function parseRawText(raw: string): RawGig[] {
  const blocks = raw.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
  const gigs: RawGig[] = []
  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean)
    const title = lines[0] || ''
    const companyLine = lines.find(l => /company|at|—|-|@/i.test(l) && l !== title) || ''
    const company = companyLine.replace(/company|at|—|-|@/ig, '').trim()
    const dateLine = lines.find(l => /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4}|20\d{2})/i.test(l)) || ''
    const dateText = dateLine.replace(/^(dates?|period|when)\s*[:]?\s*/i, '').trim()
    const bullets = lines.filter(l => l !== title && l !== companyLine && l !== dateLine && (l.startsWith('-') || l.startsWith('•') || l.startsWith('*') || /^\d+\./.test(l))).map(l => l.replace(/^[-•*]\s*|^\d+\.\s*/, '').trim()).filter(Boolean)
    gigs.push({ title, company, dateText, bullets })
  }
  return gigs
}

function parseDate(dateText: string): Date | null {
  const m = dateText.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})?,?\s*(\d{4})/i)
  if (m) {
    const months: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }
    const month = months[m[1].toLowerCase().slice(0, 3)]
    const day = m[2] ? parseInt(m[2], 10) : 1
    const year = parseInt(m[3], 10)
    return new Date(year, month, day)
  }
  const y = dateText.match(/(\d{4})/)
  return y ? new Date(parseInt(y[1], 10), 0, 1) : null
}

function formatDate(dateText: string): string {
  const d = parseDate(dateText)
  if (!d) return dateText
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const day = d.getDate() !== 1 ? ` ${d.getDate()}` : ''
  return `${months[d.getMonth()]}${day} ${d.getFullYear()}`
}

function enhanceBullets(bullets: string[]): string[] {
  const actionVerbs = ['Led', 'Built', 'Managed', 'Designed', 'Developed', 'Launched', 'Increased', 'Reduced', 'Delivered', 'Created']
  return bullets.map(b => {
    const lower = b.toLowerCase()
    if (/^(led|built|managed|designed|developed|launched|increased|reduced|delivered|created)\b/.test(lower)) return b
    const hasNumber = /\d/.test(b)
    const verb = hasNumber ? 'Delivered' : 'Led'
    return `${verb} ${b.charAt(0).toLowerCase()}${b.slice(1)}`
  })
}

function formatGig(raw: RawGig): FormattedGig {
  const hasDate = !!raw.dateText
  const dateLabel = hasDate ? formatDate(raw.dateText) : ''
  const uniqueBullets = Array.from(new Set(raw.bullets))
  const enhanced = enhanceBullets(uniqueBullets)
  return {
    title: raw.title,
    company: raw.company,
    dateLabel,
    bullets: enhanced,
    hasDate,
    emptyBullets: enhanced.length === 0
  }
}

export function FreelanceExperienceAdderTool() {
  const [raw, setRaw] = useState('')
  const [result, setResult] = useState<FormattedGig[]>([])
  const [settings, set] = useToolSettings('freelance-experience-adder', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = raw.trim()
    if (!trimmed) {
      toast.error('Paste your freelance gig notes first.')
      return
    }
    const gigs = parseRawText(trimmed)
    if (gigs.length === 0) {
      toast.error('No gig entries found. Make sure each gig has a title on its own line.')
      return
    }
    const formatted = gigs.map(formatGig)
    formatted.sort((a, b) => {
      if (a.hasDate && b.hasDate) {
        const da = parseDate(a.dateLabel) || new Date(0)
        const db = parseDate(b.dateLabel) || new Date(0)
        return db.getTime() - da.getTime()
      }
      if (a.hasDate) return -1
      if (b.hasDate) return 1
      return 0
    })
    setResult(formatted)
    const emptyCount = formatted.filter(g => g.emptyBullets).length
    if (emptyCount > 0) {
      toast.warning(`${emptyCount} gig${emptyCount > 1 ? 's' : ''} flagged: no bullet points found.`)
    } else {
      toast.success(`Formatted ${formatted.length} gig${formatted.length > 1 ? 's' : ''}.`)
    }
  }, [raw])

  const allText = useMemo(() => {
    return result.map(g => {
      const header = [g.title, g.company, g.dateLabel].filter(Boolean).join(' — ')
      const bullets = g.bullets.map(b => `• ${b}`).join('\n')
      return `${header}\n${bullets}`
    }).join('\n\n')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your gig notes are parsed and formatted in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="freelance-raw">Paste your raw freelance gigs</Label>
        <Textarea
          id="freelance-raw"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Example:\nMarketing Consultant — Acme Inc.\nJun 2023 – Dec 2023\n- Increased email open rates by 30%\n- Led a team of 3 designers\n\nWeb Developer — Freelance\n2022\n- Built a custom e-commerce site"
          className="min-h-40 min-h-11"
        />
        <p className="text-xs text-muted-foreground">Separate each gig with a blank line. Bullets start with -, •, or *.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Format Gigs</Button>
        {result.length > 0 && (
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(allText)}>
            Copy All
          </Button>
        )}
      </div>
      {result.length > 0 && (
        <div className="space-y-3">
          {result.map((g, idx) => (
            <div key={idx} className="rounded-md border border-border p-3 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{g.title}</p>
                  {g.company && <p className="text-sm text-muted-foreground">{g.company}</p>}
                </div>
                {g.hasDate && <span className="text-sm text-muted-foreground">{g.dateLabel}</span>}
              </div>
              {g.emptyBullets && settings.includeEmptyFlag && (
                <p className="text-xs text-destructive">⚠ No bullet points found — add some.</p>
              )}
              {g.bullets.length > 0 && (
                <ul className="list-disc pl-5 space-y-1">
                  {g.bullets.map((b, bi) => (
                    <li key={bi} className="text-sm">{b}</li>
                  ))}
                </ul>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11"
                onClick={() => {
                  const text = `${g.title}${g.company ? ` — ${g.company}` : ''}${g.hasDate ? ` — ${g.dateLabel}` : ''}\n${g.bullets.map(b => `• ${b}`).join('\n')}`
                  copyWithFeedback(text)
                }}
              >
                Copy Entry
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
