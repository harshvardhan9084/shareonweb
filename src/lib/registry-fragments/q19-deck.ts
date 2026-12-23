import type { AppDef } from '@/lib/registry'

// Q19 opens with a builder-class tool, and the round's boundary was set
// before anything was written: every candidate was checked against the full
// 269-tool catalog, and the slide-deck job came back split in two — Present,
// the live WebRTC room, owns showing a screen to other people, while Deck
// Builder owns the deck file itself: built, presented and exported locally.

export const Q19_DECK_APPS: AppDef[] = [
  {
    id: 'deck-builder',
    name: 'Deck Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build a slide deck with real slides, present it fullscreen in this tab, and export it as one standalone HTML file that runs anywhere.',
    description:
      'Deck Builder builds a slide deck out of real slides and ends in a file you own. Six slide types cover the shape of a talk: title, section, bullets (eight points to a slide), quote, split and note, edited in a list that reorders, duplicates and deletes, capped at forty slides with the cap named when it binds. One renderer draws every slide, and it has two consumers: the live 16:9 preview panel and the export, so the deck you look at is the deck you get. Present mode turns this tab into the room: fullscreen, arrow keys to move, on-screen arrows, a slide counter, Escape to leave, and nothing leaves the window. The export is one standalone HTML file: inline styles plus a few named lines of inline JavaScript for arrow navigation and the counter, because the rest of this catalog exports zero JavaScript and this file says what it carries. It runs from disk or any static host. A print path lays one slide per page through the browser’s own dialog, which does the PDF. The deck persists under kontivo-deck-v1 in this browser: no account, no sync. For showing a screen live to a room there is Present, the WebRTC room tool; Deck Builder owns the deck file itself.',
    icon: 'presentation',
    intents: [
      'presentation maker free',
      'slide deck builder online',
      'create slides in browser',
      'ppt alternative free',
      'export slides as html',
      'fullscreen presentation tool',
      'make a deck without powerpoint',
    ],
    features: [
      'Six slide types (title, section, bullets, quote, split, note) edited in a list with a live 16:9 preview fed by the same renderer as the export',
      'Present mode: fullscreen in this tab, arrow keys and a slide counter, Escape to exit, nothing leaves the window',
      'One standalone HTML export: inline styles plus a few lines of inline JavaScript for arrow navigation, named on the page; works from disk or any static host',
      'Print path: one slide per page through your browser’s own print dialog for a PDF',
      'The deck persists under kontivo-deck-v1 in this browser only, with a two-step Clear everything',
      'A sample deck loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q19_DECK_SEO_TITLES: Record<string, string> = {
  'deck-builder': 'Deck Builder — build and present slides, export one HTML file',
}

export const Q19_DECK_SEO_DESCRIPTIONS: Record<string, string> = {
  'deck-builder':
    'A slide editor with a live 16:9 preview, fullscreen present mode and one standalone HTML export that runs from any static host. No account; the deck saves in this browser.',
}
