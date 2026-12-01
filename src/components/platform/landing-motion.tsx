'use client'

// The landing's motion layer — the owner asked for the exact stack:
// Lenis (smooth scrolling), GSAP ScrollTrigger (section reveals + the live
// counters) and three.js (a slowly turning share-network constellation
// behind the hero, drawn in the brand's node/edge colors). Three hard rules:
//
//  1. Motion is an enhancement. The SSR HTML ships visible content with the
//     real counter values; JS adds the animation on top. If the dynamic
//     import fails or the visitor prefers reduced motion, the page renders
//     fully and immediately — values included.
//  2. Everything is torn down when the home view unmounts (the SPA swaps
//     views in place), so scroll hijacking never leaks into other pages.
//  3. The constellation pauses when the hero leaves the viewport or the tab
//     hides, and it caps its pixel ratio — a background must never cost
//     battery.
//
// Lenis and GSAP load as normal dynamic chunks. The three.js constellation
// ships as a PREBUILT IIFE (public/hero-net.iife.js — see
// src/standalone/hero-net.ts for the why and the rebuild command), loaded
// with a plain script tag: the dev compiler never sees three's source, the
// browser caches the file, and the scene code is unchanged.
//
// None of this reaches the server bundle or blocks first paint.

import { useEffect, useRef } from 'react'

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/* ------------------------------------------------------------------ */
/* Lenis smooth scrolling                                              */
/* ------------------------------------------------------------------ */

function useLenis() {
  useEffect(() => {
    if (prefersReducedMotion()) return
    let disposed = false
    let cleanup: (() => void) | undefined

    void (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }, { setLenisInstance }] =
        await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
          import('@/lib/lenis-scroll'),
        ])
      if (disposed) return

      gsap.registerPlugin(ScrollTrigger)
      const lenis = new Lenis({
        // The tool cards and category tabs rely on instant response; a slow
        // smoothing factor feels like lag, so keep the lerp tight.
        lerp: 0.12,
        wheelMultiplier: 1,
      })
      setLenisInstance(lenis)

      // Sync Lenis with the GSAP ticker so ScrollTrigger sees one coherent
      // scroll position (the pattern from the Lenis + GSAP integration docs).
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)

      cleanup = () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
        setLenisInstance(null)
        ScrollTrigger.getAll().forEach((st) => st.kill())
      }
    })()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])
}

/* ------------------------------------------------------------------ */
/* ScrollTrigger reveals + the live counters                           */
/* ------------------------------------------------------------------ */

function useRevealsAndCounters() {
  useEffect(() => {
    if (prefersReducedMotion()) return
    let disposed = false
    let cleanup: (() => void) | undefined

    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (disposed) return

      gsap.registerPlugin(ScrollTrigger)

      // Sections marked data-reveal rise in once, when they enter view.
      const revealEls = gsap.utils.toArray<HTMLElement>('[data-reveal]')
      revealEls.forEach((el) => {
        gsap.set(el, { opacity: 0, y: 26 })
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: 'power2.out',
          delay: Number(el.dataset.revealDelay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        })
      })

      // Counters marked data-count-to count from 0 to their (live) value the
      // first time they enter view. The SSR value IS the final value, so
      // reduced-motion and no-JS visitors simply see the truth immediately.
      const counterEls = gsap.utils.toArray<HTMLElement>('[data-count-to]')
      counterEls.forEach((el) => {
        const target = Number(el.dataset.countTo ?? '')
        if (!Number.isFinite(target)) return
        const state = { n: 0 }
        el.textContent = '0'
        gsap.to(state, {
          n: target,
          duration: 1.1,
          ease: 'power1.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          onUpdate: () => {
            el.textContent = String(Math.round(state.n))
          },
        })
      })

      // The mockup's real 3D tilt, scrubbed by scroll (R12: "3D things with
      // scroll"). Subtle by design — it reads as depth, not gimmick — and it
      // scrubs BOTH ways, so scrolling back up reverses the tilt exactly.
      const mock = document.querySelector<HTMLElement>('[data-mockup3d]')
      if (mock) {
        gsap.fromTo(
          mock,
          { rotateX: 5, rotateY: -7, scale: 0.965 },
          {
            rotateX: -4,
            rotateY: 6,
            scale: 1.02,
            ease: 'none',
            scrollTrigger: {
              trigger: mock,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.1,
            },
          },
        )
      }

      // The catalog grid mounts after hydration; recalculate trigger bounds
      // once fonts and the grid have settled.
      const t = window.setTimeout(() => ScrollTrigger.refresh(), 600)
      cleanup = () => {
        window.clearTimeout(t)
        ScrollTrigger.getAll().forEach((st) => st.kill())
        gsap.killTweensOf('*')
      }
    })()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])
}

