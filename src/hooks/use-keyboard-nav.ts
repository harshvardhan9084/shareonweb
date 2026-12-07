'use client'

// The keyboard layer: single keys, the two-letter g-sequences, and the
// shortcuts sheet — so most navigation works with standard buttons, no mouse.
// Rules of engagement:
// - never fires while typing (input/textarea/select/contentEditable);
// - never fires with a modifier held (except ?, which IS Shift+/);
// - single keys are deliberately few: every tool page is full of inputs, and
//   each extra hotkey is a chance to swallow a character the user meant to
//   type. The command palette (⌘K) covers the long tail.

import { useEffect } from 'react'
import { create } from 'zustand'
import { usePlatform } from '@/lib/store'
import { useCommandPalette } from '@/components/platform/command-palette'
import { useMenu } from '@/components/platform/header'

interface ShortcutsStore {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useShortcuts = create<ShortcutsStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

const G_SEQUENCE_WINDOW_MS = 700

// Shortcut-opened overlays (? sheet, ⌘K palette, m menu) restore focus to the
// pre-open activeElement on close — which is <body> when a bare key press
// opened them, stranding keyboard users. Seed a sensible return target before
// the overlay captures focus: #main is focusable (tabIndex={-1}) and sits at
// the top of the content. Exported for the palette's own ⌘K handler.
export function seedOverlayReturnFocus() {
  if (typeof document === 'undefined') return
  if (document.activeElement !== document.body) return
  document.getElementById('main')?.focus({ preventScroll: true })
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

export function useKeyboardNav() {
  useEffect(() => {
    let gPending = false
    let gTimer: ReturnType<typeof setTimeout> | null = null

    const clearG = () => {
      gPending = false
      if (gTimer) {
        clearTimeout(gTimer)
        gTimer = null
      }
    }

    const onKey = (e: KeyboardEvent) => {
      // Modifier chords other than ? are left to the browser and the app.
      if (e.metaKey || e.ctrlKey || e.altKey) {
        if (e.key === '?' && e.shiftKey) {
          e.preventDefault()
          seedOverlayReturnFocus()
          useShortcuts.getState().setOpen(true)
        }
        return
      }
      if (isTypingTarget(e.target)) return

      // ? is Shift+/ — the standard "help" key on qwerty and dvorak alike.
      if (e.key === '?') {
        e.preventDefault()
        seedOverlayReturnFocus()
        useShortcuts.getState().setOpen(true)
        return
      }

      // Two-letter sequences: g then h/s/c. A second g cancels cleanly.
      if (gPending) {
        clearG()
        if (e.key === 'h' || e.key === 's' || e.key === 'c') {
          e.preventDefault()
          // The palette and menu must not stay open over the new view.
          useCommandPalette.getState().setOpen(false)
          useMenu.getState().setOpen(false)
          const shell = usePlatform.getState()
          if (e.key === 'h') shell.navigate({ name: 'home' })
          else if (e.key === 's') shell.navigate({ name: 'sessions' })
          else shell.navigate({ name: 'help' })
        }
        return
      }
      if (e.key === 'g') {
        gPending = true
        gTimer = setTimeout(clearG, G_SEQUENCE_WINDOW_MS)
        return
      }

      switch (e.key) {
        case '/':
        case 's': {
          const search = document.getElementById('tool-search')
          if (search) {
            e.preventDefault()
            search.focus()
          }
          break
        }
        case 't': {
          const tools = document.getElementById('the-tools')
          if (tools) {
            e.preventDefault()
            // Honor the OS reduced-motion setting (the CSS clamp cannot reach
            // a JS-specified behavior).
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            tools.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
          }
          break
        }
        case 'm': {
          if (!useMenu.getState().open) {
            e.preventDefault()
            seedOverlayReturnFocus()
            useMenu.getState().setOpen(true)
          }
          break
        }
        default:
          break
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      clearG()
    }
  }, [])
}
