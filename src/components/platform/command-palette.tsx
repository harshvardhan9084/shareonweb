'use client'

// Global command palette (⌘K / Ctrl+K): start any live tool, join a session
// by code, or jump to a section. The open state lives in a tiny zustand store
// so the header button can trigger it from anywhere.

import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { useRouter } from 'next/navigation'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { AppIcon } from '@/components/platform/app-icon'
import { APPS, getLiveApps } from '@/lib/registry'
import { quickStart } from '@/lib/quick-start'
import { looksLikeSessionCode, normalizeCode } from '@/lib/code'
import { matchTools } from '@/lib/search-seeds'
import { seedOverlayReturnFocus } from '@/hooks/use-keyboard-nav'
import { usePlatform } from '@/lib/store'
import { useToolHistory } from '@/lib/tool-history'
import { toast } from 'sonner'
import { fetchSession } from '@/lib/api'
import {
  Compass,
  History,
  CircleHelp,
  KeyRound,
  Monitor,
  Moon,
  Sun,
  CornerDownLeft,
  Keyboard,
  Info,
  BookOpen,
  Newspaper,
  Star,
  Lightbulb,
  ShieldCheck,
  FileText,
  Clock,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { THEME_CYCLE, normalizeThemeChoice } from '@/components/platform/theme'
import { cn, humanError } from '@/lib/utils'

interface PaletteStore {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useCommandPalette = create<PaletteStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

// R33: the palette mounted all ~130 live tools as CommandItems at once —
// visible open/typing lag on low-end phones. The live-tool group mounts the
// first 50; typing still reaches every tool beyond the cap because cmdk
// matches item values and the "Browse the catalog" group below keeps each
// app's name, tagline, intents and id in its value. One informational row
// at the end hands the rest off to Discover.
const PALETTE_TOOL_CAP = 50

// The empty-query browse group: a taste of the catalog (the most-reached
// first eight), not the whole thing. Typing hands off to the TF-IDF engine;
// the full directory lives at /tools and one row below always opens it.
const PALETTE_BROWSE_CAP = 8

// R33: the palette mounted all ~130 live tools as CommandItems at once —
// visible open/typing lag on low-end phones. The live-tool group mounts the
// first 50; typing still reaches every tool beyond the cap because cmdk
// matches item values and the "Browse the catalog" group below keeps each
// app's name, tagline, intents and id in its value. One informational row
// at the end hands the rest to Discover.

const QUICK_START_LABELS: Record<string, string> = {
  beam: 'Send files between devices now',
  share: 'Send files between devices now',
  zip: 'Zip or unzip an archive now',
  image: 'Compress or convert images now',
  hash: 'Hash and verify a file now',
  encode: 'Encode or decode Base64 now',
  json: 'Format or validate JSON now',
  text: 'Count and transform text now',
  password: 'Generate a strong password now',
  qr: 'Create a QR code now',
  call: 'Start a video call now',
  screen: 'Share my screen now',
  camera: 'Share my camera live now',
  voice: 'Open a walkie-talkie now',
  notepad: 'Write a note together now',
  present: 'Present slides live now',
  canvas: 'Draw together on a board now',
  roundtable: 'Open a discussion room now',
  'co-browse': 'Browse a page together now',
  'location-share': 'Share my live location now',
  'live-captions': 'Start live captions now',
}

export function CommandPalette() {
  const open = useCommandPalette((s) => s.open)
  const setOpen = useCommandPalette((s) => s.setOpen)
  const openJoin = usePlatform((s) => s.openJoin)
  const navigate = usePlatform((s) => s.navigate)
  const openApp = usePlatform((s) => s.openApp)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  const [query, setQuery] = useState('')

  // Global hotkey.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        // Shortcut-opened overlays restore focus to <body> on close; while
        // focus is still there, seed #main as the return target (see
        // seedOverlayReturnFocus in use-keyboard-nav).
        if (!useCommandPalette.getState().open) seedOverlayReturnFocus()
        setOpen(!useCommandPalette.getState().open)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [setOpen])

  // Fetch + enter a session by code from the palette input.
  async function joinByCode(raw: string) {
    const code = normalizeCode(raw)
    if (code.length < 4) {
      toast.error('Codes are 4–8 characters, check the code and try again.')
      return
    }
    try {
      const session = await fetchSession(code)
      setActiveSession(session)
      addRecent({
        code: session.code,
        appId: session.appId,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        title: session.title,
      })
      navigate({ name: 'session', code: session.code })
      setOpen(false)
    } catch (err) {
      toast.error(humanError(err, 'That code is not live right now.'))
    }
  }

  const allLiveApps = getLiveApps()
  const liveApps = allLiveApps.slice(0, PALETTE_TOOL_CAP)
  // R28: the person's own tools lead the palette — pinned first, then the
  // recently opened, capped so the two groups stay scannable. Empty until the
  // shell's boot hydrate has run, which is always before a palette can open.
  const pinned = useToolHistory((s) => s.pinned)
  const recent = useToolHistory((s) => s.recent)
  const recentOnly = recent.filter((id) => !pinned.includes(id)).slice(0, 4)
  const showYours = pinned.length > 0 || recentOnly.length > 0
  // Same 3-state cycle as the header toggle: the icon shows the SELECTED
  // setting (Monitor = follow system) and the action moves to the next one.
  const choice = normalizeThemeChoice(theme)
  const nextTheme = THEME_CYCLE[choice].next
  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
      title="Quick actions"
      description="Start a tool, join a session or jump to a section"
      className="sm:max-w-lg"
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Type a command, a tool name, or a session code…"
        aria-label="Command palette input"
      />
      <CommandList className="max-h-96">
        <CommandEmpty>
          {(() => {
            const q = query.trim()
            if (q && looksLikeSessionCode(q)) {
              // The same digit-first rule every other ambiguous single field
              // runs (?s=, the hero search): only a digit-first 4–8 code
              // string is a join attempt. Wordy queries must never mount
              // this item — it renders inside CommandEmpty, ahead of every
              // tool match, so a loose gate let it capture the default
              // selection and Enter on “word counter” died joining a code
              // nobody typed instead of opening the tool the catalog ranks
              // first. forceMount keeps it out of the filtered-item registry,
              // so the empty state cannot flicker; the wrapping group keeps
              // cmdk's DOM reordering well-defined for it.
              return (
                <CommandGroup forceMount>
                  <CommandItem
                    forceMount
                    value={`join session code ${normalizeCode(q).slice(0, 8)}`}
                    onSelect={() => void joinByCode(q)}
                    className="text-left"
                  >
                    <KeyRound className="text-primary" aria-hidden="true" />
                    <span>
                      Join session{' '}
                      <span className="font-mono font-semibold">
                        {normalizeCode(q).slice(0, 8)}
                      </span>
                    </span>
                    <CornerDownLeft
                      className="ml-auto size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </CommandItem>
                </CommandGroup>
              )
            }
            return 'No matching command. Try “note”, “screen”, or paste a session code.'
          })()}
        </CommandEmpty>

        {showYours && (
          <>
            {pinned.length > 0 && (
              <CommandGroup heading="Pinned tools">
                {pinned.slice(0, 4).map((id) => {
                  const app = APPS.find((a) => a.id === id)
                  if (!app) return null
                  return (
                    <CommandItem
                      key={`pin-${id}`}
                      value={`your pinned ${app.name} ${app.tagline} ${id}`}
                      onSelect={() => {
                        setOpen(false)
                        openApp(id)
                      }}
                    >
                      <AppIcon name={app.icon} className="size-4 text-primary" />
                      <span className="text-sm">{app.name}</span>
                      <Star className="ml-auto size-3 fill-current text-primary" aria-hidden="true" />
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}
            {recentOnly.length > 0 && (
              <CommandGroup heading="Recently used">
                {recentOnly.map((id) => {
                  const app = APPS.find((a) => a.id === id)
                  if (!app) return null
                  return (
                    <CommandItem
                      key={`recent-${id}`}
                      value={`your recent ${app.name} ${app.tagline} ${id}`}
                      onSelect={() => {
                        setOpen(false)
                        openApp(id)
                      }}
                    >
                      <AppIcon name={app.icon} className="size-4 text-primary" />
                      <span className="text-sm">{app.name}</span>
                      <Clock className="ml-auto size-3 text-muted-foreground" aria-hidden="true" />
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Start now, one click, no account">
          {liveApps.map((app) => (
            <CommandItem
              key={app.id}
              value={`start ${app.name} ${QUICK_START_LABELS[app.id] ?? ''} ${app.id}`}
              onSelect={() => {
                setOpen(false)
                if (app.kind === 'instant') {
                  usePlatform.getState().openApp(app.id)
                } else {
                  void quickStart(app.id)
                }
              }}
            >
              <AppIcon name={app.icon} className="size-4 text-primary" />
              <span className="text-sm">{QUICK_START_LABELS[app.id] ?? app.name}</span>
              <span className="ml-auto text-[10px] text-muted-foreground">
                {app.name}
              </span>
            </CommandItem>
          ))}
          {allLiveApps.length > PALETTE_TOOL_CAP && (
            <CommandItem
              value={`all ${allLiveApps.length} tools full directory`}
              onSelect={() => {
                setOpen(false)
                navigate({ name: 'tools' })
              }}
              className="text-muted-foreground"
            >
              <Compass className="text-muted-foreground" />
              <span className="text-sm">
                All {allLiveApps.length} tools: open the directory
              </span>
              <CornerDownLeft
                className="ml-auto size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </CommandItem>
          )}
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Join">
          <CommandItem
            value="join session code dialog"
            onSelect={() => {
              setOpen(false)
              openJoin()
            }}
          >
            <KeyRound className="text-muted-foreground" />
            <span className="text-sm">I have a session code…</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup
          heading={query.trim() ? 'Matching tools' : 'Browse the catalog'}
        >
          {(() => {
            // Catalog scale rework (the palette mounted ALL 1,534 tools as
            // CommandItems — the R33 lag pattern back at the new scale).
            // Empty query: the eight most-reached tools only. Non-empty
            // query: the same TF-IDF engine the /search/<q> pages use, top
            // matches as forceMount items (cmdk's own substring filter stays
            // on for the static groups; these rows are engine-ranked and
            // must not be re-filtered by substring). Either way, the whole
            // catalog stays one click away in the directory.
            const q = query.trim()
            const hits = q
              ? matchTools(q).slice(0, 12)
              : APPS.slice(0, PALETTE_BROWSE_CAP)
            if (hits.length === 0) {
              return (
                <CommandItem
                  forceMount
                  value="search the full catalog"
                  onSelect={() => {
                    setOpen(false)
                    navigate({ name: 'search', query: q })
                  }}
                  className="text-muted-foreground"
                >
                  <Compass className="text-muted-foreground" />
                  <span className="text-sm">No direct match here: search the full catalog</span>
                </CommandItem>
              )
            }
            return hits.map((app) => (
              <CommandItem
                key={app.id}
                forceMount={Boolean(q)}
                value={`open ${app.name} ${app.tagline} ${app.intents.join(' ')} ${app.id}`}
                onSelect={() => {
                  setOpen(false)
                  openApp(app.id)
                }}
              >
                <AppIcon
                  name={app.icon}
                  className={cn(
                    'size-4',
                    app.status === 'live' ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                <span className="text-sm">{app.name}</span>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  {app.status === 'live' ? 'live' : 'soon'}, {app.category}
                </span>
              </CommandItem>
            ))
          })()}
          <CommandItem
            value={`all ${allLiveApps.length} tools full directory a to z`}
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'tools' })
            }}
            className="text-muted-foreground"
          >
            <Compass className="text-muted-foreground" />
            <span className="text-sm">All {allLiveApps.length} tools: open the directory</span>
            <CornerDownLeft
              className="ml-auto size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Platform">
          <CommandItem
            value="discover tools home"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'home' })
            }}
          >
            <Compass className="text-muted-foreground" />
            <span className="text-sm">Discover tools</span>
          </CommandItem>
          <CommandItem
            value="my sessions recent history"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'sessions' })
            }}
          >
            <History className="text-muted-foreground" />
            <span className="text-sm">My Sessions</span>
          </CommandItem>
          <CommandItem
            value="help center troubleshoot"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'help' })
            }}
          >
            <CircleHelp className="text-muted-foreground" />
            <span className="text-sm">Help Center</span>
          </CommandItem>
          <CommandItem
            value="keyboard shortcuts hotkeys"
            onSelect={() => {
              setOpen(false)
              // Imported lazily to keep the palette bundle small.
              import('@/hooks/use-keyboard-nav').then((m) =>
                m.useShortcuts.getState().setOpen(true),
              )
            }}
          >
            <Keyboard className="text-muted-foreground" />
            <span className="text-sm">Keyboard shortcuts</span>
            <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
              ?
            </kbd>
          </CommandItem>
          <CommandItem
            value="about the product"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'about' })
            }}
          >
            <Info className="text-muted-foreground" />
            <span className="text-sm">About</span>
          </CommandItem>
          <CommandItem
            value="how to use guide"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'how-to-use' })
            }}
          >
            <BookOpen className="text-muted-foreground" />
            <span className="text-sm">How to use</span>
          </CommandItem>
          <CommandItem
            value="blog posts essays"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'blog' })
            }}
          >
            <Newspaper className="text-muted-foreground" />
            <span className="text-sm">Blog</span>
          </CommandItem>
          <CommandItem
            value="changelog versions history"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'changelog' })
            }}
          >
            <History className="text-muted-foreground" />
            <span className="text-sm">Changelog</span>
          </CommandItem>
          <CommandItem
            value="rate stars feedback"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'rate' })
            }}
          >
            <Star className="text-muted-foreground" />
            <span className="text-sm">Rate ShareOnWeb</span>
          </CommandItem>
          <CommandItem
            value="suggest a feature request idea"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'feature-request' })
            }}
          >
            <Lightbulb className="text-muted-foreground" />
            <span className="text-sm">Suggest a feature</span>
          </CommandItem>
          <CommandItem
            value="privacy policy"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'privacy' })
            }}
          >
            <ShieldCheck className="text-muted-foreground" />
            <span className="text-sm">Privacy</span>
          </CommandItem>
          <CommandItem
            value="terms of use"
            onSelect={() => {
              setOpen(false)
              navigate({ name: 'terms' })
            }}
          >
            <FileText className="text-muted-foreground" />
            <span className="text-sm">Terms</span>
          </CommandItem>
          <CommandItem
            value="toggle theme light dark system"
            onSelect={() => {
              setTheme(nextTheme)
              setOpen(false)
            }}
          >
            {choice === 'system' ? (
              <Monitor className="text-muted-foreground" />
            ) : choice === 'light' ? (
              <Sun className="text-muted-foreground" />
            ) : (
              <Moon className="text-muted-foreground" />
            )}
            <span className="text-sm">
              Theme: {choice} (switch to {nextTheme})
            </span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
