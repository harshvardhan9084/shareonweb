import type { AppDef } from '@/lib/registry'

// Q24's tool: the subscription tracker. The round checked the full catalog
// before anything was written, and the watch-the-recurring-charges job came
// back unclaimed. The neighbors were checked and named: Expense Tracker
// scores money after it is spent, Payment Reminder Generator writes one
// letter, Bill Split splits one bill, Loan & Interest computes one loan —
// nothing watched the recurring charges month after month, so the job was
// free and the tool moved in.

export const Q24_SUBSCRIPTION_TRACKER_APPS: AppDef[] = [
  {
    id: 'subscription-tracker',
    name: 'Subscription Tracker',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'wallet',
    tagline:
      'Every recurring charge in one list \u2014 honest monthly math, a 30-day renewal watchlist, cancelled rows kept out of the totals \u2014 exported as one script-free HTML file.',
    description:
      'Subscription Tracker keeps every recurring charge in one list, in one tab. The header names the list \u2014 what recurs in this house \u2014 as free text (no date picker, the list prints what you type), plus an optional footer contact line carried onto the export. Up to forty subscriptions in manual row order, each with a name, an amount as plain-number text ("\u20B91,499", "$1,499.50" and "1 499" parse \u2014 currency symbols, thousands commas and single spaces strip away \u2014 while the European "1.499,50" refuses politely and counts as written, never read as 1.499, and "varies \u2014 winter months" stays verbatim, flagged amber, never summed), a fixed cycle \u2014 weekly, monthly, quarterly, yearly \u2014 a next renewal as free text ("2026-03-01" and "March 3" parse into the watchlist and the readable date; "renews when the promo ends" stays verbatim, counted as written), a category as free text hashed to a stable warm color dot \u2014 same name, same dot \u2014 and an active / cancelled toggle: cancelled rows stay listed, sit out of every total, and the toast says so. The monthly-equivalent math is stated on the page: monthly as-is, quarterly \u00F7 3, yearly \u00F7 12, weekly \u00D7 52 \u00F7 12 \u2014 the calendar has 52 weeks, not 48; four is a rounding lie \u2014 and the yearly equivalent is the monthly one times twelve. Totals count parsed amounts only, and the as-written rows are named in an amber banner \u2014 counted, never estimated. The renewal watchlist lists rows due within the next thirty days, sorted by date, each with a due-soon flag; as-written renewals sit out and the banner says so, and row order stays manual \u2014 the watchlist is a highlight, never an auto-reorder. Duplicate names flag amber, counted, never blocked, and the cap toast names the cap: 40 is the cap \u2014 the list refuses a 41st, politely. One renderer draws the list and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, totals band, the active table with due-soon flags, the cancelled section, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait. JSON export and import carry the full persisted shape, and an import that fails any check is refused by name \u2014 "import refused: row 4 has no cycle" \u2014 never partially applied. The list persists under kontivo-subscriptions-v1 in this browser: no account, no sync. An eight-row sample loads on first visit \u2014 a streaming plan, cloud storage, a gym membership, a domain renewal, a news subscription, phone insurance, a music plan and a meal-kit across all four cycles, one cancelled, one "varies \u2014 winter months" amount, one "renews when the promo ends" \u2014 so the honest math shows itself before you type. The page says plainly what it is not: the totals are arithmetic over what you typed, never a judgment \u2014 whether a subscription is worth keeping is your call, never the page\u2019s. The neighbors are named: Expense Tracker scores money after it is spent, Payment Reminder Generator writes one letter, Bill Split splits one bill, Loan & Interest computes one loan; nothing watched the recurring charges; this one does.',
    intents: [
      'monthly subscription tracker template',
      'track all my subscriptions in one place',
      'subscription cost per month calculator',
      'recurring payments list template no signup',
      'subscription renewal date reminder list',
      'cancel subscriptions organizer printable',
      'subscription list html export offline',
    ],
    features: [
      'A list header: the title as free text \u2014 \u201Cwhat recurs in this house\u201D, no date picker on purpose \u2014 plus an optional footer contact line carried onto the export',
      'Up to 40 subscriptions in manual row order \u2014 name, amount, cycle, renewal, category dot \u2014 with up/down move buttons; the cap toast names the cap: 40 is the cap, the list refuses a 41st, politely',
      'Amounts parse honestly: \u201C\u20B91,499\u201D, \u201C$1,499.50\u201D and \u201C1 499\u201D strip their symbols and separators; \u201C1.499,50\u201D refuses politely and counts as written; \u201Cvaries \u2014 winter months\u201D stays verbatim, flagged amber, never summed',
      'The monthly-equivalent math is stated on the page: monthly as-is, quarterly \u00F7 3, yearly \u00F7 12, weekly \u00D7 52 \u00F7 12 \u2014 the calendar has 52 weeks, not 48; four is a rounding lie \u2014 and the yearly equivalent is the monthly one \u00D7 12',
      'The renewal watchlist: parsed renewals due within the next 30 days sorted by date with a due-soon flag; as-written renewals sit out and the banner says so \u2014 a highlight section, never an auto-reorder of your rows',
      'Cancelled is a toggle: cancelled rows stay listed, sit out of every total, and the toast says so; duplicate names flag amber, counted, never blocked',
      'One renderer feeds the live preview, the export and the print path \u2014 the list you look at is the list you get; the export is one standalone HTML file with zero JavaScript (header, totals band, active table with due-soon flags, cancelled section, every string escaped), plus a print path on A4 portrait',
      'The list persists under kontivo-subscriptions-v1 in this browser only, with JSON export/import that validates whole-file (refused by name \u2014 \u201Cimport refused: row 4 has no cycle\u201D \u2014 never partially applied), a two-step Clear everything, and an eight-row sample \u2014 one cancelled, one \u201Cvaries\u201D amount, one promo-ended renewal \u2014 on first visit; the page states plainly: arithmetic over what you typed, never judgment',
    ],
  },
]

export const Q24_SUBSCRIPTION_TRACKER_SEO_TITLES: Record<string, string> = {
  'subscription-tracker': 'Subscription Tracker — every recurring charge in one list',
}

export const Q24_SUBSCRIPTION_TRACKER_SEO_DESCRIPTIONS: Record<string, string> = {
  'subscription-tracker':
    'Every recurring charge in one list — honest monthly math, a 30-day renewal watchlist, cancelled rows kept out of the totals, one script-free HTML export.',
}
