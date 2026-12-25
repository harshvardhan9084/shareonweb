import type { AppDef } from '@/lib/registry'

// Round Q26 — "the settle-up five". The full catalog was checked before
// anything was written, and the landlord's-rent-book job came back
// unclaimed. The neighbors were checked and named: Expense Tracker scores
// money after it is spent, Invoice raises one bill, Bill Split splits one
// dinner — nothing kept a landlord's rent book: tenants × months marked
// paid, partial or unpaid, with the balance counted as arithmetic over the
// rents that parse. The job was free and the tool moved in.

export const Q26_RENT_LEDGER_APPS: AppDef[] = [
  {
    id: 'rent-ledger',
    name: 'Rent Ledger',
    category: 'business',
    status: 'live',
    kind: 'instant',
    icon: 'house',
    tagline:
      'The landlord\u2019s rent book: months marked paid, partial or unpaid for up to twelve tenants \u2014 balances are arithmetic, the book prints on A4.',
    description:
      'Rent Ledger is the landlord\u2019s rent book, in one tab: a ledger name and optional landlord line, carried onto export and printout; up to 12 tenants \u2014 free-text name, property and start note, and a rent as plain text where \u201C\u20B912,500\u201D and \u201C$1,499.50\u201D strip clean and \u201Cvaries \u2014 winter months\u201D stays verbatim, flagged amber, out of every total; and up to 24 months with free-text labels, no date picker on purpose. Between them, the marks grid: one cell per tenant per month cycling blank \u2192 paid \u2192 partial \u2192 unpaid \u2192 blank, the name column stuck on phones. The arithmetic is honest or absent: counts per tenant, a balance of rent \u00D7 unpaid months printed only when the rent parses \u2014 it counts unpaid months only, and partials settle by hand. The ledger band totals the rents that parse and unpaid months across the book; the arrears watchlist lists everyone with an unpaid month, in manual order \u2014 never reordered. Amber flags are counted, never blocking \u2014 duplicates, rents as written, partials; blanks stay blank, never assumed paid or owed. One renderer feeds the preview, the zero-JavaScript export and the A4 landscape print path. Deleting a tenant or month takes its marks with it, the toast naming the count; erase-all is two steps. A sample \u2014 the two flats on Maple, four tenants \u00D7 six months \u2014 loads on first visit; everything persists under kontivo-rent-ledger-v1 in this browser; the JSON import passes the same strict validator, refusing a defective file by name rather than half-apply. The page says what it is not: no money moves here, this is not a payment processor \u2014 the book remembers what happened and what is owed, as written. Expense Tracker scores money after it is spent, Invoice raises one bill, Bill Split splits one dinner \u2014 nothing kept a landlord\u2019s rent book; this one does.',
    intents: [
      'rent ledger template printable',
      'landlord rent book free',
      'tenant payment tracker no signup',
      'rent collection spreadsheet printable',
      'rent paid unpaid tracker for landlords',
      'monthly rent record sheet a4 landscape',
      'tenant rent book app offline',
    ],
    features: [
      'A header with the ledger name and an optional landlord line, both carried onto the export and the printout',
      'Up to 12 tenants in manual order \u2014 free-text name, property and start note, plus a rent as plain text where \u201C\u20B912,500\u201D and \u201C$1,499.50\u201D strip clean and \u201Cvaries \u2014 winter months\u201D stays verbatim, flagged amber, out of every total',
      'Up to 24 free-text month columns (\u201CJul 2026\u201D, \u201CDec\u201D) \u2014 no date picker, on purpose \u2014 and a marks grid cycling blank \u2192 paid \u2192 partial \u2192 unpaid \u2192 blank with constant dot colors',
      'Sticky name column on phones while the months scroll, minmax grid tracks (never fixed px), and touch-sized cells \u2014 44px targets on mobile',
      'Per-tenant paid, partial and unpaid counts and a balance of rent \u00D7 unpaid months printed only when the rent parses, under the printed rule: the balance counts unpaid months only; partial months settle by hand',
      'A ledger band totaling the rents that parse (rents as written counted in an amber line) and counting unpaid months across all tenants, plus an arrears watchlist in manual row order \u2014 the ledger never reorders',
      'One renderer feeds the live preview, the zero-JavaScript HTML export and the A4 landscape print path, with tenant sections kept whole across page breaks',
      'Persists under kontivo-rent-ledger-v1 in this browser only, with JSON export/import refusing a defective file by name, a two-step erase, deletion toasts naming the marks that go, and a four-tenant sample loading on first visit',
    ],
  },
]

export const Q26_RENT_LEDGER_SEO_TITLES: Record<string, string> = {
  'rent-ledger': 'Rent Ledger \u2014 the landlord\u2019s rent book, months marked honestly',
}

export const Q26_RENT_LEDGER_SEO_DESCRIPTIONS: Record<string, string> = {
  'rent-ledger':
    'Mark each tenant\u2019s months paid, partial or unpaid; balances count unpaid months only, and the rent book prints on A4 landscape. Saves in this browser.',
}
