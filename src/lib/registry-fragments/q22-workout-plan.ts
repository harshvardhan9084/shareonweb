import type { AppDef } from '@/lib/registry'

// Q22's tool: the workout plan builder. The neighbors were checked and named
// before anything was written: One-Rep Max computes one number from weight
// and reps, Heart-Rate Zones computes five zones from an age and a resting
// rate, and BMI computes an index — all three hand you a number and stop.
// Nothing in the catalog built the week those numbers feed into — days,
// exercises, sets, the volume they add up to — so the job was free and the
// tool moved in.

export const Q22_WORKOUT_APPS: AppDef[] = [
  {
    id: 'workout-plan',
    name: 'Workout Plan Builder',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build the training week before Monday — seven days, sets and reps, volume counted openly, exported as one script-free HTML file.',
    description:
      'Workout Plan Builder writes the training week before it happens, in one tab. The plan header names the title, the athlete, the week as free text (no date picker \u2014 \u201CWeek 1 of 6\u201D or \u201Cdeload\u201D, printed exactly as typed), the goal, and an optional footer contact line. The week is always exactly seven days \u2014 you fill or empty them, you never add or remove them \u2014 each with an editable label (Monday through Sunday until you retype it) and a focus line like \u201Cpush \u2014 chest, shoulders, triceps\u201D; a day with no exercises is a rest day, named honestly everywhere the plan renders, never faked into activity. A day holds up to ten exercises, each with a name, a muscle group \u2014 chest, back, legs, shoulders, arms, core, other, each carrying one fixed color dot reused across the panel, the export and the printout \u2014 sets clamped to one through ten, and free-text reps, load and rest (\u201C8\u201312\u201D, \u201C2\u00D720 kg DBs\u201D, \u201C90 s\u201D \u2014 no pickers, no unit police). A library of thirty-six built-in movements, filterable by group, inserts an exercise with defaults \u2014 three sets, 8\u201312, 90 s \u2014 and custom names stay fully allowed; the library is a shortcut, not a whitelist. The weekly volume card is arithmetic, counted not prescribed: sets per muscle group across the week, total sets, total exercises and the rest-day count, with the caption saying so \u2014 what your volume should be is your coach\u2019s job or your own. One renderer draws every day card and feeds the live preview, the export and the print path, so the plan you look at is the plan you get. The export is one standalone HTML file with zero JavaScript: the plan header with the goal, a week overview table, every day\u2019s exercise table, the volume table, and a footer that says the file carries no script. Print lays out the header, the overview, one day per page and the volume table through the browser\u2019s own dialog. The plan persists under kontivo-workout-plan-v1 in this browser: no account, no sync. A three-day home-dumbbell sample loads on first visit so the shape is visible before you type. The neighbors are named: One-Rep Max computes one number from weight and reps, Heart-Rate Zones computes five zones from an age and a resting rate, BMI computes an index \u2014 nothing built the week those numbers feed into, so this does.',
    icon: 'dumbbell',
    intents: [
      'workout plan builder',
      'weekly training plan template',
      'strength program maker free',
      'gym workout planner no signup',
      'exercise sets reps planner html export',
      'printable workout schedule template',
      'create a training week in browser',
    ],
    features: [
      'A plan header: title, athlete, week and goal as free text \u2014 no pickers, you type exactly what you mean \u2014 plus an optional footer contact line carried onto the export',
      'The week is always exactly seven days, each with an editable label (Monday through Sunday until you retype it) and a focus line; you fill or empty days, you do not add or remove them \u2014 a day with no exercises is a rest day, named honestly everywhere',
      'Up to ten exercises per day, each with a name, a muscle group with its fixed color dot (chest, back, legs, shoulders, arms, core, other), sets clamped to 1\u201310, and free-text reps, load and rest \u2014 \u201C8\u201312\u201D, \u201C2\u00D720 kg DBs\u201D, \u201C90 s\u201D',
      'A library of thirty-six built-in movements with a muscle-group filter; a click inserts the movement with defaults \u2014 3 sets, 8\u201312 reps, 90 s rest \u2014 and custom names stay fully allowed',
      'Weekly volume counted, not prescribed: sets per muscle group across the week, total sets, total exercises and the rest-day count, with the caption saying the counts are arithmetic, not a recommendation',
      'One renderer feeds the live preview, the export and the print path \u2014 the plan you look at is the plan you get',
      'One standalone HTML export with zero JavaScript: plan header with the goal, a week overview table, every day\u2019s exercise table, the volume table, everything escaped; print lays one day per page through your browser\u2019s own dialog',
      'The plan persists under kontivo-workout-plan-v1 in this browser only, with a two-step Clear everything; a three-day home-dumbbell sample loads on first visit',
    ],
  },
]

export const Q22_WORKOUT_SEO_TITLES: Record<string, string> = {
  'workout-plan': 'Workout Plan Builder — plan the week, sets and volume',
}

export const Q22_WORKOUT_SEO_DESCRIPTIONS: Record<string, string> = {
  'workout-plan':
    'Build a weekly training plan — seven fixed days, up to ten exercises each, free-text reps and loads, volume counted not prescribed — and export one script-free HTML file. No account; the plan saves in this browser.',
}
