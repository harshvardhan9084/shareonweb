import type { AppDef } from '@/lib/registry'

// Q12 — five tools the broader-thinning pass surfaced as jobs the catalog
// answered only partially or not at all: a WCAG contrast checker for the
// design shelf (the "contrast checker" search seed existed before the tool
// did), a bill split and tip splitter, the CGPA-and-percentage conversion
// AKTU students actually type (the audience Repeat Rank is built for), the
// SIP and compound-growth projection, and a URL parser for the developer
// bench. All five are instant, all five compute in the tab with no network
// code, and none of them keeps a localStorage key — reload resets every one,
// which for these jobs is the honest default: the numbers belong to the
// moment they were asked in.

export const Q12_APPS: AppDef[] = [
  {
    id: 'contrast-checker',
    name: 'Contrast Checker',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Score a foreground and background pair against the WCAG contrast rules, with AA and AAA verdicts on real sample text, live as you pick.',
    description:
      'Contrast Checker answers the accessibility question the eye cannot: is this text readable on this background, by the numbers a court and a screen-reader audit would use. Type or pick a foreground and a background color (three-digit hex is expanded, six-digit is expected, and an invalid value is refused with the reason named) and the tool computes the WCAG contrast ratio from the published relative-luminance formula, printed beside the result so the math is checkable rather than trusted. Four verdicts land as clear badges: AA for normal text at 4.5:1, AAA for normal text at 7:1, AA large text at 3:1, and UI components and icons at 3:1. Below the numbers, a live sample block renders your own pair at three type sizes with AA- and AAA-sized text, so the verdict is read on real text and not on a number alone. A swap button trades the pair in one click, and both colors accept the native picker beside the hex field. Alpha is deliberately not supported: semi-transparent pairs resolve to a different solid color depending on what is underneath, and pretending otherwise would produce a score for a color you are not actually shipping.',
    icon: 'palette',
    intents: [
      'contrast checker',
      'wcag contrast ratio',
      'color contrast test',
      'aa aaa contrast checker',
      'accessible color pair',
      'text color accessibility',
    ],
    features: [
      'WCAG contrast ratio computed from the published relative-luminance formula, shown beside the score',
      'AA normal (4.5:1), AAA normal (7:1), AA large (3:1) and UI-component (3:1) badges',
      'Live sample text on your own pair at three sizes, so the verdict is read on real text',
      'Three-digit hex expanded, six-digit expected, invalid values refused with the reason named',
      'One-click swap of the pair, plus native color pickers beside each hex field',
      'No storage: reload resets the panel, nothing about your palette is remembered',
    ],
    howItWorks: [
      'Type a hex value or use the picker for foreground and background',
      'The ratio and the four verdict badges update per keystroke',
      'Read the verdict on the sample block, then swap or adjust until the pair passes',
    ],
    deviceNote:
      'Runs entirely on this device: the luminance math is hand-written per keystroke with no library and no network code. Nothing is stored — no localStorage key exists, so reload resets both colors and the sample text.',
  },
  {
    id: 'bill-split',
    name: 'Bill Split & Tip',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Split the bill and the tip across any number of people, with whole-unit rounding that shows exactly where the remainder goes.',
    description:
      'Bill Split & Tip does the arithmetic the table argues about after dinner. Enter the bill total, pick a tip (0, 5, 10 or 15 percent presets or a custom figure), set the number of people, and the split computes live: the tip amount, the grand total, each person\u2019s exact share to two decimals, and the amount per person if the tip were absent. A whole-unit rounding switch rounds every person\u2019s share up to the nearest whole unit of your currency and states the honest consequence in plain numbers: how much extra the table pays in total and where the rounded shares stop being exact. Everything is currency-agnostic — the tool shows plain numbers in your currency\u2019s units and never assumes a symbol or an exchange rate. No sign-up, no storage, no upload; the bill is nobody\u2019s business but the table\u2019s.',
    icon: 'divide',
    intents: [
      'bill split',
      'tip calculator',
      'split bill calculator',
      'divide bill among friends',
      'restaurant bill splitter',
      'tip and split',
    ],
    features: [
      'Tip presets (0, 5, 10, 15%) plus a custom percentage, applied live',
      'Any number of people from 1 to 50, each share shown to two decimals',
      'Whole-unit rounding that states the exact overpay it introduces',
      'Per-person share with and without the tip, so the two lines never blur',
      'Currency-agnostic: plain numbers, no symbol, no exchange-rate guesses',
      'No storage: reload resets the panel and the bill is remembered by no one',
    ],
    howItWorks: [
      'Type the bill total, set the number of people, pick or type a tip percent',
      'Read the tip, the grand total and the per-person share live',
      'Flip the rounding switch if the table pays in whole units; the overpay is stated, not hidden',
    ],
    deviceNote:
      'Runs entirely on this device: the math is plain arithmetic in this tab, no network code, no localStorage key. Reload clears everything; a shared bill is transient by nature and the tool treats it that way.',
  },
  {
    id: 'cgpa-percentage',
    name: 'CGPA \u2194 Percentage',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Convert CGPA to percentage and back under the published conventions — AKTU, CBSE, linear and custom — with the formula printed beside every result.',
    description:
      'CGPA \u2194 Percentage converts the one number every application form asks for, honestly. The catch with this conversion is that there is no single formula: institutions publish their own, so the tool carries four conventions and refuses to pick one for you — the AKTU circular\u2019s (CGPA \u2212 0.75) \u00d7 10 for its 10-point B.Tech scale, CBSE\u2019s \u00d7 9.5, the plain linear \u00d7 10, and a custom multiplier for your own circular. Both directions convert live: CGPA to percentage, and percentage back to CGPA with the inverse formula printed beside it, and out-of-range inputs (a CGPA above 10, a percentage above 100, negative values) are refused with the limit named rather than silently clamped. A semester list converts a pasted set of SGPAs into an equal-credit mean, and the assumption is stated in plain words: real CGPAs are credit-weighted, and a transcript\u2019s credits are what make that number official. Every result carries the formula that produced it, because a conversion that hides its rule is just a rumor with a decimal point.',
    icon: 'school',
    intents: [
      'cgpa to percentage',
      'percentage to cgpa',
      'aktu cgpa converter',
      'cgpa calculator',
      'sgpa to cgpa',
      'cgpa conversion formula',
    ],
    features: [
      'Four published conventions: AKTU (CGPA \u2212 0.75) \u00d7 10, CBSE \u00d7 9.5, linear \u00d7 10, custom multiplier',
      'Both directions live, with the exact formula (and its inverse) printed beside every result',
      'Out-of-range inputs refused with the limit named — a CGPA above 10 does not get silently clamped',
      'Semester list mode: paste SGPA values, get the equal-credit mean with the assumption stated',
      'The AKTU pairing matters: this is the conversion the application forms for AKTU students actually ask for',
      'No storage: reload resets the panel, no localStorage key',
    ],
    howItWorks: [
      'Pick the convention your institution publishes (the tool shows each formula before you choose)',
      'Type a CGPA or a percentage — the other side fills live, with the rule shown',
      'For several semesters, paste the SGPA list and read the equal-credit mean and its caveat',
    ],
    deviceNote:
      'Runs entirely on this device: four formulas and a mean, computed per keystroke with no library and no network code. Nothing is stored — no localStorage key exists, and reload clears the panel.',
  },
  {
    id: 'sip-growth',
    name: 'SIP & Compound Growth',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Project a monthly SIP or a one-time sum with step-up and inflation in today\u2019s money — year by year, with the assumptions stated in plain sight.',
    description:
      'SIP & Compound Growth projects what a fixed habit turns into, and it keeps its assumptions where you can see them. Choose a monthly SIP or a one-time lumpsum, set an expected annual return, a horizon in years and an optional yearly step-up that raises the monthly amount every 12 months; the projection compounds monthly (annual rate \u00f7 12, the standard SIP convention, stated on the page) and lays out the full year-by-year table: contributed so far, estimated value, and the gain. An optional inflation field prints the same end value in today\u2019s money, because a nominal crore and a real one are different numbers. A compact SVG chart draws invested-versus-value so the crossover the compounding makes is visible, and every figure is currency-agnostic. The honesty is the product here: a constant return is an assumption markets do not honor, the projection is arithmetic and not advice, and both sentences are printed on the page rather than implied away.',
    icon: 'landmark',
    intents: [
      'sip calculator',
      'compound interest calculator',
      'investment growth calculator',
      'step up sip calculator',
      'lumpsum return calculator',
      'future value calculator',
    ],
    features: [
      'Monthly SIP and one-time lumpsum modes, with an optional yearly step-up percent',
      'Monthly compounding at the stated convention (annual rate \u00f7 12), year-by-year table',
      'Optional inflation field that reprints the end value in today\u2019s money',
      'Compact SVG chart of invested versus estimated value, drawn in-tab',
      'Currency-agnostic plain numbers; horizon from 1 to 40 years',
      'No storage: reload resets the panel, nothing about your plan is remembered',
    ],
    howItWorks: [
      'Pick SIP or lumpsum, set the amount, expected return, years and an optional step-up',
      'The table and chart update live: contributed, value and gain, year by year',
      'Add an inflation percent to see the end value in today\u2019s money before you trust it',
    ],
    deviceNote:
      'Runs entirely on this device: the compounding loop and the chart are computed and drawn in this tab with no network code. Nothing is stored — no localStorage key exists, so reload resets the projection.',
  },
  {
    id: 'url-parser',
    name: 'URL Parser',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Tear a URL into every part it is made of — host, path, params decoded, duplicates counted — and rebuild it with edits, live.',
    description:
      'URL Parser is the teardown and rebuild bench for the strings that arrive half-broken. Paste any URL and every part lands in its own row via the browser\u2019s own URL API: protocol, hostname, explicit port (with the default port named when absent), path split into readable segment chips, the fragment, and a query table where every key shows its decoded value beside the raw one — duplicate keys are counted and listed instead of silently overwritten, which is where most parsers lie. Credentials in a URL are reported as present or absent and never displayed, because a parser has no business echoing a password back. Editing works in both directions: add, edit or remove a parameter and the URL rebuilds live with correct percent-encoding, so the encoded and decoded forms can be compared side by side. Malformed input is refused with the browser\u2019s own reason named, not a generic error, and a sample URL is one click away. No storage, no network — the whole job is string arithmetic in the tab.',
    icon: 'link-2',
    intents: [
      'url parser',
      'parse url online',
      'query string parser',
      'url query parameter editor',
      'split url into parts',
      'decode url parameters',
    ],
    features: [
      'Every URL part in its own row: protocol, hostname, port, segments, fragment, query',
      'Query table with decoded and raw values side by side; duplicate keys counted and listed',
      'Credentials reported as present or absent and never echoed back',
      'Live rebuild: add, edit or remove a parameter and the URL re-encodes correctly',
      'Malformed URLs refused with the browser\u2019s own reason, plus a one-click sample',
      'No storage: reload resets the panel, nothing about the pasted URL is remembered',
    ],
    howItWorks: [
      'Paste the URL — the teardown fills live, with segments and params decoded',
      'Edit, add or remove parameters in the table and watch the URL rebuild with correct encoding',
      'Compare raw and decoded values, then copy either form',
    ],
    deviceNote:
      'Runs entirely on this device: the teardown and rebuild ride the browser\u2019s built-in URL API inside this tab, with no network code. Nothing is stored — no localStorage key exists, and reload clears the panel.',
  },
]

