'use client'

// The keyboard shortcuts dialog (?): the global keys the shell actually
// answers to, in one honest table. The shell renders it and passes
// open/onOpenChange; the open state itself lives in the useShortcuts store
// (use-keyboard-nav) because the ? key, the footer link, the How-to-use page
// and the command palette all write that store. Rows document only bindings
// that really exist — nothing aspirational, no generic browser keys.

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const KBD_CLASS =
  'inline-block shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-xs'

interface ShortcutRow {
  keys: string
  what: string
}

// Global bindings, handled on every page. The palette row's wording follows
// the palette's own dialog description (command-palette.tsx).
const GLOBAL_ROWS: ShortcutRow[] = [
  {
    keys: '⌘K / Ctrl+K',
    what: 'Quick actions — start a tool, join a session or jump to a section',
  },
  { keys: '?', what: 'Open this keyboard shortcuts dialog' },
  { keys: 'Esc', what: 'Close the palette, menu or any open dialog' },
]

// Navigation bindings from the shell's keyboard layer (use-keyboard-nav).
// The search and catalog keys only land where those anchors exist, which is
// the Discover view — the wording says so instead of overpromising.
const NAV_ROWS: ShortcutRow[] = [
  { keys: '/ or s', what: 'Focus the search box (on Discover)' },
  { keys: 't', what: 'Scroll to the tool catalog (on Discover)' },
  { keys: 'g then h', what: 'Go to Discover (home)' },
  { keys: 'g then s', what: 'Go to My Sessions' },
  { keys: 'g then c', what: 'Go to Help Center' },
  { keys: 'm', what: 'Open the header menu' },
]

// One group of rows as a definition list: the key term, the description.
function ShortcutRows({ rows }: { rows: ShortcutRow[] }) {
  return (
    <dl className="divide-y overflow-hidden rounded-lg border">
      {rows.map((row) => (
        <div key={row.keys} className="flex items-baseline gap-3 px-3 py-2 text-sm">
          <dt className="shrink-0">
            <kbd className={KBD_CLASS}>{row.keys}</kbd>
          </dt>
          <dd className="min-w-0 text-muted-foreground">{row.what}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            The global keys the app answers to. Single keys never fire while
            you are typing in a field.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <section aria-label="Global keys">
            <p className="pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Global
            </p>
            <ShortcutRows rows={GLOBAL_ROWS} />
          </section>
          <section aria-label="Getting around">
            <p className="pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Getting around
            </p>
            <ShortcutRows rows={NAV_ROWS} />
          </section>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Many tools list their own keys on the tool page.
        </p>
      </DialogContent>
    </Dialog>
  )
}
