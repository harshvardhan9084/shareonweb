// /search/[q] is the one genuinely dynamic route in this scope: seeded
// queries prerender at build, but any other slug (`dynamicParams = true`)
// renders on demand — this boundary covers that window on direct navigation.
//
// The skeleton mirrors SearchView's real layout shape-for-shape (eyebrow,
// h1, refine pill, section heading, card grid) so the swap lands as a
// shape-match instead of a reflow. Skeletons only — no spinners, no text
// fallback — and the header/footer are not faked: they arrive with the
// streamed page (they render inside AppShell, one level below this boundary).

import { Skeleton } from '@/components/ui/skeleton'

// One result-card-shaped block, matching ToolHitCard: icon square + title
// row, two tagline lines, a footer affordance line.
function HitCardSkeleton() {
  return (
    <div className="flex h-full min-h-[132px] flex-col rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="mt-2.5 h-3.5 w-full" />
      <Skeleton className="mt-2 h-3.5 w-4/5" />
      <div className="mt-auto pt-3">
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  )
}

export default function SearchLoading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="sr-only">Loading results…</p>
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-3 h-9 w-64 max-w-full sm:w-96" />
      {/* the refine pill */}
      <Skeleton className="mt-7 h-12 w-full max-w-xl rounded-full" />
      {/* first results section */}
      <Skeleton className="mt-10 h-5 w-24" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <HitCardSkeleton key={i} />
        ))}
      </div>
      {/* second section (categories / reads) */}
      <Skeleton className="mt-9 h-5 w-28" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <HitCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}
