'use client'

import { AppIcon } from '@/components/platform/app-icon'
import { usePlatform } from '@/lib/store'
import { getCategory, CATEGORY_ACCENT, type AppDef } from '@/lib/registry'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ChevronRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AppCard({ app, compact = false }: { app: AppDef; compact?: boolean }) {
  const openApp = usePlatform((s) => s.openApp)
  const category = getCategory(app.category)
  const live = app.status === 'live'
  const accent = CATEGORY_ACCENT[app.category]

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`${app.name}: ${app.tagline}${live ? '' : ' (coming soon)'}`}
      onClick={() => openApp(app.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openApp(app.id)
        }
      }}
      className={cn(
        'group relative cursor-pointer overflow-hidden transition-[transform,box-shadow,border-color] duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring',
        live
          ? 'hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5 motion-reduce:hover:translate-y-0'
          : 'opacity-95 hover:border-foreground/20',
      )}
      style={
        live
          ? ({ '--card-accent': accent } as React.CSSProperties)
          : undefined
      }
    >
      {/* accent edge on hover for live apps */}
      {live && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] scale-x-0 transition-transform duration-200 motion-reduce:transition-none motion-reduce:scale-x-100 group-hover:scale-x-100"
          style={{ backgroundColor: accent }}
        />
      )}
      <CardContent className={compact ? 'flex items-center gap-3 p-4' : 'p-5'}>
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 motion-reduce:transition-none motion-reduce:group-hover:scale-100 group-hover:scale-105',
              live ? 'text-foreground' : 'bg-muted text-muted-foreground',
            )}
            style={
              live
                ? {
                    backgroundColor: `color-mix(in oklch, ${accent} 12%, white)`,
                    borderColor: `color-mix(in oklch, ${accent} 25%, transparent)`,
                    color: accent,
                  }
                : undefined
            }
          >
            <AppIcon name={app.icon} className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold leading-tight tracking-tight">{app.name}</h3>
              {live ? (
                <Badge className="gap-1 border-0 h-5 px-1.5 text-[10px] font-semibold text-white hover:text-white">
                  <span
                    className="sow-dot-live inline-block size-1.5 rounded-full bg-white"
                    aria-hidden="true"
                  />
                  Live
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="h-5 bg-muted/60 px-1.5 text-[10px] font-medium text-muted-foreground"
                >
                  Coming soon
                </Badge>
              )}
              <span className="sr-only">Category: {category.label}</span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-muted-foreground">
              {app.tagline}
            </p>
            {live && !compact && (
              <p className="mt-2.5 flex items-center gap-1 text-xs font-semibold text-primary transition-opacity motion-reduce:transition-none group-hover:opacity-100">
                Open tool <ChevronRight className="size-3.5 transition-transform motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 group-hover:translate-x-0.5" aria-hidden="true" />
              </p>
            )}
            {!live && !compact && (
              <p className="mt-2.5 flex items-center gap-1 text-xs font-medium text-muted-foreground/80">
                Read what is planned <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