// The Q12 SEO layer, same fragment discipline as Q8 and Q11 and the same
// honesty rule: every sentence here mirrors behavior the page actually ships.
export const Q12_SEO_TITLES: Record<string, string> = {
  'contrast-checker': 'Contrast Checker — WCAG AA/AAA color contrast ratio',
  'bill-split': 'Bill Split & Tip — divide the bill among friends fairly',
  'cgpa-percentage': 'CGPA to Percentage — AKTU, CBSE and custom converters',
  'sip-growth': 'SIP Calculator — step-up, inflation and yearly growth table',
  'url-parser': 'URL Parser — split a URL into parts, decode and rebuild',
}

export const Q12_SEO_DESCRIPTIONS: Record<string, string> = {
  'contrast-checker':
    'Score two colors against the WCAG rules: ratio from the published luminance formula, AA and AAA badges, sample text on your own pair. Computed in this tab.',
  'bill-split':
    'Split the bill and the tip across any number of people, with whole-unit rounding that states its overpay. Plain numbers, live, nothing stored.',
  'cgpa-percentage':
    'Convert CGPA to percentage and back under the published conventions — AKTU, CBSE, linear, custom — with the formula printed beside every result. Live, on-device.',
  'sip-growth':
    'Project a monthly SIP or lumpsum with step-up and inflation in today\u2019s money: year-by-year table and chart, monthly compounding, assumptions stated.',
  'url-parser':
    'Tear a URL into every part: host, path segments, query params decoded with duplicates counted, credentials never echoed. Edit and rebuild, live, in the tab.',
}
