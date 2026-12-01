'use client'

// ShotFrame — the "screenshot-like" objects (owner directive, 2026-11-30,
// borrowed from the fileplume comparison): a browser window with real chrome
// (traffic dots, address pill) framing a hand-composed mini render of the
// product. Pure CSS/SVG with tokens — crisp at any size, honest about being
// stylized previews, and consistent with the permanent palette.

import { AppIcon } from '@/components/platform/app-icon'
import { cn } from '@/lib/utils'
import {
  ArrowRight,
  FileImage,
  FileText,
  Gauge,
  Laptop,
  Lock,
  Smartphone,
} from 'lucide-react'
import type { ReactNode } from 'react'

export function ShotFrame({
  url,
  label,
  className,
  bodyClassName,
  children,
}: {
  url: string
  label?: string
  className?: string
  bodyClassName?: string
  children: ReactNode
}) {
  return (
    <figure
      className={cn(
        'overflow-hidden rounded-xl border bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 motion-reduce:transition-none',
        className,
      )}
    >
      <figcaption className="flex items-center gap-2 border-b bg-muted/60 px-3 py-2">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-destructive/60" />
          <span className="size-2.5 rounded-full bg-warning" />
          <span className="size-2.5 rounded-full bg-positive/70" />
        </span>
        <span className="ml-0.5 flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-background px-2">
          <Lock className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate font-mono text-[11px] leading-none text-muted-foreground">
            {url}
          </span>
        </span>
        {label && (
          <span className="hidden shrink-0 text-[11px] font-medium text-muted-foreground sm:block">
            {label}
          </span>
        )}
      </figcaption>
      <div className={cn('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </figure>
  )
}

/* ------------------------------------------------------------ mini renders */

const TOOL_CHIPS = [
  { icon: 'transfer', name: 'Share', tag: 'live' },
  { icon: 'qr', name: 'QR Studio', tag: 'instant' },
  { icon: 'image', name: 'Image Kit', tag: 'instant' },
  { icon: 'file-json', name: 'JSON', tag: 'instant' },
  { icon: 'video', name: 'Call', tag: 'live' },
  { icon: 'screencast', name: 'Screen', tag: 'live' },
] as const

export function ShotTools() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {TOOL_CHIPS.map((chip) => (
        <div
          key={chip.name}
          className="flex flex-col items-start gap-1.5 rounded-lg border bg-background/60 p-2.5"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-primary/10">
            <AppIcon name={chip.icon} className="size-4 text-primary" />
          </span>
          <span className="text-xs font-medium leading-none">{chip.name}</span>
          <span className="text-[10px] leading-none text-muted-foreground">{chip.tag}</span>
        </div>
      ))}
    </div>
  )
}

export function ShotShare() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col items-center gap-1.5 rounded-lg border bg-background/60 px-3 py-3">
        <Laptop className="size-5 text-primary" aria-hidden="true" />
        <span className="text-[10px] font-medium text-muted-foreground">Laptop</span>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-1 text-[11px] font-medium text-foreground">
          photo.jpg <span className="text-muted-foreground">2.4 MB</span>
          <ArrowRight className="size-3 text-primary" aria-hidden="true" />
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-[68%] rounded-full bg-primary" />
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <FileImage className="size-3" aria-hidden="true" /> photo.jpg
          <FileText className="ml-1.5 size-3" aria-hidden="true" /> notes.txt
          <span className="ml-auto tabular-nums">68%</span>
        </div>
      </div>
      <div className="flex flex-col items-center gap-1.5 rounded-lg border bg-background/60 px-3 py-3">
        <Smartphone className="size-5 text-primary" aria-hidden="true" />
        <span className="text-[10px] font-medium text-muted-foreground">Phone</span>
      </div>
    </div>
  )
}

/* A fixed, hand-drawn 11×11 matrix — decorative, deterministic, never random
   at runtime. Corner finders included so it reads as a QR. */
const QR_MATRIX = [
  '11111110101',
  '10000010110',
  '10111010011',
  '10111010101',
  '10111010110',
  '10000010101',
  '11111110110',
  '00000000101',
  '11010110011',
  '01001101010',
  '11010110110',
]

export function ShotQR() {
  return (
    <div className="flex items-center gap-4">
      <div
        className="grid shrink-0 grid-cols-11 gap-px rounded-md border bg-background p-2"
        role="img"
        aria-label="Stylized QR code preview"
      >
        {QR_MATRIX.flatMap((row, y) =>
          row.split('').map((cell, x) => (
            <span
              key={`${y}-${x}`}
              className={cn(
                'size-1.5 rounded-[1px] sm:size-2',
                cell === '1' ? 'bg-foreground/85' : 'bg-transparent',
              )}
            />
          )),
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <p className="text-xs font-medium">Scan to join</p>
        <p className="font-mono text-lg font-semibold tracking-[0.18em] text-primary">
          7K2-T29
        </p>
        <p className="text-[10px] leading-snug text-muted-foreground">
          The code rides along on every QR — camera join takes a second.
        </p>
      </div>
    </div>
  )
}

const SPEED_BARS = [34, 52, 44, 66, 58, 78, 70, 88, 80, 94, 86, 72]

export function ShotSpeed() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline gap-1.5">
        <Gauge className="size-4 self-center text-primary" aria-hidden="true" />
        <span className="font-mono text-2xl font-semibold tabular-nums">885</span>
        <span className="text-xs text-muted-foreground">Mbps down · 499 up</span>
        <span className="ml-auto rounded-full border bg-background/60 px-2 py-0.5 text-[10px] font-medium text-foreground">
          bufferbloat A
        </span>
      </div>
      <div className="flex h-14 items-end gap-1" aria-hidden="true">
        {SPEED_BARS.map((h, i) => (
          <span
            key={i}
            className={cn(
              'flex-1 rounded-sm',
              i === 9 ? 'bg-primary' : 'bg-primary/30',
            )}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground">
        Measured from this tab — nothing stored, no server in the path.
      </p>
    </div>
  )
}

/* --------------------------------------------------------- hero shot wall */

export function ShotWall() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <ShotFrame url="shareonweb.vercel.app" label="the catalog" className="sm:mt-4">
        <ShotTools />
      </ShotFrame>
      <ShotFrame url="shareonweb.vercel.app/share" label="a live session">
        <ShotShare />
      </ShotFrame>
      <ShotFrame url="shareonweb.vercel.app/qr" label="join by camera" className="sm:mt-4">
        <ShotQR />
      </ShotFrame>
    </div>
  )
}
