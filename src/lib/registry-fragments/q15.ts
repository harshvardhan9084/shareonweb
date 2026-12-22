import type { AppDef } from '@/lib/registry'

// Q15 — the broader-thinking five, third count. The discovery pass walked
// every shelf first and checked each candidate against the full 249-tool
// registry before anything was written — the same dedupe discipline Q12, Q13
// and Q14 ran, and it rejected five ideas in the same breath: a macro-split
// calorie calculator (Body Metrics Studio already extends its TDEE into
// maintain/loss/gain targets), an overtime-pay calculator (Salary Converter
// applies the multiplier on top of the base and prints the pipeline), a tip
// calculator (Bill Split & Tip owns the tip presets and the whole-unit
// rounding), a pregnancy countdown (the Due Date Estimator runs Naegele's
// rule with cycle adjustment), and a workout-interval timer (Timer Studio
// already runs tabata prepare/work/rest cycles on timestamp-accurate clocks).
// Five jobs nobody owned survived: the translation of a curl command into the
// fetch call it names (API Tester sends requests; nothing on the bench READS
// the command text), the year-by-year asset schedule behind the word
// depreciation, the guided breath (Timer Studio's clocks count work and rest,
// not inhale and exhale), the colored noise Sound Tools' tone generator does
// not make, and the size chart that is a lookup table rather than a unit
// factor — Unit Converter's scope stays at exact published factors, and a
// shoe chart is a convention, not an equation, so it earns its own page with
// the chart printed openly. All five are instant, all five compute in the tab
// with no network code, and none of them keeps a localStorage key — reload
// resets every panel, which for these jobs is the honest default.

