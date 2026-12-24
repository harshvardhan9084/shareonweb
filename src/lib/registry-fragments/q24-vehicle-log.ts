import type { AppDef } from '@/lib/registry'

// Q24's tool: the vehicle maintenance log. The round checked the full
// 290-tool catalog before anything was written, and the keep-a-machine's-
// history job came back unclaimed. The neighbors were checked and named:
// Trip Fuel Cost Calculator computes one trip's cost, Home Inventory
// itemizes a home, Expense Tracker scores spend generally — nothing kept a
// vehicle's service and fuel history with honest span and gap math, so the
// job was free and the tool moved in.

export const Q24_VEHICLE_LOG_APPS: AppDef[] = [
  {
    id: 'vehicle-log',
    name: 'Vehicle Maintenance Log',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'car',
    tagline:
      'Keep each machine\u2019s service, fuel and repair history in one tab \u2014 free-text dates, honest spend totals, odometer spans, months-between-services math \u2014 and export one script-free HTML file.',
    description:
      'Vehicle Maintenance Log keeps every machine\u2019s history in one tab. The header names the fleet as free text (\u201Cwhat the machines are owed\u201D \u2014 the log prints it as typed) and carries an optional footer contact line. Up to six vehicles each get a name and a free-text sub line (plate, year, engine \u2014 whatever identifies it), and up to sixty entries apiece in row order, each one of five kinds \u2014 service, fuel, repair, tires, other, each with its constant color dot \u2014 with a date as free text (\u201C2026-01-14\u201D, \u201CJan 14\u201D \u2014 no year means this year; \u201Csometime in the rains\u201D stays verbatim), an odometer as plain-number text (\u201C142,500\u201D works; \u201Cunknown\u201D stays verbatim, never a guess), what was done, a cost as plain-number text (\u201C9,100\u201D works; \u201Cparts + labour, didn\u2019t itemize\u201D stays verbatim, flagged amber, never priced) and a note. The math is honest and small: total spend over parsed costs only \u2014 the as-written costs are counted in an amber line, never summed \u2014 entries per kind, the odometer span printed with both ends (a missing side prints a dash, never a guess), and the gap between consecutive same-kind entries whose dates both parse \u2014 \u201C9 months between services\u201D \u2014 while backward pairs are skipped and named, never silently bent. Deleting a vehicle is a two-step erase that asks \u201CErase the Astra and its 34 entries?\u201D and the toast names how many entries went with it; deleting one entry toasts plainly; duplicate vehicle names are flagged amber, counted, never blocked, and the caps toasts name the caps \u2014 six vehicles, sixty entries per vehicle. One renderer draws the book and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 every vehicle\u2019s line, its entries as typed, the totals band, the gaps, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait, one vehicle per page. The log persists under kontivo-vehicle-log-v1 in this browser: no account, no sync, with JSON export of the full persisted shape and a validating import that refuses by name (\u201Cimport refused: vehicle 2 entry 5 has no kind\u201D) rather than half-apply. A 2016 hatchback and a commuter motorcycle \u2014 fourteen entries across all five kinds, one unparseable date and one unparseable cost so the honest math shows itself, and one parsed gap pair long enough to print \u201C9 months\u201D \u2014 load on first visit. The page says plainly what it is not: arithmetic over what you typed, never maintenance advice \u2014 what is due next is your manual\u2019s call. The neighbors are named: Trip Fuel Cost Calculator computes one trip\u2019s cost, Home Inventory itemizes a home, Expense Tracker scores spend generally; nothing kept a vehicle\u2019s history; this one does.',
    intents: [
      'vehicle maintenance log template free',
      'car service history tracker printable',
      'months between services calculator maintenance',
      'motorcycle maintenance log sheet no signup',
      'car repair cost tracker by vehicle',
      'vehicle odometer span and fuel log',
      'car maintenance record html export offline',
    ],
    features: [
      'Up to 6 vehicles, each a name and a free-text sub line \u2014 plate, year, engine, whatever identifies it \u2014 with a switcher that works on a phone',
      'Up to 60 entries per vehicle in row order, each one of five kinds \u2014 service, fuel, repair, tires, other, each with its constant color dot \u2014 with date, odometer, what was done, cost and note',
      'Dates parse honestly: \u201C2026-01-14\u201D and \u201CJan 14\u201D (no year means this year) feed the math; \u201Csometime in the rains\u201D stays verbatim, counted as written',
      'The gap math: consecutive same-kind entries with parsed dates print \u201C9 months between services\u201D \u2014 backward pairs are skipped and named, never silently bent',
      'Honest totals: spend over parsed costs only, the as-written costs (\u201Cparts + labour, didn\u2019t itemize\u201D) counted in an amber line, never summed; the odometer span printed with both ends, a missing side a dash',
      'Deletes behave: a vehicle erase is two-step (\u201CErase the Astra and its 34 entries?\u201D) and the toast names how many entries went with it; a single entry deletes with a plain toast; duplicate names flag amber \u2014 counted, never blocked',
      'One renderer feeds the live preview, the HTML export and the print pages \u2014 the log you look at is the log you get; the export is one standalone file with zero JavaScript that prints one vehicle per A4 portrait page',
      'Persists under kontivo-vehicle-log-v1 in this browser only, with JSON export of the full persisted shape, an import that validates and refuses by name rather than half-apply, and a two-vehicle, fourteen-entry sample that loads on first visit',
    ],
  },
]

export const Q24_VEHICLE_LOG_SEO_TITLES: Record<string, string> = {
  'vehicle-log': 'Vehicle Maintenance Log — service history, honest math',
}

export const Q24_VEHICLE_LOG_SEO_DESCRIPTIONS: Record<string, string> = {
  'vehicle-log':
    'Per-vehicle service and repair history — free-text dates, honest totals, gap math between services — one script-free HTML export. Arithmetic, never advice.',
}