/* ------------------------------------------------------------------ */
/* The hero constellation (three.js, prebuilt IIFE)                    */
/* ------------------------------------------------------------------ */

interface HeroNetLib {
  mountHeroNet: (
    canvas: HTMLCanvasElement,
    options: { dark: boolean; motion: boolean },
  ) => () => void
}

// One shared <script> for every mount; resolves when HeroNetLib is ready.
let heroNetScript: Promise<HeroNetLib> | null = null

function loadHeroNetLib(): Promise<HeroNetLib> {
  if (!heroNetScript) {
    heroNetScript = new Promise((resolve, reject) => {
      const existing = window.HeroNetLib as HeroNetLib | undefined
      if (existing) {
        resolve(existing)
        return
      }
      const el = document.createElement('script')
      el.src = '/hero-net.iife.js'
      el.defer = true
      el.onload = () => {
        const lib = window.HeroNetLib as HeroNetLib | undefined
        if (lib) resolve(lib)
        else reject(new Error('hero-net.iife.js loaded but HeroNetLib missing'))
      }
      el.onerror = () => reject(new Error('Could not load hero-net.iife.js'))
      document.head.appendChild(el)
    })
  }
  return heroNetScript
}

declare global {
  interface Window {
    HeroNetLib?: HeroNetLib
  }
}

export function HeroNet({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let disposed = false
    let teardown: (() => void) | undefined

    void (async () => {
      try {
        const lib = await loadHeroNetLib()
        if (disposed || !canvas) return
        const dark = document.documentElement.classList.contains('dark')
        // R13: reduced-motion visitors still get the scene — as a still
        // frame. The motion flag (not the mount) is what changes; a
        // constellation that holds still is art, not motion, and it means
        // the 3D layer is visible on EVERY device, including the ones whose
        // OS asks the web to calm down.
        const motion = !prefersReducedMotion()
        teardown = lib.mountHeroNet(canvas, { dark, motion })
      } catch {
        // A failed background scene must never break the page; the hero
        // simply renders without the constellation.
      }
    })()

    return () => {
      disposed = true
      teardown?.()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  )
}

/* ------------------------------------------------------------------ */
/* The ambient wash — three slow color blobs behind the whole page.    */
/* Pure CSS (see globals.css), token-tinted so both themes read well,  */
/* GPU-cheap, and visible even when WebGL is unavailable: the landing   */
/* never again sits on a flat wall of white.                            */
/* ------------------------------------------------------------------ */

export function AmbientBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-20 overflow-hidden" aria-hidden="true">
      <div
        className="sow-blob-a absolute -left-[15%] -top-[20%] h-[55vmax] w-[55vmax] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklch, var(--primary) 14%, transparent), transparent 62%)',
        }}
      />
      <div
        className="sow-blob-b absolute -right-[18%] top-[28%] h-[50vmax] w-[50vmax] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklch, var(--positive) 12%, transparent), transparent 62%)',
        }}
      />
      <div
        className="sow-blob-c absolute -bottom-[25%] left-[12%] h-[48vmax] w-[48vmax] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklch, var(--primary) 10%, transparent) 0%, color-mix(in oklch, var(--positive) 8%, transparent) 45%, transparent 70%)',
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */

// Mount once inside the home view. Renders nothing; it just drives the
// motion layer. Both hooks are safe to call even when motion is declined —
// they become no-ops.
export function LandingMotion() {
  useLenis()
  useRevealsAndCounters()
  return null
}
