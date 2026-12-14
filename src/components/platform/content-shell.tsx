'use client'

// Shared chrome for the flat content pages (about, blog, privacy, …): one
// container, one type scale, consistent spacing — the pages differ only in
// their content. Prose helpers keep the long pages honest and readable.

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { BrandMark } from '@/components/platform/app-icon'
import { SITE_TAGLINE } from '@/lib/site'

export function ContentShell({
  eyebrow,
  title,
  description,
  children,
  className,
  wide = false,
  /** R12 "similar" boxes: every page dead-ends into related places. When
   * given, a RelatedBox renders after the children. */
  related,
  relatedTitle = 'Related on this site',
}: {
  eyebrow: ReactNode
  title: string
  description?: string
  children: ReactNode
  className?: string
  wide?: boolean
  related?: RelatedEntry[]
  relatedTitle?: string
}) {
  return (
    <article
      className={cn(
        'mx-auto w-full px-4 py-12 sm:py-16',
        wide ? 'max-w-5xl' : 'max-w-3xl',
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">
        {title}
      </h1>
      {/* The persistent tagline (R12): the same invitation on every page type,
          so whoever lands here — human or AI reading for a human — always
          arrives with the full context of what ShareOnWeb is. */}
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <BrandMark className="size-3.5" aria-hidden="true" />
        <span>
          {/* /85 over the page paper (was /75): 12px byline ink measured
              3.38:1 in light mode — one alpha step clears AA, both modes. */}
          <span className="font-medium text-foreground/85">ShareOnWeb</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          {SITE_TAGLINE}
        </span>
      </p>
      {description && (
        <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-10 space-y-10">{children}</div>
      {related && related.length > 0 && (
        <RelatedBox title={relatedTitle} links={related} columns={3} className="mt-12" />
      )}
    </article>
  )
}

export function ProseH2({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      className="scroll-mt-20 font-display text-xl font-semibold tracking-[-0.01em] sm:text-2xl"
    >
      {children}
    </h2>
  )
}

export function ProseH3({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h3
      id={id}
      className="scroll-mt-20 text-base font-semibold tracking-tight text-foreground"
    >
      {children}
    </h3>
  )
}

export function ProseP({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('text-pretty leading-relaxed text-muted-foreground', className)}>
      {children}
    </p>
  )
}

export function ProseUL({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 text-muted-foreground">
          <span className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-primary/70" aria-hidden="true" />
          <span className="text-pretty leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function ProseMeta({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">{children}</p>
  )
}
