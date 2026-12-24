import type { AppDef } from '@/lib/registry'

// Q24's tool: the habit tracker. The round checked the full catalog before
// anything was written, and the keep-a-habit-across-days job came back
// unclaimed. The neighbors were checked and named: Local Checklist keeps
// one-off lists, Study Planner plans one study week, Timer Studio counts
// pomodoros — nothing marked the same habit day after day for a whole month
// with honest streak arithmetic, so the job was free and the tool moved in.

export const Q24_HABIT_TRACKER_APPS: AppDef[] = [
  {
    id: 'habit-tracker',
    name: 'Habit Tracker',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'repeat',
    tagline:
      'Mark a month of habits in one grid \u2014 dots for done, x for missed \u2014 with streak arithmetic that never lies and blank days left honestly blank.',
    description:
      'Habit Tracker keeps a month of habits in one honest grid, in one tab. The header carries the title as free text (\u201Cthe habits I am keeping this month\u201D \u2014 no date picker on the title), a month select running from the current month back through the previous eleven, and an optional footer contact line carried onto the export. Up to twelve habits, each a free-text name with a dot color cycled from a fixed six-color warm palette; two rows may share a name and the page flags that amber \u2014 counted, never blocked. The grid is habits as rows and the month\u2019s days as columns, computed with real calendar arithmetic (28 through 31, never guessed); one tap cycles a cell blank \u2192 done \u2192 missed \u2192 blank \u2014 a dot for a day done, a small x for a day missed, nothing for a day left blank \u2014 and days after today sit dimmed but still tappable, because planning ahead is allowed. The streak arithmetic never lies, and the rule is stated on the page in one sentence: a streak is consecutive done days, a missed day breaks it, a blank day neither breaks nor extends it, and the current streak walks back from today in the current month, from the month\u2019s last day in a past one. \u201CSo far\u201D tallies run through today only when the shown month is the current one; a past month counts all of its days \u2014 the page states this once and never invents a done day. Deleting a habit takes its marks with it, and the toast says how many marked days went. One renderer draws the sheet and feeds every consumer: the live grid, the standalone HTML export with zero JavaScript \u2014 header, the grid as a table, the per-habit tallies with the streak rule printed above them, and a footer saying the file carries no script \u2014 plus a print path on A4 landscape, because thirty-one columns need the width. The whole sheet \u2014 every month\u2019s marks \u2014 also exports as JSON and imports back through a validator that refuses a defective file by name (\u201Cimport refused: marks entry 7 has no habit id\u201D), never applied half-way. Everything persists under kontivo-habits-v1 in this browser: no account, no sync. A four-habit sample month \u2014 read 20 pages, stretch for ten minutes, no phone in bed, write 200 words, marked through today with misses and blank days off so best streak and current streak visibly differ \u2014 loads on first visit. The page says plainly what it is not: the tallies are arithmetic over the dots you tapped, never a judgment \u2014 what counts as done is your call, and a blank day is a day off, not a failure. The neighbors are named: Local Checklist keeps one-off lists, Study Planner plans one study week, Timer Studio counts pomodoros; nothing kept a habit across days; this one does.',
    intents: [
      'monthly habit tracker template printable free',
      'habit tracker grid no signup',
      'habit streak tracker with done and missed days',
      'printable habit tracker a4 landscape',
      'habit tracker html export offline',
      'monthly habit sheet for multiple habits',
      'private habit tracker no account',
    ],
    features: [
      'A month header: the title as free text \u2014 \u201Cthe habits I am keeping this month\u201D \u2014 a month select running from the current month back through the previous eleven, and an optional footer contact line carried onto the export',
      'Up to 12 habits, each a free-text name with a dot color cycled from a fixed six-color warm palette; two rows may share a name \u2014 flagged amber, counted, never blocked',
      'One grid: habits as rows, the month\u2019s days as columns computed with real calendar arithmetic (28 through 31); a tap cycles a cell blank \u2192 done \u2192 missed \u2192 blank, done shows the row\u2019s colored dot, missed shows a small x, and days after today sit dimmed but still tappable for planning ahead',
      'The streak math is honest and stated in one sentence: consecutive done days \u2014 a missed day breaks one, a blank day neither breaks nor extends it \u2014 with the current streak walking back from today in the current month and from the month\u2019s last day in a past one',
      '\u201CSo far\u201D tallies run through today only in the current month; a past month counts all of its days \u2014 stated once on the page, and the sheet never invents a done day',
      'One renderer feeds the HTML export and the print pages \u2014 the grid you look at is the grid you get; the export is one standalone file with zero JavaScript, every string escaped, plus a print path on A4 landscape for the thirty-one-column months',
      'The whole sheet \u2014 every month\u2019s marks \u2014 exports as JSON and imports back: the shape is validated before anything applies, and a defect refuses the file by name (\u201Cimport refused: marks entry 7 has no habit id\u201D), never half-way; deleting a habit takes its marked days with it, and the toast says how many went',
      'Persists under kontivo-habits-v1 in this browser only, with a two-step Clear everything and a four-habit sample month \u2014 read, stretch, no phone in bed, write \u2014 whose best streak and current streak visibly differ; the page states plainly: arithmetic, never judgment',
    ],
  },
]

export const Q24_HABIT_TRACKER_SEO_TITLES: Record<string, string> = {
  'habit-tracker': 'Habit Tracker \u2014 the month in dots, streaks that never lie',
}

export const Q24_HABIT_TRACKER_SEO_DESCRIPTIONS: Record<string, string> = {
  'habit-tracker':
    'Mark a month of habits in one grid \u2014 dots for done, x for missed \u2014 streaks that never lie \u2014 and export one script-free HTML file. Saves in this browser.',
}