export const Q15_APPS: AppDef[] = [
  {
    id: 'curl-to-fetch',
    name: 'Curl to Fetch',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Paste a curl command and read the fetch call it becomes — headers, body and auth translated, and every flag that needs no translation named.',
    description:
      'Curl to Fetch reads the command a terminal user already has and writes the browser code it names — and it is a translator, not a sender: the request is never executed, because API Tester is the bench that actually fires one. The parser handles the everyday grammar: -X methods, -H headers (repeated as many times as the command carries), -d and --data-raw and --data-binary bodies, -F multipart parts, -u basic auth, cookie flags, quoted strings single and double, and backslash line continuations, so a command copied straight from documentation pastes in as-is. The output is a fetch call with the method chosen honestly (the flag\u2019s method, or POST when a body implies it, or GET), headers as an object, and a body that shows JSON.stringify around a parsed object when the payload parses as one, the raw string when it does not, and a FormData block when the parts are multipart \u2014 with the browser-sets-the-boundary note printed where it belongs. The flags that need no translation are named with their reasons instead of being swallowed: -L because fetch follows redirects by default, --compressed because the decompression is automatic, -v and -s because terminal output has no browser equivalent. And the limits are stated: -k has no honest equivalent (fetch has no insecure mode; a failing certificate fails), and a timeout is AbortController\u2019s job, not this page\u2019s. Unknown flags land in a warnings list with the flag named, never dropped silently. A sample fills the panel in one click, the copy button hands over the code, and no storage exists \u2014 reload wipes the command.',
    icon: 'arrow-right-left',
    intents: [
      'curl to fetch',
      'curl converter',
      'curl to javascript',
      'curl command converter',
      'convert curl to fetch api',
      'curl to js code',
    ],
    features: [
      'Method, headers, bodies (-d, --data-raw, --data-binary), -F multipart, -u auth and cookies parsed from quoted, line-continued commands',
      'The fetch call printed with the method chosen honestly: the flag\u2019s, POST when a body implies it, GET otherwise',
      'A body that shows JSON.stringify around parsed JSON, the raw string otherwise, and FormData for multipart with the boundary note',
      'Flags that need no translation named with reasons: -L, --compressed, -v, -s \u2014 and the two honest differences: -k and timeouts',
      'Unknown flags land in a warnings list with the flag named; a non-curl paste is refused with the reason',
      'No storage and no send: the command is parsed as text in this tab, and no network code exists on the page',
    ],
    howItWorks: [
      'Paste the curl command \u2014 straight from a terminal or a docs page, continuations and quotes included',
      'Read the fetch call, the parsed header table and the warnings; adjust anything the command left implicit',
      'Copy the code into your page \u2014 when you actually want the request sent, API Tester is the bench for that',
    ],
    deviceNote:
      'Runs entirely on this device: a text-to-text parse with no library and no network code \u2014 the command is never executed and never leaves the page. Nothing is stored \u2014 no localStorage key exists, so reload clears the command and the output.',
  },
  {
    id: 'depreciation',
    name: 'Depreciation Calculator',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Straight-line, declining balance and double-declining, year by year \u2014 every row prints its arithmetic and the schedule refuses to cross salvage.',
    description:
      'Depreciation Calculator builds the asset schedule the word implies, one row per year, with the arithmetic printed beside every charge so the table is checkable rather than trusted. Three methods ride behind a toggle: straight-line, the same charge every year \u2014 (cost \u2212 salvage) \u00f7 life, with the divisor printed; declining balance at any rate you set, where the charge is the book value \u00d7 rate and the shrinking base is the point; and double-declining, the declining method with the rate fixed at 2 \u00f7 life, printed as the fraction it is. The one rule the schedule does not break is salvage: a declining charge that would take the book value below salvage is capped at it, the row where the cap landed is named in place, and the remaining years run flat with the fact stated \u2014 because an asset\u2019s book value crossing into negative territory is a schedule lying, not a schedule working. Straight-line is written so the final year absorbs the exact remainder rather than drifting by a rounding cent. The inputs are guarded with the limits named: salvage greater than cost is refused, a life under one year or a non-integer life is refused, negative numbers are refused \u2014 each with the sentence saying which limit bit. A summary line reads the first-year charge, the total depreciated and the closing value; a sample fills the panel in one click. The honesty the page owes: depreciation conventions differ by jurisdiction and by asset class, and what this panel computes is the arithmetic of the three methods \u2014 not tax advice, and not the rule your jurisdiction\u2019s schedule uses unless it happens to match. No storage \u2014 reload resets every input and the table with them.',
    icon: 'landmark',
    intents: [
      'depreciation calculator',
      'straight line depreciation',
      'declining balance calculator',
      'double declining depreciation',
      'asset depreciation schedule',
      'book value calculator',
    ],
    features: [
      'Three methods behind a toggle: straight-line, declining balance at any rate, and double-declining with the rate fixed at 2 \u00f7 life',
      'A year-by-year table: opening value, charge, accumulated and closing, with the method\u2019s formula printed beside every row',
      'The salvage rule kept visibly: declining charges cap at salvage, the capped row is named, and the flat years after it are stated',
      'Straight-line\u2019s final year absorbs the exact remainder instead of drifting by a rounding cent',
      'Inputs refused with the limit named: salvage above cost, non-integer or sub-one-year life, negative amounts',
      'No storage: reload clears the cost, the rate, the life and the schedule',
    ],
    howItWorks: [
      'Type the cost, the salvage value and the useful life, then pick the method \u2014 or start from the sample',
      'Read the year-by-year schedule with its arithmetic, the cap point if declining, and the summary line',
      'Compare methods by switching behind the same inputs; reset by closing the tab',
    ],
    deviceNote:
      'Runs entirely on this device: division, multiplication and a per-year loop \u2014 plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the inputs and the schedule.',
  },
  {
    id: 'breathing-guide',
    name: 'Breathing Guide',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Box, 4-7-8 and resonant breathing with a phase clock and cycle count \u2014 timed on timestamps, not intervals, the way a pattern this slow must be.',
    description:
      'Breathing Guide paces the breath patterns people actually search by name: box breathing at 4-4-4-4 (the seal-and-hold pattern), 4-7-8 (the long-exhale settle-down), and resonant breathing at 5.5-5.5 (the coherent pace the research names), plus a custom panel where every phase length is yours \u2014 a phase set to zero is skipped and the resulting sequence is shown before you start, so the pattern you run is the pattern you read. The display is one job done plainly: a disc that scales with the phase (expanding on the inhale, holding where it is, contracting on the exhale) with the phase name, the seconds remaining in the phase and the completed cycle count under it. The timing runs the discipline the site\u2019s clocks already run: performance.now() timestamps inside a requestAnimationFrame loop, so a throttled tab loses frames, not the pattern \u2014 an interval-counter timer drifts exactly when a phone locks its screen, which is when someone is most likely to be mid-breath. An optional soft tone marks each phase change, synthesized through WebAudio with no audio file and no network, off by default and off stays off. Pause, resume and reset ride the same timestamps, so a paused minute costs nothing. The honesty the page owes is the health kind: this is a pacing aid, not medical advice; breath patterns can make some people dizzy, and the page says stop rather than push through. Nothing is stored \u2014 no localStorage key exists, so reload returns the panel to its first pattern.',
    icon: 'wind',
    intents: [
      'box breathing',
      '4-7-8 breathing',
      'breathing exercise',
      'resonant breathing',
      'coherent breathing',
      'breathing timer',
    ],
    features: [
      'The three named patterns \u2014 box 4-4-4-4, 4-7-8, resonant 5.5-5.5 \u2014 plus custom phase lengths with zeros skipped visibly',
      'A disc that scales with the phase, the phase name, seconds remaining and the cycle count, updated live',
      'Timestamp-driven timing (performance.now + rAF): a throttled or locked phone loses frames, not the pattern',
      'An optional soft WebAudio tone on each phase change \u2014 synthesized, off by default, no file, no network',
      'Pause, resume and reset on the same timestamps, so pausing costs nothing',
      'No storage: reload resets the pattern, the custom lengths and the cycle count',
    ],
    howItWorks: [
      'Pick a pattern \u2014 or open the custom panel and set every phase length, with skipped phases named',
      'Press start and follow the disc: the phase, the seconds remaining and the cycles count up as you go',
      'Pause or adjust the tone whenever; reload wipes the panel entirely',
    ],
    deviceNote:
      'Runs entirely on this device: phase arithmetic on performance.now() timestamps in a requestAnimationFrame loop, with an optional oscillator tone \u2014 no library, no network call, no audio file. Nothing is stored \u2014 no localStorage key exists, and reload clears the panel.',
  },
  {
    id: 'noise-generator',
    name: 'Noise Generator',
    category: 'audio',
    status: 'live',
    kind: 'instant',
    tagline:
      'White, pink and brown noise synthesized sample by sample in this tab and looped live \u2014 a volume dial, a sleep timer, no files, no streams.',
    description:
      'Noise Generator makes the three colors of masking sound from arithmetic rather than audio files: white noise from uniform random samples, pink noise through the published Paul Kellet filter (the cascaded integrators that tilt the spectrum down three decibels per octave), and brown noise by integrating white with a leak, the random-walk texture people use for sleep. The synthesis runs when you press play: a five-second buffer is computed sample by sample in the tab and looped through WebAudio \u2014 five seconds long because a longer loop is where the seam hides, and the page names that seam honestly rather than pretending a loop has none. A volume dial rides the gain node, the color switches while playing by swapping the looped buffer, and the sleep timer stops the sound at 15, 30, 45 or 60 minutes on a timestamp-driven countdown that prints the minutes remaining \u2014 the same throttle-proof clock discipline the site\u2019s timers run, so a locked phone still stops on time. The scope is stated where it belongs: this page synthesizes colored noise and nothing else \u2014 no rain, no waves, no recorded soundboards \u2014 because the honest version of masking sound is the one whose provenance you can read in the code. The care the page asks for: keep the volume moderate, and a masking aid is not medical advice \u2014 tinnitus and sleep questions belong with a clinician. No network code exists on the page and no localStorage key does either \u2014 nothing streams, nothing records, and reload resets the dial.',
    icon: 'waves',
    intents: [
      'white noise generator',
      'pink noise',
      'brown noise',
      'noise for sleep',
      'focus noise',
      'sleep sounds online',
    ],
    features: [
      'Three colors synthesized in the tab: white from uniform samples, pink by the Paul Kellet filter, brown by leaky integration',
      'A five-second buffer looped through WebAudio, with the loop seam named instead of hidden',
      'A volume dial on the gain node and color switching mid-play by swapping the buffer',
      'A sleep timer at 15/30/45/60 minutes on a timestamp-driven countdown, with the minutes remaining printed',
      'Scope stated plainly: synthesized colored noise only \u2014 no recorded soundboards, no downloads, no streams',
      'No storage: reload resets the dial and the timer, and nothing about your listening is remembered',
    ],
    howItWorks: [
      'Pick a color and press play \u2014 the buffer synthesizes on the press and loops live',
      'Set the volume, switch colors while it plays, and set the sleep timer if the job is falling asleep',
      'Stop when you want; close the tab and the sound stops with it \u2014 nothing lingers anywhere',
    ],
    deviceNote:
      'Runs entirely on this device: sample-by-sample synthesis into an AudioBuffer looped by WebAudio \u2014 no audio files, no streams, no network code. Nothing is stored \u2014 no localStorage key exists, and the audio stops when the tab closes.',
  },
  {
    id: 'shoe-size',
    name: 'Shoe Size Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'US, UK, EU and foot length in centimetres side by side, men and women \u2014 one chart printed openly, with the between-sizes rule stated.',
    description:
      'Shoe Size Converter does the one job the shopping tab keeps asking for and the unit converter correctly refuses: reading a size across national charts. The honest framing comes first \u2014 shoe sizes are a convention, not a unit, so there is no exact factor and this page is a lookup table with the chart printed in full, not a formula pretending to be one. Two charts ride as data, men\u2019s and women\u2019s, each mapping US, UK and EU sizes against foot length in centimetres \u2014 the measure that travels best between brands, measured standing from heel to the longest toe. Both directions work: pick a region and a size and the row lights up across all four columns; or type a foot length and the nearest rows surface, with the between-sizes question answered the way fitters answer it \u2014 when a length falls between rows, both rows show and the page\u2019s rule is printed: round up. The India note lives where it belongs: Indian sizing follows the UK numbering, so the UK column is the India column, said in one sentence instead of a fifth chart. The limits are on the page because they are the truth of the job: brands vary by up to half a size around any chart, the charts here are the common adult ones (kids\u2019 charts are their own machinery), and a specific brand\u2019s own table wins over any generic one \u2014 this page gets you the right neighborhood, the brand\u2019s ruler confirms the address. No storage \u2014 reload resets the picks, and the chart belongs to the page, not to a session.',
    icon: 'footprints',
    intents: [
      'shoe size conversion',
      'us to uk shoe size',
      'shoe size chart',
      'eu to us shoe size',
      'foot length shoe size',
      'shoe size india',
    ],
    features: [
      'Men\u2019s and women\u2019s adult charts mapping US, UK, EU and foot length in centimetres, printed in full rather than behind a form',
      'Both directions: pick a region and size to light up the row, or type a foot length and read the nearest rows',
      'The between-sizes rule stated where it belongs: between two rows, round up \u2014 the fitters\u2019 rule, printed',
      'The India note in one sentence: Indian sizing follows the UK numbering, so the UK column is the India column',
      'The honesty of the job on the page: sizes are a convention, brands vary by up to half a size, and the chart is a lookup, not a formula',
      'No storage: reload resets the picks, and nothing about your measurements is remembered',
    ],
    howItWorks: [
      'Pick men\u2019s or women\u2019s, then a region and size \u2014 the row shows all four columns at once',
      'Or measure heel to longest toe standing, type the centimetres, and read the nearest rows with the round-up rule applied',
      'Take the neighborhood to the brand\u2019s own chart, which wins over any generic table',
    ],
    deviceNote:
      'Runs entirely on this device: a static chart in the code and a nearest-row lookup \u2014 plain comparison with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the length you typed and the row you picked.',
  },
]

