'use client'

// The keyboard shortcuts sheet (? or Shift+/): every standard-button
// navigation the app offers, in one dialog. Mounted once in the app shell.

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useShortcuts } from '@/hooks/use-keyboard-nav'

const GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: 'Get around',
    items: [
      ['/ or s', 'Focus the search box (on Discover)'],
      ['t', 'Jump to the tool catalog'],
      ['g then h', 'Discover (home)'],
      ['g then s', 'My Sessions'],
      ['g then c', 'Help Center'],
      ['m', 'Open the menu'],
    ],
  },
  {
    title: 'Do things fast',
    items: [
      ['⌘K / Ctrl K', 'Command palette — start any tool, join a code, jump anywhere'],
      ['Tab / Shift Tab', 'Move focus forward / back'],
      ['Enter / Space', 'Activate the focused control'],
      ['Esc', 'Close the menu, palette or dialog'],
    ],
  },
  {
    title: 'This sheet',
    items: [['?', 'Show or hide keyboard shortcuts']],
  },
]

export function ShortcutsDialog() {
  const open = useShortcuts((s) => s.open)
  const setOpen = useShortcuts((s) => s.setOpen)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Standard buttons only — no extension, no special hardware. Single keys
            never fire while you are typing in a field.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {group.title}
              </p>
              <ul className="divide-y overflow-hidden rounded-lg border">
                {group.items.map(([keys, what]) => (
                  <li key={keys} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <kbd className="min-w-16 shrink-0 rounded border bg-muted px-1.5 py-0.5 text-center font-mono text-xs">
                      {keys}
                    </kbd>
                    <span className="text-muted-foreground">{what}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
