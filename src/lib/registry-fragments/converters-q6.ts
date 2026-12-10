import type { AppDef } from '@/lib/registry'

// Q6 converter-category growth — six text/number/coordinate tools. Every one
// is pure string or arithmetic work computed in the tab: a hand-written
// percent scanner, a hand-checked 65-name HTML5 entity table, real ISO-8601
// week math, published per-cup gram averages labeled as estimates, a rules-
// based name tokenizer, and sign-based hemisphere math. No fetch code exists
// on any of these pages; the map links are strings the page builds, not
// requests it makes.

export const CONVERTERS_Q6_APPS: AppDef[] = [
  {
    id: 'url-encode',
    name: 'URL Encode & Parse',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'Escape, unescape and take a URL apart — with honest errors that name the exact broken %XX.',
    description:
      'URL Encode & Parse encodes and decodes in three modes — Component (encodeURIComponent), Full URI (encodeURI) and Strict RFC 3986, which additionally escapes ! \' ( ) * — live as you type. The decode direction is a hand-written scanner, not decodeURIComponent: a malformed % escape is reported with its exact character index and the raw text around it, and the decoded bytes are validated as UTF-8 byte by byte so a truncated sequence names its offset. The parse panel feeds a URL to the browser\'s own URL and URLSearchParams: protocol, host, port (or "default"), path, hash, and every query pair percent-decoded with a copy button per row — the "+"-means-space form-encoding difference stated on the page. No fetch, no network.',
    icon: 'link-2',
    intents: [
      'url encode',
      'url decode',
      'percent encoding',
      'encodeuricomponent online',
      'decode url online',
      'parse url query params',
      'split url into parts',
      'url encoder decoder',
    ],
    features: [
      'Three encode modes: Component, Full URI, and Strict RFC 3986 that also escapes ! \' ( ) *',
      'Decode errors name the exact character index and show the raw bytes around the broken escape',
      'Decoded bytes are validated as UTF-8 byte by byte — truncated sequences name their byte offset',
      'An auto-decode peek shows what already-escaped input decodes to without flipping direction',
      'Parse panel built on URL and URLSearchParams: protocol, host, port or default, path, hash',
      'Query table with every key and value percent-decoded and a copy button per row',
      'The "+"-means-space form-encoding difference between the two panels is stated, not hidden',
    ],
    howItWorks: [
      'Paste text or an escaped string — the encode/decode output updates live',
      'Flip direction or mode with the chips; failures come back with a position, not just a red X',
      'Paste a full URL below to read its protocol, host, path and decoded query pairs',
    ],
    deviceNote:
      'Runs entirely on this device. Encoding, the percent scanner and URL parsing are string work in this tab; the page contains no request code, and both inputs autosave to this browser only.',
  },
  {
    id: 'html-entities',
    name: 'HTML Entities',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'Escape and unescape HTML entities live — with real HTML5 names and honest pass-through counting.',
    description:
      'HTML Entities escapes and unescapes live as you type. Escape has three modes: Basic (the five markup-critical characters), All non-ASCII (every code point above 127 becomes a numeric &#xHHHH; reference), and Named, which uses a built-in table of 65 real HTML5 named entities — amp, nbsp, hellip, mdash, euro, the Greek letters and more — falling back to numeric for anything it does not know, because an invented name renders as literal text. Unescape handles named, decimal and hex references in one pass, only decodes with the semicolon present, keeps HTML\'s case-sensitivity, range-guards numeric values, and counts unknown entities that pass through untouched. A breakdown list names every replacement found so the transform can be checked by eye.',
    icon: 'code',
    intents: [
      'html entities',
      'escape html online',
      'unescape html entities',
      'convert special characters to html',
      'ampersand to &amp;',
      'html entity decoder',
      'encode unicode for html',
      'nbsp to space',
    ],
    features: [
      'Escape modes: Basic five characters, all non-ASCII numeric, or named where possible',
      'A hand-checked table of 65 real HTML5 names — no invented names, numeric fallback instead',
      'Unescape handles named, decimal &#NNNN; and hex &#xHHHH; in one pass',
      'Unknown names and out-of-range numbers pass through untouched and are counted honestly',
      'A per-entity breakdown names each replacement and each pass-through with its reason',
      'Semicolon strictness and case-sensitivity match how browsers actually parse references',
    ],
    howItWorks: [
      'Paste markup, unicode and quotes — the escaped or unescaped copy updates live',
      'Switch direction and mode with the aria-pressed chips',
      'Check the breakdown list to see exactly which entities changed and which did not',
    ],
    deviceNote:
      'Runs entirely on this device — both directions are single-pass string transforms in this tab. The text autosaves to this browser only, and the direction and mode choices are remembered.',
  },
  {
    id: 'epoch',
    name: 'Epoch Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'Unix seconds or milliseconds to dates and back — ISO weeks, a 200-row batch, and the honest 2038 note.',
    description:
      'Epoch Converter reads a timestamp and states its assumption: twelve or more digits means milliseconds, eleven or fewer means seconds, with a chip to override and a line that says which reading is in force. The card shows ISO 8601 UTC, the instant with the device\'s UTC offset and IANA zone name, a local readable string, weekday, day-of-year, the true ISO-8601 week number (Thursday-based math, week-year spelled out when it differs), a relative distance phrased like the JWT tool, and a leap-year verdict. The reverse panel converts datetime-local fields to seconds and milliseconds under a local/UTC choice. A batch table takes up to 200 lines, flags invalid rows with their own reason, and never stops the run. Signed 32-bit time_t ends at 2038-01-19T03:14:07Z — the sample includes it, and this tool handles the far wider double range.',
    icon: 'calendar-clock',
    intents: [
      'epoch converter',
      'unix timestamp to date',
      'timestamp converter',
      'convert epoch to date online',
      'iso week number',
      'date to unix timestamp',
      '2038 problem timestamp',
      'batch timestamp converter',
    ],
    features: [
      'Seconds-vs-milliseconds auto-detect with the assumption stated and a toggle to override',
      'ISO 8601 UTC, device-offset ISO with IANA zone name, and a local readable string',
      'Correct ISO-8601 week math — January 1 is not always week 1, and the week-year is shown',
      'Relative distance ("in 3 h 12 m") and a leap-year verdict for the local year',
      'datetime-local reverse conversion with an explicit local/UTC choice',
      'Batch of up to 200 lines with per-row reasons that never stop the run',
      'The 32-bit time_t wall at 2038-01-19T03:14:07Z is in the sample and explained in the note',
    ],
    howItWorks: [
      'Type or paste a timestamp — every readout fills in live with the unit assumption stated',
      'Pick a date in the reverse panel to get seconds and milliseconds in either zone',
      'Drop a list into the batch panel; invalid lines are flagged, the rest converts',
    ],
    deviceNote:
      'Runs entirely on this device with Date, Intl and plain arithmetic. Local strings follow the device clock and zone. The batch list autosaves to this browser only; the unit and zone chips are remembered.',
  },
  {
    id: 'recipe-units',
    name: 'Recipe Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'Cups to grams, ×¼–×8 recipe scaling and oven temps — with the US/UK volume difference stated.',
    description:
      'Recipe Converter converts cooking volumes through exact published factors anchored to the milliliter — the US set derives from the exact US gallon, the UK set from the exact imperial gallon, and the ~4% fl-oz and ~20% pint differences are stated on the panel. The ingredient table converts cups/tbsp/tsp ⇄ grams and ounces for 25 ingredients using the commonly published per-cup averages, labeled as estimates — brands and humidity differ — while the ounce is exact. The scaler parses one ingredient per line: decimals, fractions, mixed numbers like "1 1/2" and the ½ ¼ ¾ ⅓ ⅔ ⅛ glyphs, multiplies by ×¼–×8, and re-emits vulgar fractions where clean and decimals otherwise, with unrecognized lines passed through unchanged and counted. An oven panel converts °F ⇄ °C both ways with a fan-assist rule of thumb.',
    icon: 'divide',
    intents: [
      'cups to grams',
      'recipe converter',
      'convert cups to grams flour',
      'recipe scaler',
      'double a recipe',
      'celsius to fahrenheit oven',
      'uk pint to us pint',
      'tablespoon to ml',
    ],
    features: [
      'Volume ⇄ volume in cooking units with exact US gallon and imperial gallon factors',
      'The US/UK difference is stated, never hidden — UK fl oz ~4% smaller, UK pint ~20% larger',
      '25 per-cup gram averages labeled as estimates; tbsp = cup/16 and the ounce are exact',
      'Scaler parses decimals, fractions, mixed numbers and ½ ¼ ¾ ⅓ ⅔ ⅛-style glyphs',
      'Scaled lines re-emit as clean fractions or decimals — "1.5 tbsp", never "1.500"',
      'Unrecognized lines pass through unchanged and are counted with their line numbers',
      'Oven °F ⇄ °C both ways plus a fan-assist row labeled as a rule of thumb',
    ],
    howItWorks: [
      'Type a volume and pick units — both sides convert live at your chosen significant digits',
      'Pick an ingredient for cups-to-grams, or paste a recipe into the scaler and pick ×¼–×8',
      'Check the pass-through list to see which lines the scaler could not parse, and why',
    ],
    deviceNote:
      'Runs entirely on this device with plain arithmetic. Per-cup gram weights are published averages, not standards — the panel says so in those words. The recipe list autosaves to this browser only.',
  },
  {
    id: 'case-convert',
    name: 'Case Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'camelCase, snake_case, kebab and more — with a visible token split that shows how every name parsed.',
    description:
      'Case Converter rebuilds your text into eleven useful cases live as you type, each row copyable. The real work is the tokenizer: non-word characters end tokens, letter↔digit boundaries split while digit runs stay whole (route66mapper → route_66_mapper), lower→upper humps split, the last capital of an acronym run starts a new word when two or more lowercase letters follow (XMLHttpRequest → XML|Http|Request), a single trailing lowercase stays with the run (URLs stays URLs), and a bare "i" before two or more capitals rides with them (parseiOS → parse|iOS). The token split shows as chips above the grid so every transform is checkable, and an eleventh row reports the word count. Honest limits are stated: with no dictionary, a glued acronym like HELLOworld reads HELL|Oworld.',
    icon: 'case-sensitive',
    intents: [
      'case converter',
      'camelcase converter',
      'snake case online',
      'kebab case converter',
      'title case converter',
      'constant case',
      'split camelcase into words',
      'pascal case converter',
    ],
    features: [
      'Eleven rows: camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab, dot.case, Title, Sentence, lowercase, UPPERCASE, path/case',
      'A real tokenizer: digit seams stay whole (route66mapper → route_66_mapper)',
      'Acronym-aware: XMLHttpRequest → XML|Http|Request, parseiOS → parse|iOS',
      'The token split shows as chips so every transform can be checked by eye',
      'A word-count and split-preview row closes the grid',
      'Copy button on every row; trim and acronym-handling toggles are remembered',
      'The glue case (HELLOworld) is documented honestly rather than silently mis-split',
    ],
    howItWorks: [
      'Paste a name, label or sentence — the grid rebuilds live as you type',
      'Check the chips to see how your text was tokenized before any case was applied',
      'Copy any row with its button, or toggle acronym handling to compare splits',
    ],
    deviceNote:
      'Runs entirely on this device — the tokenizer is hand-written with no dictionary or library. The text autosaves to this browser only, and the two tokenizer toggles are remembered.',
  },
  {
    id: 'coords',
    name: 'Coordinate Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline: 'Decimal ⇄ DMS ⇄ DM with named range errors, local map links, and a 200-row batch table.',
    description:
      'Coordinate Converter switches between decimal degrees, degrees-minutes-seconds and degrees-decimal-minutes, live in both directions. DMS seconds carry exactly five decimals with a carry when rounding lands on 60; hemisphere letters come from the sign (zero and positive are N/E) or can be shown as signs; range errors are named in words — latitude within ±90°, longitude within ±180°, minutes and seconds inside 0–60. The link builders assemble Google Maps and OpenStreetMap URLs from the current values — strings this page builds, opened in a new tab, never fetched. A batch table converts up to 200 "lat, lon" lines with a per-row reason for each invalid one, and a note pairs the page with EXIF Studio: GPS decimals read from a photo paste straight in.',
    icon: 'mappin',
    intents: [
      'decimal to dms',
      'coordinates converter',
      'gps coordinates format',
      'lat long to degrees minutes seconds',
      'google maps link from coordinates',
      'openstreetmap coordinates',
      'dms to decimal degrees',
      'convert gps coordinates online',
    ],
    features: [
      'Decimal ⇄ DMS live both ways, plus a degrees + decimal-minutes readout',
      'Seconds rounded to exactly five decimals, with a carry when rounding lands on 60',
      'Hemisphere letters (N/S/E/W) from the sign, or signed output — a toggle remembers which',
      'Named range errors: ±90° latitude, ±180° longitude, minutes and seconds inside 0–60',
      'Google Maps and OpenStreetMap links built locally — copy or open in a new tab',
      'Batch of up to 200 "lat, lon" lines with per-row reasons that never stop the run',
      'A pairing note: GPS decimals from EXIF Studio paste straight in',
    ],
    howItWorks: [
      'Type decimal latitude and longitude — DMS, DM and the map links fill in live',
      'Or type degrees, minutes and seconds with an N/S, E/W chip to get decimals back',
      'Paste a list of pairs into the batch panel; invalid lines are flagged, the rest converts',
    ],
    deviceNote:
      'Runs entirely on this device — the map links are strings the page builds and opens in a new tab, not requests it makes. The batch list autosaves to this browser only; display choices are remembered.',
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const CONVERTERS_Q6_SEO_TITLES: Record<string, string> = {
  'url-encode': 'URL Encode & Parse — Percent-Encoding In-Browser',
  'html-entities': 'HTML Entities — Escape & Unescape In-Browser',
  epoch: 'Epoch Converter — Unix Timestamps, ISO Weeks',
  'recipe-units': 'Recipe Converter — Cups To Grams, Scale & Oven',
  'case-convert': 'Case Converter — camelCase, snake_case & 9 More',
  coords: 'Coordinate Converter — Decimal, DMS & Map Links',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const CONVERTERS_Q6_SEO_DESCRIPTIONS: Record<string, string> = {
  'url-encode':
    'Encode and decode URLs in three modes, take a URL apart with the browser parser, and get exact positions for broken %XX escapes — all on-device.',
  'html-entities':
    'Escape and unescape HTML entities live — basic, all-numeric, or 65 real HTML5 names with honest fallbacks; unknown entities pass through, counted.',
  epoch:
    'Convert Unix seconds or milliseconds to dates and back — ISO week math, local-zone readouts, a 200-row batch table, and the honest 2038 time_t note.',
  'recipe-units':
    'Convert cups to grams with published per-cup averages labeled as estimates, scale recipes ×¼–×8, and get exact US/UK volume and oven temps on-device.',
  'case-convert':
    'Convert text between camelCase, snake_case, kebab and nine more cases, with a visible token split that shows exactly how every name was parsed.',
  coords:
    'Convert decimal coordinates to degrees-minutes-seconds and back, with range errors named, map links built locally, and a 200-row batch table — on-device.',
}
