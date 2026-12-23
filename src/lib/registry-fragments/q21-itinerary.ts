import type { AppDef } from '@/lib/registry'

// Q21's tool: the travel itinerary builder. The round checked the full
// 279-tool catalog before anything was written, and the trip-laying job came
// back unclaimed. The neighbors were checked and named: Event Planner holds
// ONE event's dashboard, Calendar Link turns that one event into an .ics
// invite, Project Planner sequences work tasks with dependencies, and
// Expense Tracker tracks spend after it happens — nothing here lays out the
// days of a trip before it happens, day by day, stop by stop, so the job was
// free and the tool moved in.

export const Q21_ITINERARY_APPS: AppDef[] = [
  {
    id: 'itinerary',
    name: 'Travel Itinerary Builder',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Plan a trip day by day — stops, times, costs — watch the budget build itself, and export one script-free HTML document.',
    description:
      'Travel Itinerary Builder plans the trip before it happens, day by day, in one tab. The trip header names the title, the home base, the dates as free text (no calendar picker \u2014 you type exactly what you mean and the plan prints it as typed), a travelers note, the currency symbol shown before every cost, and an optional footer contact line. Days hold up to twenty-one, each with a label like \u201CDay 1 \u2014 old town on foot\u201D, a short note, and up to twelve stops; days reorder, duplicate and delete, and both caps are named where they bind. A stop is a free-text time (09:30 or \u201Cmid-morning\u201D \u2014 honest, no picker), a title, a place note, an optional cost with a category \u2014 travel, food, stay, see, other \u2014 and an optional link that renders only after https validation, with the refusal naming the reason. The budget math is computed live from those costs and shown beside the plan: per-day totals, the trip total, and a by-category breakdown; days with no costs simply show no cost. One renderer draws every day card and feeds the live preview, the export and the print path, so the plan you look at is the plan you get. The export is one standalone HTML file with zero JavaScript: the trip header, a day contents list with anchor links, every day card, the budget by day and by category, and a footer that says the file carries no script. The trip persists under kontivo-itinerary-v1 in this browser: no account, no sync. A three-day Jaipur sample loads on first visit so the shape is visible before you type. The neighbors are named: Event Planner holds one event\u2019s dashboard, Calendar Link makes the .ics, Project Planner sequences work tasks, and Expense Tracker tracks spend after it happens \u2014 this one lays out the days before they happen.',
    icon: 'map-pinned',
    intents: [
      'travel itinerary builder free',
      'trip planner day by day',
      'vacation itinerary maker no signup',
      'day by day trip plan html export',
      'trip budget planner by day',
      'printable travel itinerary template',
      'make a trip plan in browser',
    ],
    features: [
      'A trip header: title, home base, dates as free text \u2014 no calendar picker, you type exactly what you mean \u2014 plus a travelers note, a currency symbol and an optional footer contact line',
      'Up to twenty-one days, each with a label, a short note and up to twelve stops; days add, reorder, duplicate and delete, and both caps are named when they bind',
      'Stops carry a free-text time, a title, a place note, an optional cost with a travel/food/stay/see/other category, and an optional link that renders only after https validation \u2014 the refusal names the reason',
      'Budget math computed live from the costs: per-day totals, the trip total and a by-category breakdown, shown beside the plan and carried into the export; days with no costs simply show no cost',
      'One renderer feeds the live preview, the export and the print path \u2014 the plan you look at is the plan you get',
      'One standalone HTML export with zero JavaScript: trip header, day contents with anchor links, every day card, the budget by day and by category, everything escaped',
      'Print path: header, contents, one day per page and the budget table through your browser\u2019s own dialog for the PDF',
      'The trip persists under kontivo-itinerary-v1 in this browser only, with a two-step Clear everything; a three-day Jaipur sample loads on first visit',
    ],
  },
]

export const Q21_ITINERARY_SEO_TITLES: Record<string, string> = {
  itinerary: 'Travel Itinerary Builder — plan days, stops and budget',
}

export const Q21_ITINERARY_SEO_DESCRIPTIONS: Record<string, string> = {
  itinerary:
    'Plan a trip day by day — stops, free-text times, costs by category — with a budget that builds itself and one script-free HTML export. No account; the trip saves in this browser.',
}
