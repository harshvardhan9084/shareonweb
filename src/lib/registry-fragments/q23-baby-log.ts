import type { AppDef } from '@/lib/registry'

// Q23's tool: the baby log. The round checked the full 289-tool catalog
// before anything was written, and the log-the-day job came back unclaimed.
// The neighbors were checked and named: Sleep Cycle Calculator computes
// bedtime arithmetic for adults, Baby & Pet Monitor watches the room live,
// Breathing Guide paces breaths — nothing logged the day's feeds, naps and
// diapers with honest interval math, so the job was free and the tool moved
// in.

export const Q23_BABY_LOG_APPS: AppDef[] = [
  {
    id: 'baby-log',
    name: 'Baby Log',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    icon: 'baby',
    tagline:
      'Log the day\u2019s feeds, naps and diapers as they happen \u2014 free-text times, gaps computed only where they parse, counts kept honestly \u2014 and export one script-free HTML file.',
    description:
      'Baby Log writes the day down while it happens, in one tab. The header names the baby, the day as free text (\u201CTuesday \u2014 week seven\u201D, \u201Cthe first day home\u201D \u2014 no date picker, the log prints it as typed), who is keeping the log and an optional footer contact line. Up to sixty entries in row order, each one of four kinds \u2014 feed, nap, diaper, other, each with its constant color dot \u2014 a time as free text (\u201C03:40\u201D, \u201C6 am\u201D, or \u201Cafter the bath\u201D), a duration as free text, a detail line (which side, how heavy, in the sling) and a note. The math is honest and small: counts per kind, and the gap between consecutive entries of the same kind when both times parse \u2014 \u201C2 h 35 m\u201D \u2014 while a time that does not parse stays verbatim, counted as written, never a made-up number, and the gap math sits those out and says so. Entries move to match how the day actually went, and the timeline prints in that order. One renderer draws the day and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, the day in order, the counts table, the gaps list, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait. The log persists under kontivo-baby-log-v1 in this browser: no account, no sync. A seven-week-old\u2019s Tuesday \u2014 sixteen entries across all four kinds, one deliberately unparseable \u201Cafter the bath\u201D so the as-written arithmetic shows itself \u2014 loads on first visit. The page says plainly what it is not: this is arithmetic over what you typed, never advice \u2014 what a feed or a nap should be is your midwife\u2019s, your doctor\u2019s, or your own call. The neighbors are named: Sleep Cycle Calculator computes bedtime arithmetic for adults, Baby & Pet Monitor watches the room live, Breathing Guide paces breaths; nothing logged the day\u2019s feeds, naps and diapers; this one does.',
    intents: [
      'baby feeding log template free',
      'newborn sleep and feed tracker printable',
      'diaper change log template no signup',
      'baby daily log sheet printable',
      'feeding interval tracker for infants',
      'baby care log for two caregivers',
      'baby daily log html export offline',
    ],
    features: [
      'A day header: the baby, the day as free text \u2014 \u201CTuesday \u2014 week seven\u201D, no date picker on purpose \u2014 who is keeping the log, and an optional footer contact line carried onto the export',
      'Up to 60 entries in row order, each a kind \u2014 feed, nap, diaper, other, each with its constant color dot \u2014 with a time, a duration, a detail line and a note',
      'Times parse honestly: \u201C03:40\u201D, \u201C6 am\u201D, noon and midnight work; \u201Cafter the bath\u201D stays verbatim, counted as written, never a made-up number',
      'The gap math: consecutive same-kind entries with parsed times print \u201C2 h 35 m\u201D \u2014 gaps that would run backward are skipped and named, never silently bent',
      'Counts per kind stay live as the day fills, with the as-written times named amber in the banner and the counts card',
      'One renderer feeds the live preview and the HTML export \u2014 the log you look at is the log you get; the day prints in row order, moved to match reality',
      'The export is one standalone HTML file with zero JavaScript \u2014 header, the day in order, the counts, the gaps, every string escaped, working opened straight from disk \u2014 plus a print path on A4 portrait',
      'The log persists under kontivo-baby-log-v1 in this browser only, with a two-step Clear everything and a week-seven Tuesday sample \u2014 one deliberately unparseable time \u2014 that loads on first visit; the page states plainly: arithmetic, never advice',
    ],
  },
]

export const Q23_BABY_LOG_SEO_TITLES: Record<string, string> = {
  'baby-log': 'Baby Log — the day\u2019s feeds, naps and diapers, honestly counted',
}

export const Q23_BABY_LOG_SEO_DESCRIPTIONS: Record<string, string> = {
  'baby-log':
    'Log the day\u2019s feeds, naps and diapers in one tab \u2014 free-text times (\u201C6 am\u201D, \u201Cafter the bath\u201D), gaps computed only where they parse, counts kept live \u2014 and export one script-free HTML file. Arithmetic, never advice. No account; the log saves in this browser.',
}