// The Q15 SEO layer, same fragment discipline as Q8, Q11, Q12, Q13 and Q14 and
// the same honesty rule: every sentence here mirrors behavior the page
// actually ships.
export const Q15_SEO_TITLES: Record<string, string> = {
  'curl-to-fetch': 'Curl to Fetch \u2014 paste a curl, read the fetch call',
  depreciation: 'Depreciation Calculator \u2014 straight-line and declining, year by year',
  'breathing-guide': 'Breathing Guide \u2014 box, 4-7-8 and resonant breathing',
  'noise-generator': 'Noise Generator \u2014 white, pink and brown noise in this tab',
  'shoe-size': 'Shoe Size Converter \u2014 US, UK, EU and foot length',
}

export const Q15_SEO_DESCRIPTIONS: Record<string, string> = {
  'curl-to-fetch':
    'Paste a curl command and read the fetch call it becomes: headers, bodies, auth and multipart translated, flags that need no translation named. Parsed in this tab, never sent.',
  depreciation:
    'Straight-line, declining balance and double-declining depreciation, year by year, with every formula printed beside its row and salvage never crossed. Computed in this tab.',
  'breathing-guide':
    'Box 4-4-4-4, 4-7-8, resonant 5.5-5.5 or custom breathing patterns with a phase clock, cycle count and an optional tone. Timestamp-timed, computed in this tab.',
  'noise-generator':
    'White, pink and brown noise synthesized sample by sample in your browser and looped live, with a volume dial and a sleep timer. No files, no streams, nothing stored.',
  'shoe-size':
    'Convert shoe sizes across US, UK, EU and foot length in centimetres, men and women, from a chart printed in full \u2014 with the between-sizes round-up rule stated.',
}
