'use client'

// /changelog — every shipped batch, dated from the git history (the commit
// lines are the source of truth; nothing invented here).

import { ContentShell, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { CHANGELOG } from '@/lib/changelog'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'

export function ChangelogView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <ContentShell
      related={SITE_RELATED["changelog"]}
      eyebrow="Changelog"
      title="Everything that shipped, in order"
      description="One entry per batch, dated from the repository history. The catalog went from launch past the 100-tool mark to today — this is the record of how."
    >
      <ol className="relative space-y-8 border-l pl-6">
        {CHANGELOG.map((entry) => (
          <li key={`${entry.date}-${entry.title}`} className="relative">
            <span
              className="absolute -left-[1.72rem] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary"
              aria-hidden="true"
            />
            <p className="font-mono text-xs text-muted-foreground">
              <time dateTime={entry.date}>{entry.date}</time>
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-[-0.01em]">
              {entry.title}
            </h2>
            <ul className="mt-2.5 space-y-2">
              {entry.items.map((item, i) => (
                <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <span className="mt-[0.5rem] size-1 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <ProseMeta>
        New batches land on this page the day they ship. Want to steer what ships
        next?{' '}
        <button
          onClick={() => navigate({ name: 'feature-request' })}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Suggest a feature
        </button>{' '}
        — the catalog grows around real intentions.
      </ProseMeta>
    </ContentShell>
  )
}
