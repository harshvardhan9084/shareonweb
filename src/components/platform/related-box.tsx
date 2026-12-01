'use client'

// The "similar" box (owner directive, R12): every page carries boxes that
// lead somewhere related — a tool page shows similar tools AND similar
// reads, a blog post shows similar articles AND the tools it talks about, a
// theme page shows similar themes. One component so the shape stays
// consistent everywhere. Every entry is a real anchor (hover shows the URL,
// right-click offers a new tab, plain click stays in the SPA) with one
// self-contained line of context — the SERP zero-context rule applies inside
// boxes too: a snippet must make sense without the page around it.

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView, usePlatform } from '@/lib/store'

export interface RelatedEntry {
  href: string
  label: string
  /** The self-contained context line under the label. */
  note: string
  icon?: ReactNode
  /** Optional small badge (live count, read time, …). */
  badge?: string
}

export function RelatedBox({
  title,
  links,
  columns = 3,
  className,
}: {
  title: string
  links: RelatedEntry[]
  columns?: 2 | 3
  className?: string
}) {
  return (
    <section className={cn('mt-10 scroll-mt-20', className)} aria-label={title}>
      <h2 className="font-display text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      <ul
        className={cn(
          'mt-3 grid gap-3',
          columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
        )}
      >
        {links.map((l) => (
          <li key={l.href}>
            <a
              {...spaAnchorProps(l.href, () => navigateView(l.href))}
              className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {l.icon && (
                <span className="mb-2 flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  {l.icon}
                </span>
              )}
              <span className="flex items-center gap-2 text-sm font-medium leading-snug">
                {l.label}
                {l.badge && (
                  <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                    {l.badge}
                  </span>
                )}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                {l.note}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
