import type { AppDef } from '@/lib/registry'

// Q26 — "the settle-up five": the round checked the full catalog before
// anything was written, and the plan-the-way-out job came back unclaimed.
// The neighbors were checked and named: Loan & Interest amortizes one loan,
// Expense Tracker scores spend after it happens, Subscription Tracker
// watches the recurring charges — nothing planned the way out of several
// balances, so the job was free and this tool moved in.

export const Q26_DEBT_PAYOFF_APPS: AppDef[] = [
  {
    id: 'debt-payoff',
    name: 'Debt Payoff Planner',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'coins',
    tagline:
      'List every balance, set a monthly pace, and floor the way out honestly — snowball and avalanche lenses that point, never reorder.',
    description:
      'Debt Payoff Planner plans the way out of several balances. Up to twenty debts — a name, a balance, a monthly payment, an optional APR and note — every number plain text: “₹1,499”, “$1,499.50” and “1 499” strip clean, while “about 12k” refuses politely, counts as written, and sits out of every total. One pace field above the list says how much extra lands each month; blank runs the plan at the minimums, stated beside the field. The math is floors: per debt, balance ÷ payment prints “about N months”, “clears in one payment”, or a dash with an amber “no way out written” flag. The totals band sums parsed balances and payments, adds the pace, and prints one combined floor — “at this pace, at least N months” — and states the caveat: balance ÷ payment arithmetic only, interest is your lender’s math, never simulated. Two lenses point, never reorder: Snowball smallest parsed balance first, Avalanche highest parsed APR first, each naming a suggested first target while your ledger keeps its order; unparsed debts sit out, counted. Amber flags are counted, never blocking: duplicate names, as-written numbers, zero payments with parsed balances. One renderer feeds the live preview, the zero-JavaScript HTML export, and the A4-portrait print path. Everything persists under kontivo-debt-payoff-v1 in this browser; the JSON import refuses a defective file by name, never applied half-way. A five-debt sample loads on first visit. The page says what it is not, twice: not financial advice, and no interest is simulated — the plan is floors over what is written. The neighbors are named: Loan & Interest amortizes one loan, Expense Tracker scores spend after it happens, Subscription Tracker watches the recurring charges — nothing planned the way out of several balances; this one does.',
    intents: [
      'debt snowball calculator free',
      'debt payoff planner printable',
      'how long to pay off my debts',
      'avalanche method tracker no signup',
      'pay off credit cards faster calculator',
      'debt free months estimator no account',
      'multiple debt payoff order planner',
    ],
    features: [
      'Up to 20 debts in your manual order — name, balance, monthly payment, optional APR and optional note, every number plain text and printed exactly as typed',
      'Plain-number parsing: “₹1,499”, “$1,499.50” and “1 499” strip clean; “about 12k” refuses politely, counts as written, flags amber, and sits out of every total',
      'One pace field above the list — blank means the plan runs at the minimums, and the stated rule prints beside the field',
      'Per-debt months floors printed honestly: “about N months”, “clears in one payment”, or a dash with an amber “no way out written” flag on a parsed balance without a payment',
      'A totals band with the combined floor — “at this pace, at least N months” — and the stated caveat: balance ÷ payment arithmetic, interest is your lender’s math and is never simulated',
      'Two strategy lenses that point, never reorder: Snowball (smallest parsed balance first) and Avalanche (highest parsed APR first), each naming the suggested first target, sit-outs counted, APR displayed as written and never compounded',
      'Amber flags counted, never blocking: duplicate names, as-written balances, payments and APRs, zero payments with parsed balances',
      'One renderer feeds the live preview, the zero-JavaScript HTML export and the A4-portrait print path; persists under kontivo-debt-payoff-v1 with JSON export/import that refuses a defective file by name, and a five-debt sample on first visit',
    ],
  },
]

export const Q26_DEBT_PAYOFF_SEO_TITLES: Record<string, string> = {
  'debt-payoff': 'Debt Payoff Planner — balances listed, months floored honestly',
}

export const Q26_DEBT_PAYOFF_SEO_DESCRIPTIONS: Record<string, string> = {
  'debt-payoff':
    'List every balance, set a pace, and floor months-to-free honestly — snowball and avalanche lenses that point, zero JavaScript. Saves in this browser.',
}
