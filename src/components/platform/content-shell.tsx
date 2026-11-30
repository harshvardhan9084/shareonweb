'use client'

// Shared chrome for the flat content pages (about, blog, privacy, …): one
// container, one type scale, consistent spacing — the pages differ only in
// their content. Prose helpers keep the long pages honest and readable.

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function ContentShell({
  eyebrow,
  title,
  description,
  children,
  className,
  wide = false,
}: {
  eyebrow: ReactNode
  title: string
  description?: string
  children: ReactNode
  className?: string
  wide?: boolean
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
      {description && (
        <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-10 space-y-10">{children}</div>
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
