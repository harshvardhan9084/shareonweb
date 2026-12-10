'use client'

// /feature-request — the flagship invitation (owner directive, R12): "the
// request a tool/feature is the most respected/required contribution for us
// … make that page really engaging and beautiful … make the form from
// 'instant to fill' to 'full control optionally'."
//
// R13 (owner): "the 'optional' tag on a field works much better than fields
// hidden in a 'advance' button!" — so the form is now FLAT: every field
// visible at once, required-ness carried by the tag on the label instead of
// progressive disclosure. One field is marked (required); everything else
// wears an honest (optional) and can be skipped past. Nothing is hidden, so
// a first-time visitor sees the full shape of their ask in one glance — and
// a power user never has to hunt for a control they were told exists.
//
// The page's one job: make any visitor believe the service is not limited to
// today's catalog — the developer is here to serve, and will build whatever
// they need. The honest submission pipeline stays: a prefilled GitHub issue
// on the open repo, or a copyable draft — nothing is hidden, no account is
// required beyond GitHub's own.

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { ContentShell, ProseH2, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { GITHUB_REPO_URL, SITE_URL, LIVE_TOOL_COUNT } from '@/lib/site'
import { toast } from 'sonner'
import {
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Clock,
  HeartHandshake,
  Sparkles,
} from 'lucide-react'

const AREAS = [
  'A brand-new tool',
  'Share & sessions (files, text, screens, calls)',
  'An existing tool — it needs something',
  'The keyboard / accessibility',
  'Search & discovery',
  'Something else',
] as const

const PROMISES = [
  {
    icon: GitBranch,
    title: 'Built in the open',
    body: 'Your request becomes a public issue, the work happens in a public repo, and every batch lands with a dated changelog entry. You can watch it happen.',
  },
  {
    icon: HeartHandshake,
    title: 'You get the credit',
    body: 'Tools that start as requests say so — in the changelog and on the tool page, with your name or handle if you want it there.',
  },
  {
    icon: Clock,
    title: 'Small asks ship fast',
    body: 'A one-evening tool clears the bar as long as it does a real job in the browser and keeps your data on your device. No ask is too small.',
  },
] as const

const related: RelatedEntry[] = [
  {
    href: '/roadmap',
    label: 'The roadmap',
    note: 'What is planned and what just shipped — your request joins this list the moment it is understood.',
  },
  {
    href: '/changelog',
    label: 'The changelog',
    note: 'Every batch with a date, including the tools that started as requests. The diary of the whole site.',
  },
  {
    href: '/contact',
    label: 'Direct contact',
    note: 'Prefer to just talk? The contact page reaches me directly, and the links page has my Telegram and Instagram for plain chat.',
  },
]

const REPORT_HANDOFF_KEY = 'sow.report.tool.v1'

export function FeatureRequestView() {
  // Every field, one flat form. The tag on the label (required/optional)
  // carries the weight — no accordion, no hidden panel (R13).
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [area, setArea] = useState<string>(AREAS[0])
  const [where, setWhere] = useState<'any' | 'phone' | 'desktop'>('any')
  const [contact, setContact] = useState('')
  const [credit, setCredit] = useState(true)
  const [copied, setCopied] = useState(false)

  // R29: the one-shot handoff from a tool page's "Report a problem". The
  // tool travels by sessionStorage (the flat views carry no query params);
  // consumed on first mount through the repo's deferred-check pattern, then
  // removed so a later manual visit starts clean.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem(REPORT_HANDOFF_KEY)
        if (!raw) return
        window.sessionStorage.removeItem(REPORT_HANDOFF_KEY)
        const parsed = JSON.parse(raw) as { id?: string; name?: string; href?: string }
        if (!parsed?.name) return
        const existing = 'An existing tool — it needs something'
        if (AREAS.includes(existing)) setArea(existing)
        setTitle(`Problem in ${parsed.name}`)
        setDetails(
          `I was on ${parsed.href ?? `/${parsed.id ?? ''}`} and something did not work as expected.\n\nWhat happened: `,
        )
      } catch {
        // A malformed handoff must never break the form.
      }
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const issueUrl = useMemo(() => {
    const params = new URLSearchParams()
    params.set('title', title.trim() ? `[${area}] ${title.trim()}` : `[${area}] Tool request`)
    const body = [
      '## The job I am trying to get done',
      details.trim() || '(describe it in a line or two — the job matters more than the solution)',
      '',
      '## What should exist',
      title.trim() || '(one line: the tool or change you are asking for)',
      '',
      '## Where I need it',
      `- Area: ${area}`,
      `- Device: ${where === 'any' ? 'phone and desktop, whatever works' : where}`,
      contact.trim() ? `- Reach me at: ${contact.trim()}` : '- Reach me at: (not given — issue replies only)',
      `- Credit: ${credit ? 'yes, credit me in the changelog' : 'prefer no credit'}`,
      '',
      '## Context',
      `- Filed from: ${SITE_URL}/feature-request`,
      `- Site: ShareOnWeb — ${LIVE_TOOL_COUNT} free browser tools (instant + live sessions), no accounts`,
    ].join('\n')
    params.set('body', body)
    return `${GITHUB_REPO_URL}/issues/new?${params.toString()}`
  }, [title, area, details, where, contact, credit])

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(issueUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
      toast.success('The ready-to-file request URL is on your clipboard.')
    } catch {
      toast.error('The clipboard refused — select and copy from the preview instead.')
    }
  }

  const ready = title.trim().length > 2 || details.trim().length > 3

  return (
    <ContentShell
      wide
      eyebrow="Request a tool or feature"
      title="You ask. I build it."
      description={`ShareOnWeb is not limited to the ${LIVE_TOOL_COUNT} tools it has today — and it is not limited to the tools I happen to want. I am Harsh Vardhan, I built this site to serve you, and the catalog grows around what you need. Describe the job; the tool follows.`}
    >
      {/* The three promises — why an ask here is worth 30 seconds. */}
      <div className="grid gap-3 sm:grid-cols-3">
        {PROMISES.map((p) => (
          <div key={p.title} className="rounded-xl border bg-card p-4">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
              <p.icon className="size-4.5 text-primary" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-sm font-semibold">{p.title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{p.body}</p>
          </div>
        ))}
      </div>

      {/* The form: flat, honest, one glance = the whole shape of the ask.
          Only the one-line title is (required); every other field wears an
          (optional) tag and can be skipped — but none of them is hidden. */}
      <div className="rounded-xl border bg-muted/30 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.01em]">
            <Sparkles className="size-4.5 text-primary" aria-hidden="true" />
            The 30-second ask
          </h2>
          <span className="text-xs text-muted-foreground">
            one field required — every other field is optional, and none is hidden
          </span>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="fr-title" className="text-sm">
              What should exist?{' '}
              <span className="font-medium text-primary">(required — one line)</span>
            </Label>
            <Input
              id="fr-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Extract pages 3–7 from a PDF as separate files"
              className="mt-1.5 h-12 bg-card text-[15px]"
              maxLength={120}
            />
          </div>
          <div>
            <Label htmlFor="fr-details" className="text-sm">
              The job behind it{' '}
              <span className="text-muted-foreground">(optional — but this is what I really read)</span>
            </Label>
            <Textarea
              id="fr-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={'I receive PDFs that only need pages 3–7. Today I…'}
              className="mt-1.5 min-h-24 bg-card"
              maxLength={2000}
            />
          </div>

          {/* The optional half — all visible, all skippable, each with its
              tag. Desktop lays them in two columns so the form stays short. */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fr-area" className="text-sm">
                Which part of the site? <span className="text-muted-foreground">(optional)</span>
              </Label>
              <select
                id="fr-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="fr-where" className="text-sm">
                Where do you need it? <span className="text-muted-foreground">(optional)</span>
              </Label>
              <select
                id="fr-where"
                value={where}
                onChange={(e) => setWhere(e.target.value as typeof where)}
                className="mt-1.5 h-11 w-full rounded-md border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              >
                <option value="any">Phone and desktop, whatever works</option>
                <option value="phone">Mainly my phone</option>
                <option value="desktop">Mainly my desktop</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="fr-contact" className="text-sm">
                Reach me at <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="fr-contact"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Telegram handle, email, or leave it empty — issue replies reach you too"
                className="mt-1.5 bg-card"
                autoComplete="email"
                maxLength={120}
              />
            </div>
            <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={credit}
                onChange={(e) => setCredit(e.target.checked)}
                className="mt-1 size-4 accent-[var(--primary)]"
              />
              <span className="text-muted-foreground">
                Credit me when this ships{' '}
                <span className="text-muted-foreground/80">(optional — untick to stay unnamed)</span>
                <span className="mt-0.5 block text-xs">
                  I&apos;ll put your name or handle in the changelog entry and on the tool page.
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* What actually gets filed — visible before the click. */}
        <div className="mt-5 rounded-lg border bg-card p-4">
          <p className="text-sm font-medium">What happens when you press the button</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            A pre-filled request opens on{' '}
            <span className="font-mono">
              {GITHUB_REPO_URL.replace('https://github.com/', 'github.com/')}
            </span>{' '}
            — your words, the area, the device, and this page as context. Review it there and
            press GitHub&apos;s own submit. No account with me, no email list — just GitHub,
            which is free.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button asChild>
              <a href={issueUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" />
                {ready ? 'Send my request on GitHub' : 'Open the request form'}
              </a>
            </Button>
            <Button variant="outline" className="bg-transparent" onClick={() => void copyDraft()}>
              {copied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy the ready-to-send link'}
            </Button>
          </div>
          <ProseMeta>
            {ready
              ? undefined
              : 'Tip: one sentence is enough — I can ask follow-ups on the issue itself.'}
          </ProseMeta>
        </div>
      </div>

      {/* The story — why this page is the most respected contribution. */}
      <div className="space-y-3">
        <ProseH2>Every tool here started exactly like this</ProseH2>
        <ProseP>
          Nobody asked for &quot;a website with a hundred tools&quot;. Someone needed to get
          photos and clips from a phone to a laptop without hunting for a USB cable —
          that became the Share tool. Someone needed to check a PDF before printing it
          at a shop — that became the viewer. The catalog is not my product list; it is
          a pile of answered requests, mine and other people&apos;s.
        </ProseP>
        <ProseP>
          So this is the most valuable thing you can give this site — more than a star, more
          than a share: a described job. Even if you are not sure it makes sense as a tool,
          even if you think someone must have built it already. Try me. The bar is simple: it
          must do the whole job in the browser and keep your data on your device. If your
          request clears it, it gets built, it gets dated, and you get the credit.
        </ProseP>
        <ProseP>
          And if you would rather just talk it through first — the contact page and Telegram
          both reach me directly. I read everything myself; there is no team, no queue robot,
          no &quot;we&apos;ll consider it&quot; black hole.
        </ProseP>
      </div>

      <RelatedBox title="Where requests go" links={related} columns={3} />
    </ContentShell>
  )
}
