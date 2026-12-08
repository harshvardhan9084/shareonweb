'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'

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
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  )
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  // false during SSR/hydration, true afterwards — no setState-in-effect needed.
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" aria-label="Toggle theme" className="size-11 sm:size-9" disabled>
        <Sun className="size-4" />
      </Button>
    )
  }
  const isDark = resolvedTheme === 'dark'
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 sm:size-9"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  )
}
