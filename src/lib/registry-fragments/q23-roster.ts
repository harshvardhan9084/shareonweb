import type { AppDef } from '@/lib/registry'

// Q23's tool: the roster builder. The round checked the full 289-tool
// catalog before anything was written, and the recurring-shifts job came
// back unclaimed. The neighbors were checked and named: Time Card
// Calculator counts hours after they are worked, Appointment Scheduler
// books one person's clients, Event Planner holds one event's dashboard,
// Seating Chart seats guests once — nothing assigned a recurring week's
// shifts and counted the hours before they happen, so the job was free and
// the tool moved in.

export const Q23_ROSTER_APPS: AppDef[] = [
  {
    id: 'roster',
    name: 'Roster Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    icon: 'calendar-range',
    tagline:
      'Assign a week\u2019s shifts to people before they happen, let the math count the hours and flag the double-bookings honestly, and export the roster as one script-free HTML file.',
    description:
      'Roster Builder assigns the week\u2019s shifts before they happen, in one tab. The header names the title, the site or team, the week as free text (\u201CWeek 29 \u2014 school holidays\u201D \u2014 no date picker, the roster prints it as typed) and an optional footer contact line. Up to thirty people, each a name, a free-text role whose dot color follows the role name everywhere it appears, and an optional weekly-hours cap \u2014 blank means no cap, and the table says so with a dash, never a guess. The week is the week: seven fixed days, Monday through Sunday, no add-day button and no delete-day button on purpose; a day with no shifts prints as closed, named honestly. Each day holds up to eight shifts (sixty across the week), each shift a person or deliberately open, a start and an end as free text \u2014 \u201C09:00\u201D, \u201C6 am\u201D, \u201Cnight\u201D \u2014 and a note; what parses counts as hours, what doesn\u2019t prints verbatim \u201Cas written\u201D, never a made-up number, and an end earlier than the start counts across midnight. The math banner keeps the arithmetic live \u2014 \u201C6 people \u00B7 22 shifts \u00B7 102.5 h \u00B7 1 open \u00B7 1 clash\u201D \u2014 and the conflicts list names the double-bookings (same person, same day, overlapping), the people past their caps, the times counted as written, and the open shifts \u2014 flagged amber, counted, never blocked. Deleting a person opens their shifts rather than deleting the work someone planned, and the toast says so. One renderer draws every section and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, the week day by day, the hours table against the caps, the conflicts list, and a footer saying the file carries no script \u2014 plus a print path on A4 landscape. The roster persists under kontivo-roster-v1 in this browser: no account, no sync. A caf\u00E9\u2019s summer-cover week \u2014 six staff, twenty-two shifts, one deliberate double-booking, one person deliberately past her cap, one \u201Cnight\u201D that will not parse, one open shift, Sunday closed \u2014 loads on first visit so every flag is visible before you type. The neighbors are named: Time Card Calculator counts hours after they are worked, Appointment Scheduler books one person\u2019s clients, Event Planner holds one event, Seating Chart seats guests once; nothing assigned a recurring week\u2019s shifts and counted the hours before they happen; this one does.',
    intents: [
      'weekly staff roster template free',
      'employee shift schedule maker no signup',
      'staff scheduling tool small team',
      'shift planner with hours calculator',
      'cafe schedule template printable',
      'work rota maker free no account',
      'staff roster html export offline',
    ],
    features: [
      'A roster header: title, site or team, week as free text \u2014 you type exactly what you mean \u2014 and an optional footer contact line carried onto the export',
      'Up to 30 people, each a name, a free-text role whose dot color follows the role name, and an optional weekly-hours cap \u2014 blank means no cap, shown as a dash, never a guess',
      'The week is the week: seven fixed days, always; a day with no shifts prints as closed, named honestly; up to 8 shifts per day and 60 across the week',
      'Every shift a person or deliberately open, a start and an end as free text (\u201C09:00\u201D, \u201C6 am\u201D, \u201Cnight\u201D), and a note; what parses counts as hours, what doesn\u2019t prints \u201Cas written\u201D, and an end earlier than the start counts across midnight',
      'Live math \u2014 \u201C6 people \u00B7 22 shifts \u00B7 102.5 h \u00B7 1 open \u00B7 1 clash\u201D \u2014 with the conflicts list naming double-bookings, caps passed, as-written times and open shifts, flagged amber, counted and never blocked',
      'Deleting a person opens their shifts rather than deleting planned work, and the toast says so; a per-day clear makes the day closed in one press',
      'One renderer feeds the live preview and the HTML export \u2014 the roster you look at is the roster you get; the hours table shows each person\u2019s week against their cap',
      'The export is one standalone HTML file with zero JavaScript \u2014 header, the week, the hours table, the conflicts, every string escaped, working opened straight from disk \u2014 plus a print path on A4 landscape; the roster persists under kontivo-roster-v1 in this browser only, with a two-step Clear everything and a caf\u00E9 sample that loads on first visit',
    ],
  },
]

export const Q23_ROSTER_SEO_TITLES: Record<string, string> = {
  roster: 'Roster Builder — assign the week\u2019s shifts, count the hours',
}

export const Q23_ROSTER_SEO_DESCRIPTIONS: Record<string, string> = {
  roster:
    'Assign a week\u2019s shifts to up to 30 people \u2014 free-text times, open shifts named honestly, double-bookings and over-cap hours flagged, unparseable times kept as written \u2014 and export one script-free HTML file. No account; the roster saves in this browser.',
}
