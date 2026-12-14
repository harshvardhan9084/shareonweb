'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'

// The owner's standing rule: follow the OS color-scheme first. A first-time
// visitor gets their system preference (defaultTheme="system"), and the
// stored choice cycles light -> dark -> system, so "system" is a real,
// reachable setting — not a fallback. next-themes keeps the choice under its
// default "theme" storage key; no custom key is set anywhere.
export type ThemeChoice = 'light' | 'dark' | 'system'

export const THEME_CYCLE: Record<
  ThemeChoice,
  { next: ThemeChoice; label: string; Icon: typeof Sun }
> = {
  light: { next: 'dark', label: 'Theme: light — click for dark', Icon: Sun },
  dark: { next: 'system', label: 'Theme: dark — click for system', Icon: Moon },
  system: { next: 'light', label: 'Theme: system — click for light', Icon: Monitor },
}

// next-themes reports the stored selection via `theme` ("system" when the
// visitor has not overridden their OS); anything unexpected or unset means
// "follow the system".
export function normalizeThemeChoice(theme: string | undefined): ThemeChoice {
  return theme === 'light' || theme === 'dark' ? theme : 'system'
}

const emptySubscribe = () => () => {}

// R30: reactive dark-mode read that does not depend on next-themes' context
// timing. The provider flips the html class from an inline head script BEFORE
// hydration, but its React context can lag one effect cycle behind — charts
// that render ink from resolvedTheme stayed light-ink on first dark load.
// Reading the class attribute directly is deterministic: server snapshot says
// light (matches prerendered HTML), the client snapshot is already true on the
// first hydration pass, and the MutationObserver catches later toggles.
function subscribeHtmlClass(cb: () => void) {
  const obs = new MutationObserver(cb)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => obs.disconnect()
}

export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribeHtmlClass,
    () => document.documentElement.classList.contains('dark'),
    () => false,
  )
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  )
}

export function ThemeToggle() {
  // The SELECTED setting, not the resolved one: the Monitor icon must stay
  // visible while "system" is chosen, and resolvedTheme would collapse that
  // choice into plain light/dark.
  const { theme, setTheme } = useTheme()
  // false during SSR/hydration, true afterwards — no setState-in-effect needed.
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  // Hydration-safe placeholder: the same button box on server and first client
  // render, with a neutral glyph instead of a theme guess (system, light and
  // dark visitors all see this for one frame — no wrong icon, no label lie).
  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="size-11 sm:size-9" disabled>
        <span
          className="size-4 rounded-full border border-muted-foreground/40"
          aria-hidden="true"
        />
      </Button>
    )
  }

  const choice = normalizeThemeChoice(theme)
  const { next, label, Icon } = THEME_CYCLE[choice]
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 sm:size-9"
      aria-label={label}
      title={label}
      onClick={() => setTheme(next)}
    >
      <Icon className="size-4" aria-hidden="true" />
    </Button>
  )
}
