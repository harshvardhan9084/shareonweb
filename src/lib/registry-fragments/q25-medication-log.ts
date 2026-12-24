import type { AppDef } from '@/lib/registry'

// Q25's second tool: the medication log. The round checked the full catalog
// before anything was written, and the tend-a-household's-medicines job came
// back unclaimed. The neighbors were checked and named: Habit Tracker marks
// habits without doses or times, Baby Log holds a baby's day, Subscription
// Tracker watches money renewals, Timer Studio counts pomodoros — nothing
// kept the medicines with their doses, their times and their supply, so the
// job was free and the tool moved in.

export const Q25_MEDICATION_LOG_APPS: AppDef[] = [
  {
    id: 'medication-log',
    name: 'Medication Log',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'pill',
    tagline:
      'Keep the household\u2019s medicines in one honest grid \u2014 dose times as written, taken and skipped marked by tap, and the days-left arithmetic printed beside the supply.',
    description:
      'Medication Log tends a household\u2019s medicines in one tab. The header carries the title as free text (\u201Cthe medicines this household keeps\u201D \u2014 no date picker on the title) and an optional footer contact line carried onto the export. Up to 25 medicines, each a free-text name with a free-text dose (\u201C500 mg\u201D, \u201C2 puffs\u201D \u2014 a dose that doesn\u2019t parse, \u201Chalf a tablet\u201D, stays verbatim flagged amber as written, counted, never repaired), up to four time slots as free-text labels (\u201C08:00\u201D, \u201Cafter breakfast\u201D, \u201Cat night\u201D \u2014 no time picker, on purpose, because days run on words as often as clocks), free-text instructions (\u201Cwith food\u201D, \u201Cavoid grapefruit\u201D), and an optional supply count as a plain number. The refill math is honest and small: when the supply parses and the medicine has slots, the sheet prints \u201Cabout N days left at the times written\u201D \u2014 floor(supply \u00F7 slot count) \u2014 and a supply with no slots, or no supply at all, prints a dash; nothing rounds up, nothing invents a schedule. The taken grid shows one local day at a time: each medicine a row of its own slots, one tap cycling a cell blank \u2192 taken \u2192 skipped \u2192 blank \u2014 a filled dot for taken, a small x for a deliberate skip, nothing for not yet \u2014 and marks are stored per day keyed by the real date, so the previous seven days stay reviewable from a day select and remain tappable for correction. The tallies are arithmetic over the taps for the shown day only, and the honesty line is stated twice \u2014 on the page and again in the export: this is arithmetic over what you tapped, never medical advice; what counts as taken is your call, and a skipped slot is a deliberate skip, not a failure. Two medicines sharing a name flag amber, counted, never blocked. Deleting a medicine takes its marks with it, two-step when marks exist, and the toast says how many marked days went. One renderer draws the sheet and feeds every consumer: the live grid, the standalone HTML export with zero JavaScript \u2014 header, the medicines table with the refill math and the eight-day mark window \u2014 plus a print path on A4 portrait. The whole log exports as JSON and imports back through a validator that refuses a defective file by name (\u201Cimport refused: medicine 2 has no name\u201D), never applied half-way. Everything persists under kontivo-meds-v1 in this browser: no account, no sync. A three-medicine sample \u2014 one twice daily with a supply that shows the days-left math, one once at night, one as-needed with no fixed times so the dash rows show, and today\u2019s marks including one deliberate skip \u2014 loads on first visit. The neighbors are named: Habit Tracker marks habits without doses or times, Baby Log holds a baby\u2019s day, Subscription Tracker watches money renewals; nothing tended the medicines \u2014 this one does.',
    intents: [
      'medication schedule template printable free',
      'medicine tracker with time slots no signup',
      'pill reminder grid taken skipped',
      'medication log for family private',
      'days left supply calculator medicine',
      'medicine dose tracker html export',
      'medication schedule no account',
    ],
    features: [
      'A header with the title as free text \u2014 \u201Cthe medicines this household keeps\u201D \u2014 and an optional footer contact line carried onto the export',
      'Up to 25 medicines, each a free-text name, dose and instructions, with up to four time slots as free-text labels \u2014 no time picker, because days run on words as often as clocks',
      'Dose honesty: a dose that doesn\u2019t parse (\u201Chalf a tablet\u201D) stays verbatim, flagged amber as written, counted \u2014 never repaired, never invented',
      'Refill math stated as arithmetic: \u201Cabout N days left at the times written\u201D = floor(supply \u00F7 slot count), only when both parse \u2014 a supply without slots prints a dash',
      'A taken grid one local day at a time: one tap cycles blank \u2192 taken \u2192 skipped \u2192 blank, marks stored per day keyed by the real date, the previous seven days reviewable and correctable',
      'The honesty line stated twice \u2014 page and export: arithmetic over what you tapped, never medical advice; a skipped slot is a deliberate skip, not a failure',
      'One renderer feeds the live grid, the zero-JavaScript HTML export with the medicines table, refill math and mark window, and the print path on A4 portrait',
      'Persists under kontivo-meds-v1 in this browser only, with JSON export/import that refuses a defective file by name, a two-step medicine delete whose toast says how many marked days went, and a three-medicine sample loading on first visit',
    ],
  },
]

export const Q25_MEDICATION_LOG_SEO_TITLES: Record<string, string> = {
  'medication-log': 'Medication Log \u2014 dose times, taken/skipped, days left',
}

export const Q25_MEDICATION_LOG_SEO_DESCRIPTIONS: Record<string, string> = {
  'medication-log':
    'Keep the household\u2019s medicines with dose times as written, a taken/skipped grid and days-left arithmetic \u2014 and export one script-free HTML file. Saves in this browser.',
}
