'use client'

// /feature-request — turns a description into a ready-to-file GitHub issue
// (prefilled title/body on the repo's issue form). No backend exists, so the
// honest paths are: open the issue on GitHub, or copy the draft. Live preview
// of exactly what will be filed, nothing hidden.

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ContentShell, ProseH2, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { GITHUB_REPO_URL, SITE_URL } from '@/lib/site'
import { toast } from 'sonner'
import { Check, Copy, ExternalLink, Lightbulb } from 'lucide-react'

const AREAS = [
  'A brand-new tool',
  'Share & sessions (files, text, screens, calls)',
  'An existing tool — it needs something',
  'The keyboard / accessibility',
  'Search & discovery',
  'Something else',
] as const

export function FeatureRequestView() {
  const [title, setTitle] = useState('')
  const [area, setArea] = useState<string>(AREAS[0])
  const [details, setDetails] = useState('')
  const [copied, setCopied] = useState(false)

  const issueUrl = useMemo(() => {
    const params = new URLSearchParams()
    params.set('title', title.trim() ? `[${area}] ${title.trim()}` : `[${area}] Feature request`)
    const body = [
      '## What I want to do',
      details.trim() || '(describe the job you are trying to get done)',
      '',
      '## Where it should live',
      `- Area: ${area}`,
      '- Suggested address: (optional — e.g. /extract-pages)',
      '',
      '## Context',
      `- Filed from: ${SITE_URL}/feature-request`,
      '- Site: ShareOnWeb — instant web tools + live sessions, no accounts',
    ].join('\n')
    params.set('body', body)
    return `${GITHUB_REPO_URL}/issues/new?${params.toString()}`
  }, [title, area, details])

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(issueUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
      toast.success('The ready-to-file issue URL is on your clipboard.')
    } catch {
      toast.error('The clipboard refused — select and copy from the preview instead.')
    }
  }

  return (
    <ContentShell
      eyebrow="Suggest a feature"
      title="Tell me what is missing"
      description="The catalog grows around real intentions — the search box is built from them, and so is the roadmap. Describe the job you are trying to get done; this page turns it into a ready-to-file GitHub issue on the project repository (a free GitHub account is needed to press the button)."
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="fr-title" className="text-sm">
              One line: what should exist?
            </Label>
            <Input
              id="fr-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Extract pages 3–7 from a PDF as separate files"
              className="mt-1.5 bg-card"
              maxLength={120}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="fr-area" className="text-sm">
              Which part of the site?
            </Label>
            <select
              id="fr-area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="fr-details" className="text-sm">
              The job behind it — the more concrete, the faster it ships
            </Label>
            <Textarea
              id="fr-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={'I receive PDFs that only need pages 3–7. Today I…'}
              className="mt-1.5 min-h-32 bg-card"
              maxLength={2000}
            />
          </div>
        </div>

        <div className="rounded-xl border bg-muted/40 p-4">
          <ProseH2>What gets filed</ProseH2>
          <ProseP className="mt-2 text-sm">
            An issue titled <span className="font-mono text-xs">[{area}] {title.trim() || 'Feature request'}</span>{' '}
            on {GITHUB_REPO_URL.replace('https://github.com/', 'github.com/')} — with your
            details, the area, and this page as context. Nothing else, nothing hidden.
          </ProseP>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button asChild>
              <a href={issueUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" /> Open it on GitHub
              </a>
            </Button>
            <Button variant="outline" className="bg-transparent" onClick={() => void copyDraft()}>
              {copied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy the ready-to-file link'}
            </Button>
          </div>
          <ProseMeta>
            The link opens GitHub’s own issue form with everything prefilled —
            review it there before submitting.
          </ProseMeta>
        </div>
      </div>

      <div className="space-y-3">
        <ProseH2>How suggestions become tools</ProseH2>
        <ProseP>
          Every shipped tool started as a job someone described in plain words. The
          bar is simple: the tool must do the whole job in the browser, keep the data
          on the device, and have an honest answer to “why would someone need this
          weekly?”. Ideas that clear it land in the changelog with a date.
        </ProseP>
      </div>
    </ContentShell>
  )
}
