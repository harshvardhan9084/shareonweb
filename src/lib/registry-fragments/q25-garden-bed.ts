import type { AppDef } from '@/lib/registry'

// Q25's first tool: the garden bed planner. The round checked the full
// catalog before anything was written, and the plan-a-season-of-growing job
// came back unclaimed. The neighbors were checked and named: Meal Plan
// Studio plans the week's food after it is grown, Floor Plan Studio draws a
// room at real scale, Event Planner holds one event — nothing planned the
// beds, the spacing and the sowing months before the seed order, so the job
// was free and the tool moved in.

export const Q25_GARDEN_BED_APPS: AppDef[] = [
  {
    id: 'garden-bed',
    name: 'Garden Bed Planner',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'sprout',
    tagline:
      'Plan the season\u2019s beds before the seed order \u2014 spacing that fits, companions flagged good or avoid, and a sow/harvest strip that reads like the year.',
    description:
      'Garden Bed Planner lays out the season\u2019s beds before the seed order, in one tab. The header carries the title as free text (\u201Cthe garden I am planning this season\u201D \u2014 no date picker on the title) and an optional footer contact line carried onto the export. Up to twelve beds, each a free-text name (\u201CBed A \u2014 south wall\u201D) with width and length in meters as plain numbers \u2014 commas and spaces strip clean, a blank means unknown and prints a dash, never a guess. Up to sixty plants across the beds, each with a free-text name, a count, a spacing in centimeters, and month chips: sow months and harvest months each chosen from the fixed twelve, zero or more, toggled with real buttons. A fixed 24-plant library \u2014 tomato through marigold \u2014 inserts with a typical spacing the user is free to overwrite, into a bed they choose. The companion table holds twelve well-known pairings; two plants in the same bed that form an avoid pair (tomato and potato) flag amber with the reason, a good pair (tomato and basil) prints as a small note \u2014 flagged, counted, never blocked, and the page states the pairs key off exact library names. The spacing math is honest and small: floor(area \u00F7 spacing\u00B2) printed as \u201Cfits ~N by spacing\u201D only when bed width, length and the plant\u2019s spacing all parse; otherwise a dash \u2014 arithmetic, never a recommendation. One 12-month strip per plant shows sow months and harvest months as two distinct dots, computed from the chips by one renderer that feeds the live preview, the standalone HTML export with zero JavaScript, and the print path on A4 landscape, because beds need the width. Deleting a bed takes its plants with it and the toast says how many went. The whole garden exports as JSON and imports back through a validator that refuses a defective file by name (\u201Cimport refused: bed 3 has no name\u201D), never applied half-way. Everything persists under kontivo-garden-v1 in this browser: no account, no sync. A two-bed sample \u2014 six plants with a good pair and an avoid pair sharing a bed, and one bed with no measured area so the dash rows show \u2014 loads on first visit. The page says plainly what it is not: this is arithmetic over what you wrote, never gardening advice \u2014 what fits and what goes together is your climate\u2019s and your call. The neighbors are named: Meal Plan Studio plans the week\u2019s food, Floor Plan Studio draws a room at real scale, Event Planner holds one event; nothing planned a season of growing \u2014 this one does.',
    intents: [
      'garden bed layout planner free',
      'vegetable garden spacing calculator',
      'companion planting chart tomato basil',
      'garden planning grid printable',
      'sowing and harvest calendar template',
      'plant spacing chart cm per plant',
      'private garden planner no account',
    ],
    features: [
      'A header with the title as free text \u2014 \u201Cthe garden I am planning this season\u201D \u2014 and an optional footer contact line carried onto the export',
      'Up to 12 beds, each a free-text name with width and length as plain numbers \u2014 commas strip clean, blank means unknown and prints a dash, never a guess',
      'Up to 60 plants across the beds, each with a name, a count, a spacing in centimeters, and sow/harvest month chips chosen from the fixed twelve, zero or more',
      'A fixed 24-plant library that inserts with typical spacing defaults the user can overwrite, into a bed they choose',
      'A 12-pair companion table \u2014 avoid pairs flag amber with the reason, good pairs print as notes \u2014 checked inside each bed, counted, never blocked',
      'Spacing math stated as arithmetic: floor(area \u00F7 spacing\u00B2) printed as \u201Cfits ~N by spacing\u201D only when every input parses, otherwise a dash \u2014 never a recommendation',
      'One 12-month strip per plant with sow and harvest dots, drawn by one renderer that feeds the preview, the zero-JavaScript HTML export and the A4-landscape print path',
      'Persists under kontivo-garden-v1 in this browser only, with JSON export/import that refuses a defective file by name and never applies half-way, a two-step bed erase whose toast says how many plants went, and the sample garden loading on first visit',
    ],
  },
]

export const Q25_GARDEN_BED_SEO_TITLES: Record<string, string> = {
  'garden-bed': 'Garden Bed Planner \u2014 beds, spacing, companions, sowing',
}

export const Q25_GARDEN_BED_SEO_DESCRIPTIONS: Record<string, string> = {
  'garden-bed':
    'Plan the season\u2019s beds \u2014 spacing that fits, companions flagged good or avoid, a sow/harvest strip \u2014 and export one script-free HTML file. Saves in this browser.',
}
