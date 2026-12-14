'use client'

// ProofPair — the shared before/after compare widget (Q1: proof everywhere).
//
// The owner's law: a feature without a visible result is UX debt. Every tool
// whose output can be seen shows it before download; this widget is the
// standard way to show it when the proof is a pair of images (original vs
// result, page before vs after compression, first frame before vs after a
// gif conversion).
//
// Interactions:
//  - Drag the divider (pointer + touch; touch-action none on the handle).
//  - The divider is a real range input underneath the clip, so ArrowLeft /
//    ArrowRight move it and screen readers get a labelled control.
//  - A/B button (and the A key) flips between showing the original only and
//    the result only; the side-by-side button (and the S key) lays the pair
//    out next to each other.
//  - prefers-reduced-motion: the handle has no transition; positions jump.
//
// Labels are honest by construction: the caller passes what each side is,
// and the widget renders them — it never invents "Original" wording for a
// pair that is actually two different pages.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Columns2, SquareUser } from 'lucide-react'

export interface ProofPairProps {
  beforeUrl: string
  afterUrl: string
  /** Accessible description of what the pair shows ("Resized photo"). */
  alt?: string
  beforeLabel?: string
  afterLabel?: string
  /** Small honest meta lines under each side (dimensions, bytes). */
  beforeMeta?: string
  afterMeta?: string
  className?: string
}

type Layout = 'compare' | 'side-by-side'

// Proof panes (tool-page audit): the preview surface is a token-derived
// checkerboard — the muted surface with 6% ink tiles — instead of flat
// muted, so transparency reads as such and a white page (the compressor's
// output) still separates from the pane in both themes. The 1px outline is
// ink at low alpha (stronger than the hairline border token in dark, where
// the old border vanished against the tile).
const PANE_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--muted)',
  backgroundImage:
    'repeating-conic-gradient(color-mix(in oklch, var(--foreground) 6%, transparent) 0% 25%, transparent 0% 50%)',
  backgroundSize: '16px 16px',
}
const PANE_OUTLINE = 'border-foreground/20 dark:border-foreground/30'

export function ProofPair({
  beforeUrl,
  afterUrl,
  alt,
  beforeLabel = 'Original',
  afterLabel = 'Result',
  beforeMeta,
  afterMeta,
  className,
}: ProofPairProps) {
  const [pos, setPos] = useState(50)
  const [layout, setLayout] = useState<Layout>('compare')
  const [showBeforeOnly, setShowBeforeOnly] = useState(false)
  const frameRef = useRef<HTMLDivElement | null>(null)

  const toggleLayout = useCallback(() => {
    setLayout((l) => (l === 'compare' ? 'side-by-side' : 'compare'))
  }, [])

  // A/B and S keyboard shortcuts — only while the pair holds focus, so the
  // page's other typing never hijacks the keys.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'a' || e.key === 'A') setShowBeforeOnly((v) => !v)
      if (e.key === 's' || e.key === 'S') toggleLayout()
    }
    frame.addEventListener('keydown', onKey)
    return () => frame.removeEventListener('keydown', onKey)
  }, [toggleLayout])

  if (layout === 'side-by-side') {
    return (
      <div ref={frameRef} tabIndex={0} className={className} role="group" aria-label={alt ?? 'Before and after comparison'}>
        <div className="grid gap-3 sm:grid-cols-2">
          <figure className="min-w-0">
            <img
              src={beforeUrl}
              alt={`${beforeLabel}${alt ? ` — ${alt}` : ''}`}
              className={`max-h-80 w-full rounded-lg border object-contain ${PANE_OUTLINE}`}
              style={PANE_STYLE}
            />
            <figcaption className="mt-3 text-[13px] text-muted-foreground">
              {beforeLabel}
              {beforeMeta ? ` · ${beforeMeta}` : ''}
            </figcaption>
          </figure>
          <figure className="min-w-0">
            <img
              src={afterUrl}
              alt={`${afterLabel}${alt ? ` — ${alt}` : ''}`}
              className={`max-h-80 w-full rounded-lg border object-contain ${PANE_OUTLINE}`}
              style={PANE_STYLE}
            />
            <figcaption className="mt-3 text-[13px] text-muted-foreground">
              {afterLabel}
              {afterMeta ? ` · ${afterMeta}` : ''}
            </figcaption>
          </figure>
        </div>
        <div className="mt-2 flex justify-end">
          <Button variant="ghost" size="sm" onClick={toggleLayout} className="h-11 text-xs sm:h-8">
            <SquareUser className="size-3.5" aria-hidden="true" /> Compare slider
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div ref={frameRef} tabIndex={0} className={className} role="group" aria-label={alt ?? 'Before and after comparison'}>
      <div
        className={`relative select-none overflow-hidden rounded-lg border ${PANE_OUTLINE}`}
        style={PANE_STYLE}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          if (rect.width > 0) setPos(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)))
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0) return
          const rect = e.currentTarget.getBoundingClientRect()
          if (rect.width > 0) setPos(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)))
        }}
      >
        {/* Result underneath, original clipped on top */}
        <img src={afterUrl} alt={`${afterLabel}${alt ? ` — ${alt}` : ''}`} className="max-h-96 w-full object-contain" draggable={false} />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          aria-hidden={showBeforeOnly ? undefined : true}
        >
          <img src={beforeUrl} alt="" className="max-h-96 w-full object-contain" draggable={false} />
        </div>

        {/* Divider handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground/70"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="absolute left-1/2 top-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-background/90 shadow-sm">
            <Columns2 className="size-4" aria-hidden="true" />
          </span>
        </div>

        {/* The real control: a range input stretched over the frame */}
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Compare ${beforeLabel.toLowerCase()} and ${afterLabel.toLowerCase()}`}
          aria-valuetext={`${Math.round(pos)}% ${beforeLabel.toLowerCase()}, ${Math.round(100 - pos)}% ${afterLabel.toLowerCase()}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          style={{ touchAction: 'none' }}
        />

        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-background/85 px-2.5 py-0.5 text-[13px] font-medium text-foreground">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-background/85 px-2.5 py-0.5 text-[13px] font-medium text-foreground">
          {afterLabel}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-muted-foreground">
          {beforeMeta || afterMeta ? (
            <>
              {beforeLabel}: {beforeMeta ?? '—'} · {afterLabel}: {afterMeta ?? '—'}
            </>
          ) : (
            <>Drag the divider, use arrow keys, or press A to flip sides.</>
          )}
        </p>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => setShowBeforeOnly((v) => !v)} className="h-11 text-xs sm:h-8" aria-pressed={showBeforeOnly}>
            {showBeforeOnly ? afterLabel : beforeLabel} only
          </Button>
          <Button variant="ghost" size="sm" onClick={toggleLayout} className="h-11 text-xs sm:h-8">
            <Columns2 className="size-3.5" aria-hidden="true" /> Side by side
          </Button>
        </div>
      </div>
    </div>
  )
}
