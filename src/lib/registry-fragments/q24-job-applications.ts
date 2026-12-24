import type { AppDef } from '@/lib/registry'

// Q24's tool: the job application tracker. The round checked the full
// catalog before anything was written, and the track-the-hunt job came back
// unclaimed. The neighbors were checked and named: Mini CRM tracks the
// client pipeline, Resume Builder builds the one document, Proposal Builder
// writes one proposal — nothing tracked the hunt itself, so the job was
// free and the tool moved in.

export const Q24_JOB_APPLICATIONS_APPS: AppDef[] = [
  {
    id: 'job-applications',
    name: 'Job Application Tracker',
    category: 'business',
    status: 'live',
    kind: 'instant',
    icon: 'briefcase-business',
    tagline:
      'Track the hunt through five fixed statuses \u2014 dates parsed honestly, a 7-day follow-up watchlist, one script-free HTML export.',
    description:
      'Job Application Tracker keeps the hunt on one board, in one tab. The header names the hunt as free text (\u201Cthe hunt, winter\u201D \u2014 no picker, every export prints it as typed) and an optional footer contact line carried onto the export\u2019s footer. Up to sixty applications \u2014 sixty is the cap, named again where it binds \u2014 each with a company, a role, one of five fixed statuses (saved, applied, interview, offer, closed, each with its constant warm-palette dot), an applied-on as free text (\u201CJan 6\u201D, \u201C2026-01-06\u201D, or \u201Cearly December\u201D \u2014 what parses feeds the days-since arithmetic, what does not stays verbatim with a dash, never a made-up number; a date that parses into the future says so too), a follow-up as free text (\u201C2026-02-01\u201D or \u201Ccall HR Friday\u201D \u2014 a follow-up whose date parses feeds the seven-day watchlist; as-written ones sit out and the banner says so), a link that renders as an anchor only when it validates as https \u2014 anything else prints as plain text with an amber flag, exactly the content-calendar discipline \u2014 and a note. The pipeline math is live: counts per status and one printed line, \u201Csaved 4 \u00B7 applied 18 \u00B7 interviewing 3 \u00B7 offers 1 \u00B7 closed 9\u201D. Duplicate company + role pairs flag amber, counted never blocked; deleting a row toasts plainly. The watchlist highlights rows whose parsed follow-up lands in the next seven days, today included \u2014 manual row order is never reordered; the watchlist only highlights. One renderer draws the board and feeds the live preview, the standalone HTML export with zero JavaScript \u2014 header, the pipeline band, the flags, the watchlist, the five status sections, the footer contact, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait through the browser\u2019s own dialog. The hunt persists under kontivo-job-apps-v1 in this browser: no account, no sync, nothing applies for you. JSON export and import carry the exact persisted shape; import validates the whole file first and refuses it by name \u2014 \u201Capplication 6 has status \u2018pending\u2019 which is not one of the five\u201D \u2014 never partially applied. A ten-application sample \u2014 the hunt, winter, across all five statuses, with the as-written \u201Cearly December\u201D, the as-written \u201Ccall HR Friday\u201D, one https link, one deliberately http link, and a duplicate pair \u2014 loads on first visit. The page states the stance plainly: the counts describe the hunt, never coach it \u2014 when to follow up is your call. The neighbors are named: Mini CRM tracks the client pipeline, Resume Builder builds the one document, Proposal Builder writes one proposal \u2014 nothing tracked the hunt itself; this one does.',
    intents: [
      'job application tracker template free',
      'job search tracker no signup',
      'application status tracker saved applied interview offer',
      'job hunt follow-up tracker printable',
      'track job applications in browser offline',
      'job application tracker html export',
      'simple job pipeline board for the hunt',
    ],
    features: [
      'A hunt header: the title as free text \u2014 \u201Cthe hunt, winter\u201D, no picker on purpose \u2014 plus an optional footer contact line carried onto the export',
      'Up to 60 applications in row order, each with a company, a role, a note, and one of five fixed statuses \u2014 saved, applied, interview, offer, closed, each with its constant warm-palette dot',
      'Applied-on parses honestly: \u201CJan 6\u201D, \u201C2026-01-06\u201D, \u201CNov 3, 2025\u201D work; \u201Cearly December\u201D stays verbatim and days-since prints a dash \u2014 never a made-up number',
      'The pipeline line, live: \u201Csaved 4 \u00B7 applied 18 \u00B7 interviewing 3 \u00B7 offers 1 \u00B7 closed 9\u201D \u2014 counts per status computed from the data on every render, never stored',
      'The follow-up watchlist: parsed follow-ups within the next 7 days (today included) highlight in manual row order \u2014 the board never reorders; as-written ones (\u201Ccall HR Friday\u201D) sit out and the banner says so',
      'Links render as anchors only when they validate as https \u2014 anything else prints as plain text with an amber flag; duplicate company + role pairs flag amber, counted never blocked',
      'One renderer feeds the live preview, the export and the print path \u2014 the board you look at is the board you get; A4 portrait print through the browser\u2019s own dialog',
      'One standalone HTML export with zero JavaScript (header, pipeline band, flags, watchlist, five status sections) plus JSON export/import of the exact persisted shape \u2014 import validates first and refuses by name, never partially applied; the hunt persists under kontivo-job-apps-v1 in this browser only, with a two-step Clear everything and a ten-application sample that loads on first visit',
    ],
  },
]

export const Q24_JOB_APPLICATIONS_SEO_TITLES: Record<string, string> = {
  'job-applications': 'Job Application Tracker — the hunt through five statuses',
}

export const Q24_JOB_APPLICATIONS_SEO_DESCRIPTIONS: Record<string, string> = {
  'job-applications':
    'Track the hunt through five statuses — honest dates, a 7-day watchlist, https-only links — one script-free HTML export. No account; saves in this browser.',
}
