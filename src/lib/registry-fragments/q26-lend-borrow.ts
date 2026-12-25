import type { AppDef } from '@/lib/registry'

// Q26 — "the settle-up five". The round checked the full 304-tool catalog
// before anything was written, and the who-has-whose-things job came back
// unclaimed. The neighbors were checked and named: Home Inventory itemizes
// what you own, Local Checklist keeps one-off lists, Todo holds the tasks —
// nothing tracked who has whose ladder, so the job was free and the tool
// moved in.

export const Q26_LEND_BORROW_APPS: AppDef[] = [
  {
    id: 'lend-borrow',
    name: 'Lend & Borrow',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'arrow-right-left',
    tagline:
      'Who has whose things, one honest register \u2014 lent out and borrowed in, days-out counted only where dates parse, a still-out watchlist.',
    description:
      'Lend & Borrow keeps the two-sided register of who has whose things, in one tab: up to 60 entries in manual order, each facing lent out or borrowed in with its constant dot \u2014 an item, a person hashed to a stable dot, an out date and a promised-back (\u201CMar 3\u201D parses; \u201Cbefore the move\u201D stays verbatim), a returned toggle and its returned-on. The math is honest: days-out where the out date parses (today included), overdue when the promised-back parses before today, due soon within 7 days \u2014 the rest stays verbatim with a dash, never a made-up number. The watchlist gathers still-out entries overdue or due within the window, in manual row order, never reordered; as-written dates sit out, counted (\u201C2 sit out \u2014 dates as written\u201D). The counts band runs with it: lent out, borrowed in, returned, still out. The amber flags are counted, never blocking: a repeated item + person pair, unparsed dates (\u201Cas written\u201D), a returned entry with no returned-on (\u201Creturned, day not written\u201D); deleting is one step and names what went, erasing everything is two steps. One renderer feeds the live preview, the zero-JavaScript HTML export and the A4 print path \u2014 counts band, flags, watchlist, two sections. It persists under kontivo-lend-borrow-v1 in this browser; JSON imports through a validator refusing a defective file by name, never half-way. A sample of eight \u2014 the ladder overdue, the punch bowl due soon, the story books \u201Cafter exams\u201D, the drill returned \u2014 loads on first visit. It says what it is not: it reminds no one \u2014 no notifications exist here; the watchlist points when you open the page, and that is all it claims. The neighbors are named: Home Inventory itemizes what you own, Local Checklist keeps one-off lists, Todo holds the tasks \u2014 nothing tracked who has whose ladder; this one does.',
    intents: [
      'lend and borrow tracker free',
      'who borrowed my things tracker',
      'loaned items list printable',
      'borrowing log no signup',
      'track items lent to friends and neighbors',
      'lending register template printable a4',
      'things i lent out tracker offline',
    ],
    features: [
      'A two-sided register: every entry faces lent out or borrowed in, each direction with its fixed dot, and each person hashed to a stable warm dot \u2014 same person, same dot',
      'Up to 60 entries in manual order \u2014 item, person, out date, promised-back, a returned toggle with a returned-on, and a note, all free text, printed as typed',
      'Honest day math \u2014 days-out only where the out date parses (today included), overdue when the promised-back parses before today, due soon within the next 7 days; dashes and verbatim text where dates do not parse',
      'A still-out watchlist in manual row order \u2014 a highlight, never a reorder \u2014 with as-written promised-backs counted out (\u201C2 sit out \u2014 dates as written\u201D)',
      'A counts band \u2014 lent out, borrowed in, returned, still out \u2014 where the first two split the still-out count and returned is everything back',
      'Amber flags, counted, never blocking: the same item + person entered twice, unparsed dates (\u201Cas written\u201D), and a returned entry with no returned-on (\u201Creturned, day not written\u201D)',
      'One renderer feeds the live preview, the zero-JavaScript HTML export \u2014 counts band, flags, watchlist, two sections in fixed order, every string escaped \u2014 and the print path on A4 portrait',
      'Persists under kontivo-lend-borrow-v1 in this browser only, with JSON export/import that refuses a defective file by name, a two-step erase, one-step deletes whose toasts name what went, and an eight-entry sample loading on first visit',
    ],
  },
]

export const Q26_LEND_BORROW_SEO_TITLES: Record<string, string> = {
  'lend-borrow': 'Lend & Borrow \u2014 who has whose things, one honest register',
}

export const Q26_LEND_BORROW_SEO_DESCRIPTIONS: Record<string, string> = {
  'lend-borrow':
    'Who has whose things \u2014 lent out and borrowed in, days counted only where dates parse, a still-out watchlist, printable register. Saves in this browser.',
}
