// Native scrolling helpers. (R15: Lenis is gone — the owner measured a
// stutter on most scrolls and every scroll-hijacking layer was removed with
// it. The browser's own scrolling is the smoothest thing on a phone; nothing
// competes with it anymore.) The call sites keep the same functions: footer
// sections, hash deep links, view changes and popstate restores all land
// exactly where they did, just through the platform's native path.

// Respect the OS reduced-motion setting: the CSS clamp (`scroll-behavior:
// auto !important`) cannot reach a JS-specified behavior, so the explicit
// 'smooth' is downgraded to 'auto' when the user asked for less motion.
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function scrollToEl(el: Element | null, offset = -88) {
  if (!el) return
  // The header is sticky, so a plain scrollIntoView would tuck the target
  // under it — scroll the window with the same offset the smooth layer used.
  const y = el.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top: Math.max(y, 0), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/** View changes land at the top — instantly, as a correction, not an effect. */
export function scrollToTop() {
  scrollToY(0)
}

/** Absolute scroll to a pixel offset. duration-0 semantics: a jump, not a
 * glide — these are corrections (popstate restores, view changes). */
export function scrollToY(y: number) {
  if (typeof window !== 'undefined') {
    window.scrollTo(0, y)
  }
}
