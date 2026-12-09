// The landing's smooth-scroll handle. Lenis takes over window scrolling only
// while the home view is mounted; this tiny holder lets any chrome surface
// (footer sections, header categories, hash deep links) scroll through the
// same instance instead of fighting it with native scrollIntoView. When the
// instance is absent — other views, reduced-motion visitors — callers fall
// back to the browser's own behavior, so nothing ever breaks.

let lenisInstance: { scrollTo: (target: Element | number, options?: Record<string, unknown>) => void } | null = null

export function setLenisInstance(instance: typeof lenisInstance) {
  lenisInstance = instance
}

export function scrollToEl(el: Element | null, offset = -88) {
  if (!el) return
  // Lenis boots asynchronously (dynamic import on the home view). A scroll
  // request that arrives during that boot must not fall back to a native
  // smooth scroll — Lenis's raf loop would fight it and snap back to its own
  // target. So wait a few frames for the instance first; only if it truly
  // never arrives (other views, reduced motion) take the native path.
  const FRAMES_OF_GRACE = 36 // ~600 ms at 60 fps
  const attempt = (framesLeft: number) => {
    if (lenisInstance) {
      lenisInstance.scrollTo(el, { offset, duration: 1.1 })
      return
    }
    if (framesLeft > 0) {
      requestAnimationFrame(() => attempt(framesLeft - 1))
      return
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  attempt(FRAMES_OF_GRACE)
}

/** View changes land at the top — through Lenis when it owns the scroll,
 * native otherwise, so the smooth-scroll layer can never fight the app and
 * resurrect a mid-page offset after navigation. */
export function scrollToTop() {
  scrollToY(0)
}

/** Absolute scroll to a pixel offset, Lenis-aware (popstate restores, view
 * changes). duration: 0 = jump, not glide — these are corrections, not
 * effects. */
export function scrollToY(y: number) {
  if (lenisInstance) {
    lenisInstance.scrollTo(y, { duration: 0 })
  } else if (typeof window !== 'undefined') {
    window.scrollTo(0, y)
  }
}
