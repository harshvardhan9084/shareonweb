// The loading fallback for the two code-split tool views (InstantSurface,
// AppLandingView — the dynamic() boundaries in app-shell.tsx that serve every
// tool page). The old shared ViewLoading was a bare centered "Loading…" that
// collapsed the page and pulled the footer up on a cold tool load; this
// skeleton instead mirrors a tool page's real top — breadcrumb line, icon
// square + title, the chips row, then the working card dashed to echo the
// DropZone most tools open with — so the swap lands as a shape-match instead
// of a reflow. Skeletons only: no spinners, no text (same rule as the search
// route's loading boundary). Non-tool views keep the generic ViewLoading.

import { Skeleton } from '@/components/ui/skeleton'

export function ToolViewSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* the breadcrumb row */}
      <Skeleton className="h-3 w-56" />
      {/* icon square + page title */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Skeleton className="size-11 shrink-0 rounded-xl" />
        <Skeleton className="h-7 w-64 max-w-full" />
      </div>
      {/* the chips row (pin / share / embed / instant / report) */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      {/* the working card — dashed to echo the shared DropZone */}
      <Skeleton className="mt-6 h-64 w-full rounded-xl border-2 border-dashed" />
    </div>
  )
}
