import type { AppDef } from '@/lib/registry'

// Q23's tool: the home inventory. The round checked the full 289-tool
// catalog before anything was written, and the itemize-the-home job came
// back unclaimed. The neighbors were checked and named: Inventory Manager
// tracks business stock on shelves, Expense Tracker scores money after it
// is spent, Receipt holds one document — nothing itemized a home for the
// insurer, so the job was free and the tool moved in.

export const Q23_HOME_INVENTORY_APPS: AppDef[] = [
  {
    id: 'home-inventory',
    name: 'Home Inventory',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'house',
    tagline:
      'Itemize the home room by room before the insurer ever asks \u2014 values parsed honestly, blanks counted, a documented grand total \u2014 and export one script-free HTML file.',
    description:
      'Home Inventory itemizes the home before the insurer ever asks, in one tab. The header names the home (\u201CFlat 2B, Alder Street\u201D), the owner, a prepared line as free text (\u201CDecember, after the boiler swap\u201D \u2014 no date picker, the inventory prints it as typed) and an optional footer contact line. Up to fourteen rooms and up to 120 items, each a name, a room or honestly none \u2014 the hallway bike lives somewhere \u2014 a value as free text (\u00A3 symbols and thousands commas are stripped, so \u201C\u00A31,250.50\u201D parses; the European \u201C1.250,50\u201D refuses politely rather than reading as 1.25 and counts as written), a serial, a bought line and a note. The math banner keeps the arithmetic live \u2014 \u201C5 rooms \u00B7 16 items \u00B7 total 3,708.48 \u00B7 1 without a value\u201D \u2014 with per-room subtotals and the without-a-number items counted, never priced for you: a blank stays blank, words stay verbatim. Deleting a room does not delete its items \u2014 they land in \u201Cno room yet\u201D and the toast says so, the way an unseated guest stays in the tray. One renderer draws every section and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, one room section per page with item tables and subtotals, the no-room items, the grand total band, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait. The inventory persists under kontivo-home-inventory-v1 in this browser: no account, no sync. A one-bed flat \u2014 five rooms, sixteen items, one deliberate blank value (the grandmother\u2019s ring, priced nowhere on purpose), one deliberate no-room item (the hallway bicycle) \u2014 loads on first visit so the honest edges are visible before you type. The neighbors are named: Inventory Manager tracks business stock on shelves, Expense Tracker scores money after it is spent, Receipt holds one document; nothing itemized a home; this one does.',
    intents: [
      'home inventory list for insurance',
      'household contents checklist template free',
      'home contents value calculator no signup',
      'insurance inventory spreadsheet alternative',
      'personal property list maker printable',
      'room by room home inventory template',
      'home inventory html export offline',
    ],
    features: [
      'A home header: the home\u2019s name or address, the owner, a prepared line as free text \u2014 you type exactly what you mean \u2014 and an optional footer contact line carried onto the export',
      'Up to 14 rooms in row order, and up to 120 items \u2014 a name, a room or honestly none, a value, a serial, a bought line and a note',
      'Values parse as plain numbers: currency symbols and thousands commas are stripped so \u201C\u00A31,250.50\u201D works, and the European \u201C1.250,50\u201D refuses politely, counted as written \u2014 never a silently wrong number',
      'Live math \u2014 \u201C5 rooms \u00B7 16 items \u00B7 total 3,708.48 \u00B7 1 without a value\u201D \u2014 with per-room subtotals and blanks named amber, counted and never priced for you',
      'Deleting a room moves its items to \u201Cno room yet\u201D instead of deleting them, and the toast says so; no-room items still count in the grand total',
      'One renderer feeds the live preview and the HTML export \u2014 the inventory you look at is the inventory you get',
      'The export is one standalone HTML file with zero JavaScript \u2014 header, one room per section with subtotals, the no-room items, the grand total band, every string escaped, working opened straight from disk \u2014 plus a print path on A4 portrait',
      'The inventory persists under kontivo-home-inventory-v1 in this browser only, with a two-step Clear everything and a one-bed-flat sample \u2014 one blank value, one no-room item, both deliberate \u2014 that loads on first visit',
    ],
  },
]

export const Q23_HOME_INVENTORY_SEO_TITLES: Record<string, string> = {
  'home-inventory': 'Home Inventory — itemize the home before the insurer asks',
}

export const Q23_HOME_INVENTORY_SEO_DESCRIPTIONS: Record<string, string> = {
  'home-inventory':
    'Itemize your home room by room \u2014 14 rooms, 120 items, values parsed honestly (\u00A31,250.50 works; words count as written), per-room subtotals and a documented grand total \u2014 and export one script-free HTML file. No account; the list saves in this browser.',
}
