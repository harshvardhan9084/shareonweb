import type { AppDef } from '@/lib/registry'

// Q24's tool: the attendance register. The round checked the full catalog
// before anything was written, and the mark-who-showed-up job came back
// unclaimed. The neighbors were checked and named: Roster Builder assigns
// shifts before they happen, Time Card Calculator counts hours after they
// are worked, Appointment Scheduler books one person's clients — nothing
// marked who showed up, so the job was free and the tool moved in.

export const Q24_ATTENDANCE_APPS: AppDef[] = [
  {
    id: 'attendance',
    name: 'Attendance Register',
    category: 'business',
    status: 'live',
    kind: 'instant',
    icon: 'user-check',
    tagline:
      'Mark who showed up \u2014 present, absent, late, excused \u2014 in a people \u00D7 dates grid with one stated rule for the percentages, and export one script-free HTML file.',
    description:
      'Attendance Register marks who showed up, in one tab. The header names the register (\u201CTuesday pottery class\u201D, \u201Cthe March night shift\u201D \u2014 free text, printed as typed) and an optional footer contact line carried onto the export. Up to forty people, each a free-text name hashed to a stable warm color dot \u2014 same name, same dot \u2014 and up to thirty-one date columns entered as free text (\u201CMar 3\u201D, \u201C03-14\u201D, \u201Cweek 2 \u2014 Thursday\u201D \u2014 no date picker on purpose), kept in row order and movable left and right; adding past a cap toasts by name. The grid is people \u00D7 dates, and each cell cycles on tap through blank, present, absent, late and excused \u2014 P in the register\u2019s green, A in rust, L in amber, E in stone \u2014 scrolling horizontally with the name column stuck on phones. The percentages follow one stated rule, printed above the tallies in the panel and again in the export: present and late count as attended; excused and absent do not; a day not yet taken sits out of both sides \u2014 a blank is not a miss. Percentage is attended \u00F7 taken \u00D7 100, rounded to whole, and days-taken is per person \u2014 their own blank days sit out. Duplicate names flag amber and count \u2014 never blocked; deleting a person or a date column takes its marks along, and the toast says how many went. One renderer feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, the grid, the stated rule above the tallies, the tally table with present, late, excused, absent, taken, attended and percent, the footer contact, and a footer saying the file carries no script \u2014 plus a print path on A4 landscape, because the grid needs the width. The register persists under kontivo-attendance-v1 in this browser: no account, no sync; the whole shape moves as JSON, and a file that does not validate is refused by name \u2014 never half-applied. A twelve-person evening pottery class across six March dates \u2014 blanks mid-month where the roll has not run, a late, an excused, an absence, and one name deliberately on two rows \u2014 loads on first visit, so the rule demonstrates itself before you type. The page says plainly what it is not: the percentages are arithmetic with one printed rule, never a judgment on anyone. The neighbors are named: Roster Builder assigns shifts before they happen, Time Card Calculator counts hours after they are worked, Appointment Scheduler books one person\u2019s clients; nothing marked who showed up; this one does.',
    intents: [
      'attendance sheet template free',
      'class attendance tracker printable',
      'staff attendance register no signup',
      'attendance sheet with percentages',
      'present absent late excused tracker',
      'monthly attendance sheet a4 landscape',
      'attendance register html export offline',
    ],
    features: [
      'A header for what the register is \u2014 \u201CTuesday pottery class\u201D, \u201Cthe March night shift\u201D \u2014 free text, plus an optional footer contact line carried onto the export',
      'Up to 40 people, each a free-text name hashed to a stable warm dot \u2014 same name, same dot \u2014 with duplicate names flagged amber: counted, never blocked',
      'Up to 31 date columns as free text \u2014 \u201CMar 3\u201D, \u201C03-14\u201D, \u201Cweek 2 \u2014 Thursday\u201D \u2014 no date picker on purpose, kept in row order and movable left and right, the cap toasting by name',
      'The grid: person rows \u00D7 date columns, each cell cycling on tap through blank \u2192 present \u2192 absent \u2192 late \u2192 excused \u2014 P in the register\u2019s green, A rust, L amber, E stone \u2014 scrolling horizontally with the name column stuck on phones',
      'One stated rule, printed above the tallies in the panel and in the export: present and late count as attended; excused and absent do not; a day not yet taken sits out of both sides \u2014 a blank is not a miss; attended \u00F7 taken \u00D7 100, rounded to whole, days-taken per person',
      'Deletes are named: removing a person or a date column takes its marks along and the toast says how many; the whole register also moves as JSON, and a file that does not validate is refused by name \u2014 never half-applied',
      'One standalone HTML export with zero JavaScript \u2014 header, the grid, the stated rule, the full tally table, the footer contact \u2014 opening straight from disk, plus a print path on A4 landscape because the grid needs the width',
      'The register persists under kontivo-attendance-v1 in this browser only, with a two-step Clear everything and a twelve-person March evening-class sample \u2014 blanks mid-month, a late, an excused, one dup name \u2014 loading on first visit; the page states plainly: arithmetic with one printed rule, never a judgment on anyone',
    ],
  },
]

export const Q24_ATTENDANCE_SEO_TITLES: Record<string, string> = {
  'attendance': 'Attendance Register \u2014 who showed up, honestly counted',
}

export const Q24_ATTENDANCE_SEO_DESCRIPTIONS: Record<string, string> = {
  'attendance':
    'Mark who showed up \u2014 present, absent, late, excused \u2014 in a people \u00D7 dates grid with one stated rule for the percentages. Zero-JS HTML export. No account.',
}
