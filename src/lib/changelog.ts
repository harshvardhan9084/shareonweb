// The public changelog — product-level history with real dates taken from
// the git log (the commit lines are the source; nothing invented). Rendered
// at /changelog.

export interface ChangelogEntry {
  /** ISO date of the batch that shipped (git log date). */
  date: string
  title: string
  items: string[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: '2026-12-22',
    title: 'Q15 \u2014 the broader-thinking five, third count: the command translation, the asset schedule, the breath clock, the colored noise, the size chart (249 \u2192 254)',
    items: [
      'The discovery pass walked every shelf first and checked each candidate against the full 249-tool registry before anything was written \u2014 and five ideas were rejected as duplicates in the same pass, each with the tool that already owned the job named: a macro-split calorie calculator (Body Metrics Studio already extends its TDEE into maintain, mild-loss, loss and gain targets), an overtime-pay calculator (Salary Converter applies the multiplier on top of the base and prints the pipeline), a tip calculator (Bill Split & Tip owns the presets and the whole-unit rounding), a pregnancy countdown (the Due Date Estimator runs Naegele\u2019s rule with cycle adjustment) and a workout-interval timer (Timer Studio already runs tabata prepare/work/rest cycles on timestamp-accurate clocks). Five jobs nobody owned survived: the translation of a curl command into the fetch call it names, the year-by-year asset schedule behind the word depreciation, the guided breath, the colored noise, and the size chart that is a lookup table rather than a unit factor \u2014 Unit Converter\u2019s scope stays at exact published factors, and a shoe chart is a convention, not an equation, so it earns its own page with the chart printed openly.',
      'The developer bench grew to twenty-four with Curl to Fetch (/curl-to-fetch) \u2014 a translator, not a sender. Paste a curl command (quoted strings and backslash continuations survive the paste) and the fetch call comes back with the method chosen honestly (the flag\u2019s, POST when a body implies it, GET otherwise), headers as an object, bodies as JSON.stringify around a parsed object, the raw string otherwise, and FormData for multipart with the browser-sets-the-boundary note printed where it belongs. -u becomes a Basic Authorization header built with btoa printed literally, flags that need no translation (-L, --compressed, -v, -s) are named with their reasons, and the two honest differences are stated: fetch has no insecure mode, and timeouts are AbortController\u2019s job. Unknown flags land in a warnings list, never dropped silently; the request is never executed \u2014 API Tester is the bench that actually sends.',
      'The business shelf grew to fourteen with Depreciation Calculator (/depreciation): straight-line, declining balance at any rate, and double-declining at 2 \u00f7 life, one row per year with the method\u2019s formula printed beside every charge. The one rule none of the schedules breaks is salvage \u2014 a declining charge that would take the book value below salvage is capped, the capped row is named in place, and the flat years after it are stated; straight-line\u2019s final year absorbs the exact remainder instead of drifting by a rounding cent. Inputs are refused with the limit named (salvage above cost, non-integer life, negatives), a summary line reads the first-year charge, the total and the closing value, and the page states its own jurisdiction line: this is the arithmetic of the three methods, checkable, not tax advice.',
      'The everyday shelf grew to fifteen with Breathing Guide (/breathing-guide) \u2014 the named patterns paced plainly: box 4-4-4-4, 4-7-8, resonant 5.5-5.5, and a custom panel where a phase set to zero is skipped and the resulting sequence is shown before you start. A disc scales with the phase (expanding on the inhale, holding where the previous phase left it, contracting on the exhale) with the phase name, seconds remaining and cycle count under it, all driven by performance.now() timestamps inside a requestAnimationFrame loop \u2014 the same throttle-proof discipline Timer Studio runs, because a locked phone costs frames, not the pattern. An optional soft WebAudio tone marks each phase change, synthesized, off by default; pause, resume and reset ride the same timestamps. The health line lives on the page: a pacing aid, not medical advice, and stopping is the right answer to dizziness.',
      'The audio shelf grew to thirteen with Noise Generator (/noise-generator) \u2014 the three colors synthesized from arithmetic instead of audio files: white from uniform random samples, pink through the published Paul Kellet filter, brown by leaky integration, computed sample by sample into a five-second buffer looped through WebAudio on the press of play. A volume dial rides the gain node, colors swap mid-play, and the sleep timer stops at 15/30/45/60 minutes on a timestamp-driven countdown that prints the minutes remaining \u2014 a locked phone still stops on time. The scope is stated where it belongs: synthesized colored noise only, no rain and no recorded soundboards, the five-second loop seam named instead of hidden, moderate volume asked for, and a masking aid is not medical advice.',
      'The converters shelf grew to eleven with Shoe Size Converter (/shoe-size), the lookup the unit converter correctly refuses: sizes are a convention, not a unit, so the chart \u2014 men\u2019s and women\u2019s across US, UK, EU and foot length in centimetres \u2014 is printed in full rather than dressed up as arithmetic. Both directions work: pick a region and size to light up the row, or type a foot length and read the nearest rows, with the between-sizes question answered the fitters\u2019 way \u2014 round up \u2014 and the India note in one sentence: Indian sizing follows the UK numbering, so the UK column is the India column. Brands vary by up to half a size, kids\u2019 charts are out of scope, and the brand\u2019s own table wins.',
      'All five are instant, zero-upload, and keep no localStorage key \u2014 reload resets every panel, which for these jobs is the honest default. Each ships with its hand-tuned SEO title and description, four FAQs mirrored into FAQPage structured data, and its own OG card rendered by the generator, which learned an --only flag so a batch renders its own five without re-rendering the whole catalog. Counts synced everywhere they live: the README headline and theme table (developer 24, business 14, everyday 15, audio 13, converters 11), and the three-lanes section now counts 254 live tools, 228 of them zero-upload, 13 making one stated stop. Fifteen curated search seeds joined the list. llms.txt, the sitemaps, the slugs file and the stat band derive from the registry and moved on their own. The catalog stands at 254.',
    ],
  },
  {
    date: '2026-12-22',
    title: 'Q14 \u2014 the broader-thinking five, second count: the script scroll, the training zones, the cash drawer, the permission bits, the moon\u2019s schedule (244 \u2192 249)',
    items: [
      'The discovery pass walked every shelf first and checked each candidate against the full 244-tool registry before anything was written \u2014 and five ideas were rejected as duplicates in the same pass, each with the tool that already owned the job named: a random team splitter (Random Picker Studio\u2019s Groups mode already deals names into balanced teams), a TDEE and calorie calculator (Body Metrics Studio computes BMR, TDEE and calorie targets by the published Mifflin-St Jeor math), a pomodoro timer (Timer Studio runs configurable pomodoro and tabata cycles), a tap-tempo BPM counter (Sound Tools\u2019 metronome already carries tap tempo, averaged over the last four taps) and a currency converter (it needs live exchange rates, and a tab with no network code cannot quote a rate honestly \u2014 Unit Converter\u2019s scope stays at exact published factors). Five jobs nobody owned survived: the script scroll for recording video, the training zones behind the searches heart-rate tools answer, the cash drawer tally small shops run by hand, the permission bits every developer meets in a terminal, and the moon\u2019s schedule \u2014 Sun Times owns the sun, this is the moon\u2019s page.',
      'The video shelf grew to twenty with Teleprompter (/teleprompter) \u2014 the reading surface for the recording happening in another window. Paste a script, set 60\u2013300 words per minute, and the words scroll at a rate you can actually read, with the estimate printed before the take starts (word count and running time at the current speed). The scroll engine runs the same throttle-proof discipline as Timer Studio: performance.now() timestamps inside a requestAnimationFrame loop, so a throttled tab costs a frame, not the rate. Mirror mode flips the surface for beam-splitter rigs, fullscreen serves the phone propped beside the camera, a 3-2-1 countdown separates pressing start from the first word, speed nudges land mid-run without losing your place, live progress and words-remaining run under the read, and a wake-lock keeps a phone screen awake while rolling. The scope is stated on the page: a reader, not a camera. No storage \u2014 reload wipes the script.',
      'The calculators shelf grew to twenty-two with Heart Rate Zones (/heart-rate-zones): five zones from the max-heart-rate estimate your plan names, with the two published estimates side by side (the classic 220 \u2212 age and the Tanaka equation 208 \u2212 0.7 \u00d7 age) and two methods behind a toggle \u2014 the classic percent-of-max bands at 50/60/70/80/90, or the Karvonen formula from your own resting rate (target = resting + reserve \u00d7 intensity), the method that keeps a fitter heart\u2019s zones honest instead of flattened toward zero. Every row prints its arithmetic beside its boundaries; the resting rate is guarded to 30\u2013120 with the limit named; and the page states the number that actually limits the tool: a max-HR formula is a population estimate with roughly \u00b110\u201312 bpm of individual scatter, the labels are conventions that shift between training schools, and none of it is medical advice. No localStorage key.',
      'The business shelf grew to thirteen with Cash Denominations (/cash-denominations), the end-of-day tally small shops run by hand on paper. Count mode types piece counts per denomination and fills subtotals, piece totals and the grand total live; Split mode breaks any amount into the fewest pieces by a greedy largest-first pass \u2014 provably minimal for canonical systems like the Indian series and US coins, merely a convention elsewhere, and the page says which one it ran. The Indian series rides as the default rows because that is who asked; rows are editable, removable and extendable (decimals included), so any currency tallies in plain numbers with no symbol imposed. A remainder the rows cannot represent is named, not swallowed; negative or non-integer counts are refused with the reason named. No storage.',
      'The developer bench grew to twenty-three with Chmod Calculator (/chmod-calculator). The owner/group/other checkboxes and the octal digits are the same state rendered twice, so they cannot disagree \u2014 edit either and the other follows. Beside the octal sit the parts calculators usually skip: the 4+2+1 numeric breakdown per class, the symbolic string with the specials rendered exactly (lowercase s and t when the execute bit lives underneath, uppercase when it is missing \u2014 the mistake worth noticing), the ready-to-paste command in octal and symbolic forms with an editable filename, and setuid/setgid/sticky as an honest fourth digit with their meanings stated one line at a time. Presets cover 755, 644, 700, 640, 664 and 600, and 777 carries its world-writable warning on the button itself. The scope is printed: umask, ACLs, SELinux and Windows filesystems are different machinery this page does not pretend to model. No storage.',
      'The everyday shelf grew to fourteen with Moon Phase (/moon-phase): phase name, illumination and moon age for any moment \u2014 this one, or any date past or future \u2014 computed from the published synodic arithmetic anchored to the known new moon of 2000-01-06 18:14 UTC and folded into the 29.53-day month, with the next four major phases (new, first quarter, full, last quarter) computed forward, each in UTC and the device\u2019s timezone with the convention stated. The accuracy lives on the page instead of hiding: mean-synodic arithmetic ignores the orbit\u2019s eccentricity, so boundaries carry roughly \u00b11 day of honest error, and an answer at a boundary is \u201cabout this phase\u201d. The illumination formula prints with its inputs, a historical sample (the Apollo 11 landing moment, converted to your timezone for the field) rides one click away, and the summary copies as one line. Sun Times\u2019 moon-facing sibling; no network, no library, no storage.',
      'All five are instant, zero-upload, and keep no localStorage key \u2014 reload resets every panel, which for these jobs is the honest default. Each ships with its hand-tuned SEO title and description, four FAQs mirrored into FAQPage structured data, and its own OG card in the house style. Counts synced everywhere they live: the README headline and theme table (video 20, developer 23, calculators 22, business 13, everyday 14), and the three-lanes section now counts 249 live tools, 223 of them zero-upload, 13 making one stated stop. Fifteen curated search seeds joined the list. llms.txt, the sitemaps, the slugs file and the stat band derive from the registry and moved on their own. The catalog stands at 249.',
    ],
  },
  {
    date: '2026-12-22',
    title: 'Q13 \u2014 the seed-first five: the GST bench, the subtitle clock, the transcriber, the campaign links, the sun\u2019s schedule (239 \u2192 244)',
    items: [
      'This round\u2019s discovery pass started where the searchers are: the curated seed list. \u201cgst calculator\u201d had sat in it for weeks, seeding /search pages about a tool that did not exist \u2014 the exact seed-before-tool mismatch Q12\u2019s Contrast Checker retired for its own word. The walk also checked every candidate against the full 239-tool registry before anything was written, and four ideas were rejected as duplicates in the same pass: an age calculator (Date Math Studio already computes age in years, months and days), a metronome (Sound Tools carries one), a line list-cleaner (Text Tools already sorts, dedupes, trims, reverses and numbers lines), and PDF merge/split (PDF Toolkit\u2019s own job). Q12\u2019s round note had rejected a GST splitter because the invoice carries tax lines \u2014 the re-read found the stronger argument inside the quotation tool\u2019s own copy: it refuses the CGST/SGST split outright, by design. A price-level calculator that prints the split is derived-not-duplicated, and the seed finally points at a tool.',
      'The calculators shelf grew to twenty-one with GST Calculator (/gst-calculator). Both directions live: Add mode puts the tax on a base price; Remove mode walks it back out of a final price by dividing by the multiplier (1 + rate/100) \u2014 the step that back-of-the-envelope answers get wrong because the tax is inside the total, not added to it. Slab presets at 5, 12, 18 and 28 percent plus a custom rate field from 0 to 100, the working multiplier (\u00d7 1.18) printed beside every result, and the split following the registration toggle: intra-state as two equal CGST/SGST halves, inter-state as IGST whole. Currency-agnostic plain numbers, so the same panel works for VAT; out-of-range inputs refused with the limit named; the honesty printed where it belongs \u2014 slabs are policy and move, your invoice\u2019s rate always wins, and this is arithmetic, not filing advice. No localStorage key.',
      'The video shelf grew to nineteen with Subtitle Shifter (/subtitle-shift) \u2014 the timing layer, which is where most subtitle problems actually live, and which the Add Subtitles tool (attach or burn a file into a video) deliberately does not touch. Paste or drop an .srt or WebVTT file and a hand-written cue parser reads it in-tab: a shift in whole or fractional seconds moves every cue (negative included), a speed scale multiplies every timestamp by any factor \u2014 1.25 for a sped-up encode, 25/23.976 typed as the fraction it is for frame-rate drift \u2014 and the output format is a choice, so SRT\u2194VTT conversion rides along. Cue numbering renumbers cleanly or preserves the file\u2019s own; VTT positioning settings survive VTT output and are named as dropped for SRT; cues pushed before zero are clamped and listed; unreadable blocks land in a line-numbered warnings block instead of vanishing. No engine, no upload, no storage \u2014 timestamp arithmetic on strings.',
      'The AI shelf grew to twelve with Audio Transcriber (/transcribe), and it says exactly where its one exception sits: a recorded file \u2014 a lecture, an interview, a meeting export \u2014 is read and previewed on the device, then the audio bytes make a single stated trip to the AI gateway for that run, guarded by an explicit consent checkbox asked fresh every visit and never remembered. WAV, MP3, M4A, OGG, FLAC, AAC and WebM up to 8 MB, refused with the ceiling named before anything moves. The transcript lands as plain text to read, copy or download as .txt \u2014 no timestamps, no speaker labels, and the accuracy is stated as the accuracy you get. The page distinguishes itself from Voice Notes (live dictation through the browser\u2019s engine, Chromium-only) in the copy, and the gateway gained its second audio task alongside tts-file: same guard shape, same limiter, same single concurrency slot, same refusal taxonomy, nothing logged or stored, and an AI_MOCK path that exercises the full route without the speech service.',
      'The developer bench grew to twenty-two with UTM Campaign Builder (/utm-builder). The base URL is validated through the browser\u2019s own URL API with the reason named; the five utm_* fields fill from presets (instagram, youtube, x, newsletter; social, email, cpc, video) or free text; the built URL percent-encodes correctly live with raw and decoded values side by side in a parameter table. The checks most builders skip are the point: utm_* parameters already on the base URL are flagged, counted and listed, and the rebuild replaces them instead of stacking a second set of tags; a missing source or medium is warned about because a tagged link without them tracks nothing; and the parse-back field takes any existing campaign link and fills the fields from it \u2014 the URL Parser teardown, scoped to tagging. No storage, no network.',
      'The everyday shelf grew to thirteen with Sunrise & Sunset Times (/sun-times): sunrise, solar noon, sunset, day length, civil twilight (\u22126\u00b0) and golden-hour windows (+6\u00b0, labeled the approximation they are) for any coordinates and date, computed from the published NOAA solar equations by hand-written math with one refinement pass \u2014 no library, no network, works offline and a century out. Every event reads in UTC and in the device\u2019s timezone with the convention stated; the location button reads the GPS chip through a browser permission; the polar edges report the fact instead of a fabricated time (the sun does not set today / does not rise today), because an hour-angle equation with no solution deserves an honest sentence, not a colon and two fake numbers. Delhi and Longyearbyen ride as samples.',
      'All five are instant; four of them never talk to a server at all and keep no localStorage key \u2014 the transcriber\u2019s single stated gateway trip is named on its own page, guarded by per-visit consent. Each ships with its hand-tuned SEO title and description, four FAQs mirrored into FAQPage structured data, and its own OG card in the house style. Counts synced everywhere they live: the README headline and theme table (AI 12, video 19, developer 22, calculators 21, everyday 13), and the three-lanes section now counts 244 live tools, 218 of them zero-upload, 13 making one stated stop. Thirteen curated search seeds joined the list, including the gst family the catalog could now finally answer. llms.txt, the sitemaps and the stat band derive from the registry and moved on their own. The 240 goal the stat band was measuring toward is met and passed: the catalog stands at 244.',
    ],
  },
  {
    date: '2026-12-22',
    title: 'Q12 \u2014 the broader-thinking five: contrast, the bill, the CGPA conversion, the SIP projection, the URL bench (234 \u2192 239)',
    items: [
      'The design shelf gained the tool its own search seed was waiting for. Contrast Checker (/contrast-checker) scores a foreground and background pair against the WCAG rules with the math left in the open: the published relative-luminance formula computes the ratio per keystroke, both luminance values print beside the score (4.52:1 with its L1 and L2 shown is checkable; 4.52:1 alone is a vibe), and four verdict badges land at once \u2014 AA normal at 4.5:1, AAA at 7:1, AA large at 3:1 and UI components at 3:1. The pair is read on real text, not just a number: a live sample block renders your own colors as a heading, a paragraph and a small UI chip row, so the large-text and icon verdicts are judged on elements that actually carry them. Three-digit hex expands, six-digit is expected, invalid values are refused with the offending string named, a swap button trades the pair in one click, and alpha is deliberately unsupported with the reason printed: a semi-transparent pair resolves to a different solid color depending on what sits underneath, so scoring RGBA directly would grade a color nobody ships.',
      'The calculators shelf grew from seventeen to twenty with three conversions people actually type. Bill Split & Tip (/bill-split) does the post-dinner arithmetic: tip presets at 0, 5, 10 and 15 percent plus a custom figure, any table of 1 to 50 people, per-person shares to two decimals with and without the tip shown separately, currency-agnostic plain numbers, and a whole-unit rounding switch that states its own consequence \u2014 the overpay lands on the page as a number, because rounding that hides its remainder is just a smaller lie. CGPA \u2194 Percentage (/cgpa-percentage) converts the number every application form asks for while refusing to pretend one formula exists: four conventions carry it (the AKTU circular\u2019s (CGPA \u2212 0.75) \u00d7 10, CBSE\u2019s \u00d7 9.5, the linear \u00d7 10, and a custom multiplier for your own circular), both directions run live with the exact formula and its inverse printed beside every result, out-of-range inputs are refused with the limit named instead of silently clamped, and a semester-list mode computes an equal-credit SGPA mean whose credit-weighting assumption is stated in the same breath as the number. SIP & Compound Growth (/sip-growth) projects a monthly SIP or a lumpsum with monthly compounding at the stated convention, an optional yearly step-up, a year-by-year table under a scrolling card, an SVG invested-versus-value chart drawn in-tab, and an inflation field that reprints the end value in today\u2019s money \u2014 with the honesty on the page where it belongs: a constant return is an assumption markets do not honor, and the projection is arithmetic, not advice.',
      'The developer bench gained the teardown. URL Parser (/url-parser) rides the browser\u2019s own URL API: protocol, hostname, explicit port (the default named when absent), path segments as chips, fragment, and a query table where decoded and raw values sit side by side and duplicate keys are counted and listed instead of silently overwritten \u2014 ?tag=a&tag=b is the honest case most parsers skip. Credentials are reported as present or absent and never echoed, because a parser echoing a password back is a leak with a UI. Editing runs both directions: add, edit or remove a parameter and the URL rebuilds live with correct percent-encoding, checked by the same parser as a pasted link, so a broken rebuild is refused with the reason named rather than displayed as valid.',
      'All five are instant, zero-upload, and carry no localStorage key \u2014 reload resets every panel, which for these jobs is the honest default: the numbers belong to the moment they were asked in. Each ships with its hand-tuned SEO title and description, four FAQs mirrored into FAQPage structured data, and its own OG card in the house style. Counts synced everywhere they live: the README headline and theme table (design 10, developer 21, calculators 20), and the three-lanes section now counts 239 live tools, 214 of them zero-upload. llms.txt, the sitemaps, the search seeds and the stat band derive from the registry and moved on their own. The catalog is 239 of the 240 the stat band has been measuring toward.',
    ],
  },
  {
    date: '2026-12-19',
    title: 'Q11 \u2014 the catalog walks toward 240, and search learns to forgive typos',
    items: [
      'Search stopped answering typos with a blank page. The TF-IDF engine now carries a fuzzy layer with its own honesty rules: only a word that matches no document is a correction candidate, it can only correct to a real catalog word within a small Damerau-Levenshtein budget (transpositions cost 1, which is what "reszie" is), and the correction enters the query at the same half weight synonyms carry, so a query that already works behaves exactly as before. The budgets refuse to guess where there is no signal: words of three characters or fewer are never corrected (cat would land on any three-letter stem), two-character stems are never correction targets, and ties resolve by document frequency then alphabetically so the same question always gets the same answer. The results page names what happened instead of deciding silently: "I read \u201creszie image\u201d as \u201cresize image\u201d, the closest spelling in my catalog," with a one-click rerun of the corrected spelling, and a code-shaped query is never touched. Verified in the engine: "pasword generaor" now lands on the password tools, "zip archieve" on Zip & Unzip, "viedo cutter" on the video tools, while "pizza", "cat" and healthy queries come through exactly as before.',
      'The PDF category grew from nine to ten with the stamp the shelf was missing. PDF Watermark (/pdf-watermark) writes DRAFT, CONFIDENTIAL or a logo across every page without uploading any of it: text in Helvetica Bold at 4 to 300 points with four content colors plus the full picker, opacity from 5% up, an angle where 45 is the classic diagonal, one stamp anchored to nine positions or a tiled grid whose spacing is a percent of the stamp box; a PNG or JPEG logo stamps through the same math, sized as a percent of page width and identified by its magic bytes rather than its extension. The preview renders your own first page with pdf.js and overlays the stamp exactly where pdf-lib will write it, point for point, tiles included, because the overlay and the export read their positions from the same two functions (the rotated bounding box, then the inverse walk to pdf-lib\u2019s baseline anchor). The honest edges are enforced where they bite: the standard fonts carry WinAnsi only, so Devanagari or CJK stamp text is refused with the exact character named and the PNG-of-the-wording workaround stated; encrypted files are refused the way the family refuses them; the export saves a fresh -watermarked copy with updateMetadata:false so the document-info dictionary survives, and the original file is never modified.',
      'The viewers category grew from nine to ten with the reader the invite drawer always needed. ICS Calendar Viewer (/ics-view) opens the .ics file a meeting invite or course export arrives as, parsed line by line in this tab by a hand-written RFC 5545 reader: continuations unfolded, escaped commas and newlines unescaped, every VEVENT laid out with summary, real time, location, organizer and notes. The times are the honest part: Z values show as UTC, TZID values show in that IANA zone through the browser\u2019s own DST math (a July 9:30 in New York lands at 13:30 UTC, the December one at 14:30), floating times say they name no zone, all-day dates say so, and an unknown TZID is shown as written with the warning recorded rather than guessed. Recurrence rules are read, never expanded: RRULE becomes a sentence beside the first occurrence, EXDATE skips and RECURRENCE-ID overrides are labeled, reminders and VTODO items are counted in the header. Malformed values are refused by a round-trip check (month 13 and day 99 are not real dates; JavaScript would silently roll them over) and land in a warnings block with line numbers. Filter by any word on a row, export the set as RFC 4180 CSV, and the sample button walks a built-in course schedule, never a fetch.',
      'The Q10 round\u2019s leftovers were closed: Base Converter, HTML to Markdown and File Type Identifier carried hand-tuned SEO titles, descriptions and four FAQs each (mirrored into FAQPage structured data they never had), and all five tools in this batch plus those three now carry their own OG cards in the house style, so the full gate is the norm again, not the fallback. Counts synced everywhere they live: the README headline, the theme table (PDF 10, View & Read 10), and the three-lanes section now count 234 live tools, 209 of them zero-upload. llms.txt, the sitemaps, the hero subline and the stat band derive from the registry and moved on their own. The catalog is 234 of the 240 the stat band has been measuring toward.',
    ],
  },
  {
    date: '2026-12-16',
    title: 'Q8 \u2014 the label codes and the paperwork chain: the 1D family completes, the receipt closes the loop, the break-even plans ahead',
    items: [
      'The codes category grew from eight to eleven with the three 1D symbologies the shelf\u2019s studio pattern was missing. Code 39 Studio draws the asset-tag and library standard \u2014 the 43-character alphabet enforced with the invalid character and its position named, lowercase rejected with a one-click "Use capitals" fix, a fixed quiet zone because scanners need the white margin to find the bars at all, and full-ASCII mode deliberately not offered (it needs readers configured for escape pairs; a code that only scans sometimes is worse than no code). ITF-14 Carton Code prints the shipping case: 13 digits in and the mod-10 check digit is computed with the full GTIN-14 shown and broken into indicator + item reference + check; 14 digits in and it verifies, naming the expected digit \u2014 and the standard\u2019s bearer bars are always drawn because cartons get scanned at angles shelf labels never meet. UPC-A Studio covers the North American retail code: 11 digits in, check computed; 12 in, verified with the expected digit named; the number-system character read aloud (0/6/7 regular, 2 random-weight, 3 pharmaceutical, 4 in-store, 5 coupon) and the guard bars drawn exactly where the standard puts them. All three render on the already-bundled bwip-js engine with SVG (true vector) and 1\u20138\u00d7 PNG exports, and their check-digit math was verified against the engine itself before the copy was written.',
      'The business category grew from nine to twelve with two paperwork generators and one planning tool. Receipt Generator prints the document the invoice never prints \u2014 proof that money changed hands: receipt number, date, payer, amount with the invoice\u2019s currency-symbol conventions, payment method (Cash, UPI, bank transfer, card or your own wording), what it was paid toward, and an editable document title with the Rent Receipt template one click away. Purchase Order Generator writes the paper between the quote and the bill \u2014 PO number, issue and expected-delivery dates, vendor and buyer blocks, a deliver-to address kept separate because goods and paperwork part ways, line items with a free-text unit column (pcs, kg, hrs, box), tax on the subtotal, shipping on top, the full math breakdown shown, and terms that print at the bottom. Both use the invoice\u2019s draft autosave (sow-receipt-v1, sow-po-v1) so a reload never costs the document, and both print from the browser\u2019s own dialog \u2014 nothing uploads anywhere. Break-even Calculator answers the question a profit-and-loss statement cannot: how many units before the losses stop \u2014 contribution margin per unit, break-even in units (rounded up honestly, with the exact fractional point shown beside it) and in revenue, profit and margin of safety from an expected-sales figure, the impossible case said plainly when variable cost meets or passes price, an SVG crossover chart of the fixed-cost, total-cost and revenue lines meeting at the point, and a 50/100/150% table \u2014 with the assumptions (linear pricing, one product, no capacity limits) stated on the page. It keeps no localStorage key at all.',
      'The batch ships complete where Q7 shipped lean: every tool carries hand-tuned SEO titles and descriptions (inside the 70-character seatbelt), four FAQs each mirrored into FAQPage structured data, and its own OG card \u2014 the full gate, not the fallbacks. Storage adds five keys and no payloads: three studio-panel keys (sow-code39-settings-v1, sow-itf14-settings-v1, sow-upc-settings-v1) that never hold the encoded content, two document-draft keys (sow-receipt-v1, sow-po-v1) on the invoice\u2019s pattern, and the break-even math keeps none. The stat band now counts 225 live tools, 212 instant \u2014 200 of them never talk to a server at all \u2014 measured toward the 240 goal.',
    ],
  },
  {
    date: '2026-12-16',
    title: 'Q7 \u2014 the thin shelves: the PDF pair, the converters\u2019 two, a design check and a device readout',
    items: [
      'The pdf category grew from seven to nine with the two jobs the toolkit never covered. Page Numbers stamps numbering onto every page with pdf-lib \u2014 six positions, margin and size in real PDF points, four formats (1, \u2013 1 \u2013, Page 1 of N, 1/N), a start count, a skip-the-cover switch and a first-N cap \u2014 and the preview renders your own first page through pdf.js with the stamp position overlaid live, so every choice is checked before the export. The numbering math is stated beside the preview: a skipped cover gets no stamp but still counts toward the "of N" total. PDF Metadata opens the document-info dictionary the honest way \u2014 title, author, subject, keywords, creator, producer and both dates read straight from /Info with explicit type checks (keywords-as-PDFArray included), every field editable, one Blank-all switch, dates written as real PDF date strings from a plain date or a full timestamp, blank fields removed from the dictionary rather than written empty, and after saving, the saved bytes are reloaded and read back on the page: the re-read line is the proof, not a promise. Both tools refuse encrypted PDFs by name and never touch the network.',
      'The converters category grew from six to eight with the two things people type as questions. Roman Numerals converts both directions over the range the notation actually covers (1\u20133999, stated, not hidden) \u2014 number-to-Roman by the standard subtractive algorithm, Roman-to-number by a strict grammar whose failures are named ("VX is not a subtractive pair \u2014 V never subtracts"), a checkable breakdown line (MCMXCIV = M + CM + XC + IV = 1000 + 900 + 90 + 4), and a batch mode that converts a pasted list line by line with per-line errors. Transfer Time answers "how long will 50 GB take at 100 Mbit/s" with the classic trap named on the card \u2014 speeds are quoted in bits, sizes in bytes, 8 bits to the byte \u2014 decimal size units stated as the storage-industry convention, a precise clock plus a plain sentence, a reference table at your current speed, and the honest overhead note: best case, not a promise.',
      'The design category gained Color Blind Simulator and the everyday shelf gained Screen Info. Color Blind Simulator runs your image (or a sample drawn in-tab, never fetched) through protanopia, deuteranopia and tritanopia plus grayscale \u2014 the published Machado matrices applied per pixel in linear RGB on the Canvas, four panels beside the untouched original, each downloadable as a PNG at the working-canvas size (2000 px cap, stated when it applies), with the approximation caveat in plain words every time: a design check, not a medical test. Screen Info answers "what is my screen resolution" with everything the browser will honestly say \u2014 screen, viewport, DPR, the physical-pixel wallpaper hint, color depth, orientation, touch, platform, language, timezone, cores and memory where exposed \u2014 read after mount (hydration-safe by construction), live-updating as you resize, with a copy-report button and the limits stated: zoom is not directly readable, deviceMemory is Chromium-only, and the UA says only what the browser chooses to share.',
      'The batch was judged by jobs covered, not count reached: the first design sketch was a gradient generator, and it was dropped because CSS Style Studio has drawn gradients since the quarter that built it \u2014 derived-not-duplicated decided the slot. Five of the six tools keep no localStorage key at all; Page Numbers remembers its stamp panel (sow-pdf-page-numbers-settings-v1) and the two PDF tools never place a file or a dictionary value in storage. The stat band now counts 219 live tools, 206 instant, measured toward the 240 goal.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Q6 \u2014 the codes, the conversions, the keys and the viewers: four thin categories get their families',
    items: [
      'The codes category grew from four tools to eight, in both directions: Barcode Reader decodes codes FROM images \u2014 QR through the jsQR engine in every browser, the retail and logistics symbologies through the browser\u2019s own BarcodeDetector where it exists, with an availability card that names your browser\u2019s real capability instead of pretending \u2014 and the generator side gained DataMatrix Studio and Aztec Studio on the bwip-js engine (scale, colors, rectangular shapes, ^FNC1 GS1 parsing, layer and error-correction control, contrast warnings before you print an unscannable code). GTIN Check verifies check digits stepwise \u2014 every position, its weight, its product, the running sum \u2014 across GTIN-8/12/13/14 including ISBN-13, decodes GS1 element strings with a hand-written application-identifier parser, and reads bulk lists.',
      'The converters category grew from five to eleven with the desk-work six: URL Encode & Parse (three percent-encoding modes, broken %XX escapes named at their exact index, a full URL teardown with every parameter decoded), HTML Entities (basic, all-numeric, or 65 real HTML5 names with honest numeric fallbacks and a per-entity breakdown), Epoch Converter (seconds/milliseconds auto-detected and stated, full ISO week math, a 200-row batch table, and the honest 2038 time_t note), Recipe Converter (exact US and imperial volume anchored to the published gallon definitions, per-cup gram weights labeled as the estimates they are, a \u00d7\u00bc\u2013\u00d78 scaler that passes unparseable lines through untouched, oven temps with the fan rule of thumb), Case Converter (twelve cases with the token split shown as chips \u2014 acronyms kept whole, digit runs unbroken) and Coordinate Converter (decimal \u2194 DMS \u2194 DM with range errors refused by name, map links built locally, the EXIF Studio GPS pairing named).',
      'The security category grew from six to ten on pure WebCrypto math: 2FA Code Generator (RFC 6238 TOTP from an otpauth URI or base32 secret \u2014 hand-written base32 decoder, live countdown ring, next-code preview, an enrollment QR drawn in-tab, and the secret written nowhere: no localStorage, reload wipes everything), HMAC Signer (SHA-1/256/384/512 with the key never persisted, all digest encodings at once, and a compare card that says exactly how constant its constant-time compare is and is not), Secret Split (real Shamir over GF(256) \u2014 log/exp tables, CRC-checked shares, duplicate-index rejection, K-of-N recombination \u2014 with a sample that splits and recombines in one click) and Steganography (SGW1 LSB layout documented on the page itself, capacity computed before encoding, JPEG refused by name for the honest reason that lossy encoding destroys LSBs).',
      'The viewers category grew from three to nine with the formats other sites refuse: Hex Viewer (a windowed hex dump over files up to 50 MB, magic-byte signature detection with confidence notes, real PNG-chunk and JPEG-marker walks, jump-to-offset with a highlighted landing row, and a Shannon-entropy strip with its formula shown), Font Preview (FontFace loading with the format sniffed from magic bytes, a size waterfall with synthetic weights labeled as synthetic, and a measure-based coverage probe that names its own limits), Log Viewer (level and timestamp detection, stack-trace continuation merging that says when it merged, regex filters whose invalid patterns are named, filtered export), SVG Viewer (rendered inside the img sandbox where scripts cannot run \u2014 stated on the page \u2014 with a shape and color census, inert-script flagging and a 1\u00d7 proof-pair PNG export), Email Viewer (a hand-written MIME walk: quoted-printable, base64, RFC 2047 headers, sandboxed HTML, attachment downloads, PGP/S/MIME listed as the opaque blocks they are, .msg refused by name) and MIDI Inspector (a running-status parser over the full SMF spec \u2014 tempo map, time signatures, per-track summaries, a hoverable velocity-tinted piano roll and CSV note export).',
      'Every tool loads only when you open it, carries its OG card in the house style, and either computes on your device or says otherwise \u2014 none of the twenty touches the network. The privacy inventory names all nineteen new settings keys and eleven draft keys, and states plainly which of the crypto tools keep nothing beyond numeric control defaults. The stat band now counts 213 live tools, 200 instant, measured toward the 240 goal.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Q5 — the sound and the words: audio reaches its twelve, text reaches its twenty, images learns batch work',
    items: [
      'The audio category grew from four tools to its planned twelve on one new shared surface: a real waveform of your exact file is shown before any encode, the region you select is highlighted on it, and the result panel plays the exact export blob before download. New: Ringtone Trimmer (drag the region on the waveform, edge fades, M4A/MP3/WAV), Audio Normalizer (ffmpeg loudnorm to −16/−14/−23 LUFS with an honest before/after RMS and peak table — named RMS and peak, not LUFS readings), Fade In/Out (the fade curve you set is drawn over the real waveform before you export, four curve shapes), Voice Changer (−12 to +12 semitones, tempo-compensated, with an approximate in-tab preview labeled as approximate), Spectrogram Viewer (a real FFT computed in this tab, hover to read time, frequency and dB, PNG export), Audio Visualizer Export (bars, wave or ripple recorded in real time with your audio into a video — the runtime honesty is stated before you start) and Voice Notes (speech-to-text through the browser\u2019s own engine, with the data flow named exactly: your speech goes to your browser\u2019s vendor, never to ShareOnWeb\u2019s servers).',
      'TTS File Export is the first gateway AUDIO tool, and it says so: your text makes one stop at the AI gateway (up to 4,000 characters, split at sentence boundaries server-side), the voice packs are named with one-word characterizations, the Via line and the quota meter are the same honesty surfaces every other AI tool renders, and the returned chunks are stitched into one WAV in your tab by the audio kit\u2019s own encoder. Nothing is stored.',
      'The text category grew from eleven to its planned twenty, all live-as-you-type: Readability Panel (Flesch, Flesch–Kincaid, Gunning Fog, SMOG, Coleman–Liau and ARI with every formula shown, plus a what-to-tighten panel), Overlap Checker (word-shingle overlap, Jaccard and containment between two texts — a heuristic self-check, never a plagiarism verdict), Accent Remover (diacritic strip, smart-quote straightening, a change list), Char Counter (ten platform limits with live gauges and real GSM-7/UCS-2 SMS segmentation, limits labeled as publicly documented), Hashtag Generator (ranked from your own words — no trending data, and the page says why), Hashtag Remover (three modes that leave URL fragments alone), Emoji Translator (a built-in 150-entry dictionary with a live matched-X-of-Y coverage line instead of pretending completeness), Unicode Inspector (every character on a row — code point, UTF-8 bytes, class — with invisible passengers like zero-width and BOM named and flagged) and Review Authenticity Check (nine transparent signal meters with thresholds and weights shown; a heuristic, never a verdict, and the meters stay in neutral tones so color cannot imply one).',
      'Images gained the batch pair and EXIF Studio: Batch Resize (fit or exact, pad/crop/stretch stated honestly, per-file byte deltas, ZIP out), Batch Convert (PNG/JPEG/WebP with the transparency-flattening choice remembered) and EXIF Studio (a hand-written EXIF parser — camera, exposure and GPS in a plain table, GPS rows tinted as the privacy-sensitive ones, then a clean re-encode that drops every metadata block beside the untouched original). All pixel work runs in this tab; samples are drawn in-tab, never fetched.',
      'The privacy inventory names every new key — twenty settings keys and five draft keys — and the audio, batch and EXIF families keep files, waveforms and transcripts out of localStorage. The stat band now counts 193 instant tools, measured, toward the 240 goal.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Q4 — polish and proof: the accessibility pass, the performance gate, the first translation, and the count toward 240',
    items: [
      'The accessibility pass covered the whole Q2/Q3 surface — every video, data, image and scanner tool, the live-room panels, the share-target consumer — with a computed contrast scan of every hardcoded text/background pair, and the findings were fixed in the same round. What was broken: every slider in the batch had lost its accessible name (the label landed on the element without the slider role — the slider component now forwards aria-label to the thumb, and twenty call sites announce their units and ranges); seven data-tool preview panes were unreachable by keyboard; three interactions were drag-only with no alternative (document-scanner corners and the business-card resize handle now nudge with the arrow keys, blur/redact regions grew an “Add a region” button with numeric X/Y/W/H rows, and flowchart nodes move with arrow keys like mind-map nodes always could); json-diff rows said added/removed/changed in color alone; call tiles had no programmatic name or mute state; the Space push-to-talk key could fire “leave the call” while the button itself was focused, and PTT was unreachable by keyboard; and the newest async flows (waiting-room arrivals, host-lowered hands, shared-page navigation, tab-asleep transitions, spotlight changes) happened silently — each now announces. The QR in Continue on your phone became a labeled image, switches hit the 24px target size, and the ten smaller polish items (lists, groups, copy feedback) landed too.',
      'The contrast scan computed real ratios and darkened what failed: ~25 amber-600/emerald-600/teal-600 body-size literals went one step darker (an earlier fix round had not covered this batch); the five warning/positive chips rendered on the always-dark session stage — some at 1.17:1 — now use bright shades; the four strength/level meters that failed 3:1 darkened; and html gained scroll-padding-top so keyboard focus never lands under the sticky header. The accessibility statement now links the audit method and the ten-point per-tool checklist (docs/a11y-checklist.md) so the AA claim is checkable, and its known-limitations list says plainly what this pass did and did not cover.',
      'A performance gate now guards every release, and the status page renders its numbers with honest framing: tool open-to-interactive on six representative tools (warm navigation, then a measured pass), input-to-proof latency on the duotone slider (five keyboard-driven runs, median) and heap delta on a 50 MB file through the hash tool — all dev-server lab measurements for release-over-release comparison on the same machine, not production benchmarks and not your device’s numbers.',
      'A machine-drafted Hindi translation of the interface begins, with English authoritative: header, footer, the home hero and stat band, the join box, plus the privacy page’s opening and “the short version” and its fifteen section headings. The language toggle lives in the footer, persists under sow.language.v1 with the same boot-race self-heal every store uses, syncs <html lang> (with a pre-paint script so screen readers pick the Hindi voice immediately), and loads Noto Sans Devanagari so Hindi glyphs get a designed face. Every surface that shows Hindi also says, in place: the translation is machine-drafted, pending human review, and the English text is authoritative. The rest of the privacy prose stays English until it has been reviewed.',
      'The stat band counts toward the target: under the theme division, the home page now states the one-year roadmap’s 240 instant-tool goal against today’s live count, linked to the roadmap — progress shown without pretending it has arrived.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Q3 — live and mobile: the room survives the tunnel, the phone becomes the main device',
    items: [
      'Relay 2.0 resilience: a rejoined peer catches up through a bounded in-memory replay buffer (pointer positions, spotlight, raised hands, present state, the caption tail — never disk), on top of the full snapshot that already re-seeds content. The relay now reports its own health, and when it degrades every affected room shows an honest banner naming exactly what is degraded — store writes failing, memory pressure, or throttled traffic — instead of leaving the room to guess.',
      'Presence grew eyes: a participant whose tab has been asleep for twenty seconds shows “tab asleep” on the roster and on call tiles, plainly distinct from a camera turned off. Joining and leaving are announced with a toast as well as to screen readers, and the classroom and roundtable got a real speaker queue — hands are heard in the order they were raised, the teacher calls the next one on, and “Done” advances the queue on every device.',
      'The classroom set is real: hosts can turn on a waiting room (new joiners park on an honest waiting screen until admitted, and the host decides from a bell in the session bar), mute everyone at once (they can unmute), print a join QR sheet with the code in large type for the classroom door, and co-browse viewers can follow the host’s cursor with their own pointer muted. Video-call tiles gained picture-in-picture where the platform has it, and the baby monitor keeps the screen awake with an audio-only mode that saves data.',
      'Room state handoff: a canvas, shared-notes or code session can export its whole state — strokes, document, code — as one .sowroom.json file you keep. Anyone opens that file in the same tool and the state replays through the normal protocol. The room’s work survives the room, and the server never stores it.',
      'The phone is now a first-class citizen: the installed app registers as an OS share target (Android and Chromium desktop — iOS Safari states its limit plainly on the help page), so files and text shared from other apps land in Share; files can “Open with ShareOnWeb” straight into the tool the registry says owns the extension; and every tool page carries “Continue on your phone” — a QR that carries the tool address and nothing else, with an optional file relay through Drop’s ephemeral room memory (50 MB cap, nothing on disk) and an “open in” handoff on the received file.',
      'Three camera-first scanner tools, all on-device: Document Scanner (camera or photo, corner detection with honest confidence, perspective straighten, contrast boost, multi-page PDF), Business Card Scanner (crop, on-device OCR behind the same per-model download disclosure as OCR Studio, editable parsed fields, vCard 3.0 out) and Whiteboard Capture (flat-field white balance plus an ink-boost curve, proof pair, PNG out).',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Q2 — the mass quarter: video, data and the AI lane',
    items: [
      'The video category exists — eighteen tools deep. Fifteen new ones join Video Studio, GIF Studio and Frame Grabber on one shared ffmpeg client with a real cancel: extract the audio to MP3, M4A or WAV; mute by stream copy in seconds; change speed (0.25×–4×) or frame rate; rotate, flip, crop and resize with a proof frame rendered from your own file before the encode runs; reverse; repeat or boomerang; join two to six clips with per-clip thumbnails; attach or burn SRT subtitles; stamp text or a logo over a live proof composite; strip metadata by remux; and a GIF loop editor that patches the Netscape block in the bytes — lossless, no re-encode.',
      'The data category exists — twelve tools that parse where the paste already is: XML, YAML and TOML to JSON and back with line-and-column errors; JSON to CSV and CSV to JSON under strict RFC 4180 rules with a delimiter converter beside them; a draft-07 JSON Schema generator and validator (the common keywords, stated); a path-level JSON diff that also emits RFC 6902 patches; a six-dialect SQL formatter; a regex capture-group table with JSON and CSV export; a markdown table converter that works both directions; and a seeded relational data faker — shop or org schemas with real foreign keys, same seed, same data.',
      'Images grew eight tools, every one with a live before/after: duotone with presets, posterize, vignette, seeded film grain, auto border-crop with an editable rectangle, blur/pixelate/redact regions you draw by hand, two-image blending in six modes, and a print-ready sticker sheet for up to twenty pictures.',
      'The on-device AI lane opened its first new tool: Alt Text Generator — three screen-reader-ready candidates and a longer description, behind an explicit consent gate that is asked every visit and never remembered. The picture goes to the gateway once, nothing is stored, and the Via line and quota meter are the same honesty surfaces every other AI tool renders. The Upscaler gained three honest algorithms — photo, pixel-art nearest, crisp — OCR Studio grew to twelve languages with a per-model download disclosure, and the Meme Maker does multi-line captions with font, stroke and per-block size control.',
      'Embeds became a line you can use: /api/oembed answers standard oEmbed JSON for any live on-device tool, every tool page carries a Copy embed button, and the help page documents the iframe shape. The embedded tool keeps the privacy promise on your device.',
      'Leftover files of a rejected landing experiment (Lenis scroll, GSAP SplitText, the hero-net build) are deleted for good. No behavior changed.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'The floor: no output ever needs its inputs retyped',
    items: [
      'Every instant tool now remembers its control panel. One shared settings hook gives each tool a versioned key (sow-<tool>-settings-v1) that restores exactly where you left it — format, quality, units, toggles, sort orders — whether you reopen the tool tomorrow or just want another output right now. Around seventy tools migrated in this batch; the tools whose input is itself a secret keep nothing (password, encrypt, cipher, password strength, card validator), and hash, encode, JWT, barcode and QR remember options only, never what you typed.',
      'Proof before download became a rule with teeth. Build ZIP shows the real measured size before the download button does anything; PDF merge, rebuild and extract render the result\u2019s first page inline with a separate Download button; Images to PDF previews the built document; the Audio Toolkit\u2019s result panel plays the exact export blob before download; GIF Studio pairs the finished GIF with the source frame; Video Studio renders the trim boundary frames before the long encode; Compress PDF puts the original and compressed first page side by side with whole-file bytes.',
      'The Image Studio grew the mode the catalog was missing: Adjust — brightness, contrast, saturation, warmth and sharpen on one panel, pixel-math so preview and download read identically in every browser. Convert gained Copy as data URI, and a quiet Next-steps row hands the same image to Upscale, Background remover, Watermark and OCR without re-uploading.',
      'Presets landed where settings were rich: audio quality (Original / Small file / Voice mono with a real mono downmix), PDF compression (Screen / Balanced / Print quality, honest names), the barcode\u2019s quiet zone finally became a control, Frame Grabber gained PNG/JPEG/WebP with a quality dial, the CSV converter gained quote character and preview-row choices, and the recorder gained echo-cancel and noise-suppress switches.',
      'Two platform pieces now exist for every tool that follows: ProofPair (the shared before/after compare — drag divider, arrow keys, A to flip, S for side-by-side) and useToolSettings (the shared settings memory). The privacy page\u2019s key list names every new key.',
      'Fixed a real bug: Drop\u2019s paste-to-send path was building an icon component named File instead of a DOM File, so pasted clipboard files could never have worked. They do now.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Every mode is now an address',
    items: [
      'All 26 live-room variants open at their own address: /video-call, /quick-pair, /walkie-talkie and the rest now arrive with that mode already active, and each address carries its own generated social card — a link shared from a phone shows the room you are inviting people into, not a generic tile.',
      'Quick Pair stopped hiding its work behind a dialog: the QR is the hero — big and scannable, with the code and its copy actions under it and an animated waiting state — then a slim "Paired with" strip once a device joins, and the QR moves into a popover when you pair yet another device. Beam and Drop compose below it, so text and files stay on one surface.',
      'The interrupted landing experiment is gone: the Lenis scroll layer, the three.js hero logo and constellation, the orphaned dependencies that came with them, and the never-referenced hero script left behind in public/.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'The proof is the product: every image feature shows its result live',
    items: [
      'The Image Toolkit now re-encodes the first image 400ms after any control settles, in all eight modes — original beside result with real dimensions and byte sizes, crop-box drags included. "The result you see is the file you save" is literal: the preview and the download run the same encode pipeline.',
      'Getting another output never costs a re-input, across every tool that edits images: the upscaler\u2019s before/after re-renders as you tweak and a hand-set exact width survives a new file; the background remover re-keys live as tolerance or key color moves and keeps the finished cutout across mode switches; GIF Studio and Frame Grabber finally show the video they are cutting; Images to PDF previews the built document and re-serves the stored blob on Download-again without a rebuild; the metadata cleaner renders the cleaned file beside the original; the palette extractor keeps its controls when a run finds zero swatches; Watermark Studio\u2019s results carry thumbnails and appending files no longer disturbs the batch; Favicon Studio regenerates without blanking the grid; PDF to Image caches the parsed document between scale changes; Signature Studio previews the trimmed export live; OCR Studio rescans the same files with current settings, no re-upload.',
      'Alongside, 68 verified gaps were closed across the batch — the largest: Image Toolkit\u2019s black & white export had been reading pixels from a canvas nothing was ever painted on, which blanked every B&W export — and on-page copy that had drifted behind the code was trued to match.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'The inspiration batch, round two — deeper parity with the tools people already love',
    items: [
      'The Image Toolkit caught up with resizepixel.com where it counts: a draggable crop box with corner and edge handles on a live preview — ratio presets from 1:1 to A4 and the golden ratio, a rule-of-thirds grid, keyboard move and resize, Shift to break the ratio mid-drag — plus a Pixels/Percentage switch, fit-within presets that never distort, an honest enlarge warning, fine rotation from −180° to +180° with an enlarge-background option, and two whole new modes: Pixelate (the whole image or just a selection) and Black & White (shades of gray, or black and white only with an auto threshold).',
      'Background Remover learned remove.bg\u2019s other trick: blur the original background behind a sharp cutout with a strength dial — and three generated sample scenes (balloon, mug, shapes) to try before your own photo.',
      'Audio Toolkit grew a Tempo & key analyzer: an on-device BPM estimate and a musical key estimate with runner-up candidates, computed from the audio itself with a plain-language confidence — no metadata, nothing uploaded.',
      'The recorder can now capture system or tab audio mixed with your narration, and record straight from the camera, front or back — with an honest note that the preview mirrors but the recording does not.',
      'Screen Light gained a strobe with a rate dial and a flashing-light caution. The whiteboard learned shapes — rectangle, ellipse, line and arrow — plus redo, all riding the same stroke format the other devices already speak, so a shape drawn here appears there as a shape.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'The inspiration batch — parity with the tools people already love',
    items: [
      'Four new tools, each closing a gap against a site people already use: Screen Light (full-screen color for video calls, reading, tracing and pixel sweeps — the whitescreen.online job), Prank Screens (the never-ending update screen and a hacker typer, with an exit only whoever set it up knows), Mini Arcade (Snake and Flappy with best scores kept on this device) and Card Validator (a Luhn check that shows its digit working, the issuer read from the IIN, and sandbox test cards for QA forms).',
      'Background Remover learned remove.bg\u2019s best tricks: put the cutout on white, black or any color, compare before and after with a real drag divider, and try a generated sample before uploading a photo of your own.',
      'Audio Toolkit grew a Pitch & Key changer (−12…+12 semitones with tempo preserved) and a Karaoke mode that cancels center-panned vocals behind a reduction dial — honest that it is phase cancellation, not AI separation.',
      'QR Studio can Present: the current code fills the screen, quiet zone and all, so a phone scans it from across the room. The recorder learned a 3-2-1 countdown, a live self-view and Standard/High bitrates. The Image Toolkit\u2019s resize grew preset sizes — Instagram, Story, HD, 4K, avatar — and a real aspect lock. The session whiteboard answers to P and Esc now, and Esc cancels the stroke being drawn.',
      'Keyboard shortcuts got a real home: press ? anywhere for a dialog that lists only the keys that actually exist — palette, Discover jumps, this sheet.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'A Help Center, real social cards and working feeds',
    items: [
      'This round\u2019s fixes: a Help Center page at /help, a real social card for every one of the 130 tools, a favicon.ico that stopped 404ing, and RSS/Atom feeds that every page now advertises in its head.',
      'Sitemaps dropped dead pages (live sessions and six zero-match search pages) and grew honest lastmod dates; robots blocks bare /api without touching the API tester.',
      'Embed frames can hand results to the clipboard and copy buttons stopped lying about success; double-clicking Join can no longer open two rooms, and the service worker (v24) stopped caching session codes.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'Nothing erases itself, nothing whispers',
    items: [
      'Erasing real work now asks first: clearing an invoice, a timesheet, a bibliography, a SQL schema, a vCard, a calendar event, a chart, the spreadsheet, speed-test history, grabbed frames or the picker wheel\u2019s history all confirm before they wipe — and the spreadsheet\u2019s Reset can no longer silently swap your file for the demo budget.',
      'Composing an API request, writing in the text kit, testing a regex, formatting code or converting Morse or binary no longer evaporates on an accidental reload — those tools now autosave on this device, and the privacy page\u2019s key list says so.',
      'Dates stopped drifting a day: the invoice, quotation, expense tracker, study planner, proposal builder and payment reminders used UTC for "today", so between local midnight and UTC midnight half the world saw yesterday\u2019s date and wrong overdue days — every default is now your local day.',
      'Every dialog that grew taller than a phone now scrolls inside itself instead of clipping out of reach — the keyboard-shortcuts sheet is readable on an iPhone SE again — and while you are offline, the banner no longer covers the footer\u2019s last line.',
      'Status colors became readable: warning chips were near-invisible pale amber on light cards, success greens were dim on dark ones — both fixed everywhere, and the mind-map and flowchart canvases draw with dark-appropriate ink instead of vanishing edges.',
      'Screen readers get the news: AI answers, translations, summaries and solved math announce themselves when they land, live chat and beam messages are announced, the speed test speaks its result, and the hero search is a real combobox — arrow keys walk the suggestions now.',
      'Phones stopped fighting the page: invoice and quotation line items stack instead of collapsing to a 50px sliver, to-do row actions are visible and touch-sized without hover, timezone chips grew real delete targets, the picker wheel no longer runs off the right edge, and a dozen sub-36px controls across the sessions grew to size.',
      'Print got clean: printing a resume, invoice or quotation now drops the site chrome instead of dragging the header and footer onto your paper. The request-a-tool button has its name back on screen readers, search pages carry proper social cards again, and /api is off-limits to crawlers.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'Trust lives in the details',
    items: [
      'A crashed tool no longer blanks the whole site: an honest error screen with Try again and a way back to all tools, plus quiet loading states on every content page while it arrives.',
      'Dark mode is finally whole — Chart Maker, Background Remover, Video Studio and the QR payload panel follow the dark theme completely (chart titles and labels included), and people who prefer reduced motion now get it honored everywhere.',
      'Long output can no longer stretch a page into a mile: JSON, Base64, morse, JWT payloads, transcripts, quiz material and a dozen more panes scroll inside their own box, and the tools built around pasted text gained a one-tap Paste button plus character counters where size matters.',
      'Deleting got kinder: removed expenses, deals, bookings and services offer a one-shot Undo, discarding a recording or wiping ten saved API requests asks first, and every copy button admits it when the clipboard says no.',
      'Small screens stay whole: the header and every tool header reflow at 375px with no sideways scrolling, hash digests can wrap so a SHA-512 can actually be read, and live-session tools refuse to embed with an honest answer and a link to the full page instead of a bare 404.',
      'The connective tissue tightened: instant tool pages carry the same breadcrumb back to Discover as everything else, Keyboard shortcuts are linked in the footer, a failed join says "Couldn\'t reach ShareOnWeb" instead of raw jargon, and share links on the playground and palette extractor say plainly that the link carries your data.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'The site remembers you now',
    items: [
      'Your tools: pinned and recently opened tools wait for you on the home page and lead the command palette (⌘K) — kept on this device only, never synced, never stored anywhere else.',
      'Every tool page grows Pin and Share: star a tool into Your tools, hand it to the native share sheet on phones or a copied link everywhere else (links that carry a shared state — a regex, a palette, a playground sketch — pass the state along too).',
      'Going offline now says so: an honest banner appears while the connection is down — on-device tools keep working, live rooms and AI answers wait — and disappears the moment you are back.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'Faster to report, easier to trust',
    items: [
      'Report a problem from inside any tool page: the request form opens with the tool, its address and the kind of ask already filled in — one-shot, on this device.',
      'Keyboard and screen-reader users no longer lose their place when moving between pages: focus now moves with the view.',
      'The home page carries a one-line Latest update row straight from this changelog, so the newest change is visible without hunting.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'The polish wave, finished',
    items: [
      'Rooms: per-file progress rows while dropping, a green all-delivered summary, screen annotation with pen and highlighter, canvas template galleries (grid, swimlane, retro) with PNG/SVG export, and a captions toggle that dims interim text.',
      'Instant tools: resume templates with per-section reorder, audio selection audition at 0.5×–2×, a 20-segment recorder level meter, PDF page selection with honest counters, playground add-library menu, API-tester history, doc-summarizer length pills, flashcard 3D flip with a Known/Again study mode, due-date week milestones, a two-city timezone compare line, settle-up arithmetic in the expense tracker, drag-between-stages in the mini CRM, currency pickers for invoices, chart templates, QR presets with contrast checks and SVG export, speed-test history, social-frame OG previews, a discriminant explainer, typing-test instant restart.',
      'Every theme count on the home page now sums to the real total — the AI theme is a first-class shelf.',
    ],
  },
  {
    date: '2026-12-06',
    title: 'Deeper controls across the shelf',
    items: [
      'Security: hash several algorithms at once, an encrypt details panel with masked salt/IV, and a password-strength advisory that never pretends to check breach databases.',
      'Files and documents: drop-anywhere parity on the archive and file tools, PDF→image page ranges, a thumbnail rail in the PDF viewer, a review-and-keep checklist in the duplicate finder, preprocessing toggles in OCR, and a favicon pack whose zip finally contains the manifest it references.',
      'Media: a compare divider on edited images, grid presets for watermarks, solid-background swatches for cutouts, quality and speed presets for GIFs.',
      'Text and web: share-permalink states for the regex tester (#r=) and palette extractor (#pal=), a 172-word stopword list with CSV export in word frequency, a paste-anywhere font preview strip, and bit-grouping in the binary tool.',
    ],
  },
  {
    date: '2026-12-06',
    title: 'The benchmark sweep',
    items: [
      'Round after round compared each tool family against the tools people already love, then closed every gap found: zip contents with per-entry extract, PDF search and page jumps, before/after size panels, compare sliders, pause/resume and voice switching in text-to-speech, live per-keystroke hashing, color-coded JWT claims, true-pixel favicon previews, diff ignore options, citation export, WHO bands on BMI, pomodoro and tabata phases, raise-hand in calls, a real mic level meter.',
      'Bookings learned buffer minutes so shorter slots can no longer be double-booked under longer events; webhook rooms answer senders with a configurable response; QR codes gained email and phone kinds; todos gained priority and sort; CSV delimiter detection grew RFC-4180-aware; fractions became pie pictures.',
    ],
  },
  {
    date: '2026-12-05',
    title: 'The new pages brought up to standard',
    items: [
      'The 26 pages added in the AI batch had auto-generated search titles and no FAQs. All 26 now carry hand-tuned search titles and descriptions and 95 FAQs written from each tool\u2019s real behavior, mirrored into FAQPage structured data.',
    ],
  },
  {
    date: '2026-12-05',
    title: 'The AI gateway and nine AI tools',
    items: [
      'An AI gateway ships with layered rate limits, and nine tools run on it: document summarizer, chat with PDF, email assistant, meeting notes, translator, grammar studio, flashcards, quiz generator and math solver. Each reads your file or text locally first and sends only that text once to build the answer, and each is marked as server-assisted everywhere the site counts.',
      'Sixteen on-device tools ship in the same batch alongside the Open Graph previewer, whose one cross-origin fetch runs on the server: OCR studio, duplicate file finder, citation generator, API tester, SQL playground, and the business and study set — mini CRM, quotation generator, appointment scheduler, mind map maker, expense tracker, inventory manager, payment reminders, proposal builder, profit & loss calculator, study planner and flowchart maker.',
      'Search grows 220 crawlable /search/<query> pages with real matching tools, and every instant tool gains an /embed/<slug> embed.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'Icons centered for real',
    items: [
      'The icon tiles had placed the mark with arithmetic that ignored its bounding box, so every rasterized copy — favicon, PWA icons, apple-touch — sat visibly off-center. The glyph now lands on the tile centre exactly at any scale, verified by pixel scan, and the landing loses its unused logo stage.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'A static mark, less machinery, a visible install',
    items: [
      'The hero keeps one static BrandMark on its own stage, and the scroll machinery is deleted outright — the smooth-scroll library, the scroll-driven 3D scene and the animation timeline are gone, not switched off.',
      'Install stops hiding: the browser\u2019s install prompt is captured before hydration, so Android browsers that withhold the one-tap event still see the banner, and a dialog teaches the exact per-device path.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'The landing sits back on white',
    items: [
      'The page-wide morphing scene and the ambient wash are gone, and the landing returns to the plain white composition; the share-network mark becomes one centered object inside the hero, sized by math instead of nudges.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'The search results page and an honest 404',
    items: [
      '/?s=<query> becomes the real search results page — tools, themes and posts scored in one list — and session codes start with a digit, so a code pasted into search still joins its room.',
      'The themes shelf gets its own page, every slug ships as /slugs.txt, the 404 is rebuilt around a no-JavaScript search form, and the request form flattens to every field visible.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'Titles that fit, themes with pages, a new header',
    items: [
      'Every search title was audited against Bing\u2019s 70-character cut — the site-wide default and 55 tool titles ran over; all are rewritten to fit with the suffix intact, and a drift guard keeps them there.',
      'The catalog\u2019s 16 themes get real pages at /themes/<id>, the header becomes three hover panels around a Request a tool button, and /search-visibility explains AEO, GEO, AIO and SXO term by term.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Sixteen working themes, and a personal voice',
    items: [
      'Six session-flavored categories become sixteen working themes, with every one of the 100 tools remapped by hand and the header dropdown and footer sections following.',
      'The site speaks in one person\u2019s own voice: /about tells the real story from that public timeline, /links introduces the other public projects the same way, and the person and site entities are written into the structured data. The mark settles at v10.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Keyboard first, and the product gets its pages',
    items: [
      'Full keyboard navigation: / focuses search, t jumps to the catalog, m opens the menu, ? opens a shortcuts sheet, g+h / g+s / g+c jump between pages — plus a skip link and always-visible focus rings.',
      'The header menu becomes a real hamburger panel with every page in it, instead of a floating dropdown.',
      'New pages: About, How to use, Blog, Changelog, Rate, Suggest a feature, Privacy, Terms, and a links page listing the other public projects behind this site.',
      'Screenshot-style product previews on the home page — browser-window frames showing the catalog, a live transfer and a join QR.',
      'The mark is redrawn (v7): mirrored share-node glyphs forming an S, converging into a browser window. The permanent palette is locked in the design tokens.',
    ],
  },
  {
    date: '2026-11-29',
    title: 'A name you can read the work from',
    items: [
      'Kontivo becomes ToolDock — a name collision-checked against domains and npm — with the mark redrawn as three docked tool blocks and every icon and social card rebuilt to match.',
      'Storage keys keep their old prefixes on purpose so drafts already on your device survive the rename.',
    ],
  },
  {
    date: '2026-11-27',
    title: 'Real anchors across the whole chrome',
    items: [
      'The link work that reached catalog cards now covers the rest of the chrome: header logo and main nav, footer columns and the help page\u2019s links become real anchors — hover shows the URL, right-click offers open-in-new-tab, plain clicks stay in the app — and footer theme categories gain deep links.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'The 100-tool mark: Speed Test and real links',
    items: [
      'Speed Test ships as the 100th tool — parallel-stream throughput, latency, jitter and bufferbloat grades via Cloudflare\u2019s public endpoints, with the transfer volumes printed in the result.',
      'Catalog cards, search suggestions and every chrome link become real anchors: hover shows the URL, right-click offers open-in-new-tab, plain clicks stay in the app.',
      'Back/forward restores each view\u2019s scroll position — leaving and returning to the catalog no longer dumps you at the top.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'AI background removal',
    items: [
      '/bg-remove: AI cutouts with an ISNet model fetched once from the vendor CDN (your image never uploads), plus a solid-color key with corner auto-sampling and a compare slider.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Office-grade studios',
    items: [
      'Spreadsheet studio (formulas, pivot, sort), chart maker (six chart types, PNG/SVG export), resume builder (live A4 preview, print-perfect PDF), and video studio (compress + trim in the browser).',
      '/qr rebuilt as QR Studio: UPI payments, logos with contrast checks, quiet zones and batch ZIP export.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'Nine practical tools, three batches deep',
    items: [
      'Sound tools (dB meter, tone, tuner, metronome), text-to-speech reader, fuel cost splitter, salary calculator, sleep planner, running pace, one-rep max, fraction tool and quadratic solver.',
      'Meme maker, SVG converter, cipher studio, due-date calculator, word frequency, vCard unpacker, calendar link generator, px\u2194rem, binary converter — plus crop/rotate/flip in the image workbench.',
      'Statistics, number to words, Morse, font changer, emoji search, JSON\u2194TS, PDF compressor, time card, grade calculator, to-do list.',
    ],
  },
  {
    date: '2026-11-24',
    title: 'The calculators wave and the dev wave',
    items: [
      'Calculator, percentage, date math, BMI, loan/interest, timer, random picker, regex tester, CSV\u2194JSON, color studio.',
      'Signature, invoice, time zones, PDF\u2192image, device check, code formatter, favicon maker, watermark, typing test, markdown preview.',
      'Lorem ipsum studio, fake data studio, CSS generators, meta tag studio, barcode studio, QR scan tab — and offline shells for visited tools.',
    ],
  },
  {
    date: '2026-11-22',
    title: 'Launch: peer-to-peer utilities between browsers',
    items: [
      'Live sessions with a six-character code: file and text transfer, video and voice calls, screen sharing, shared notepad, canvas, polls and roundtable chat.',
      'The first instant tools — zip, image toolkit, hash and verify, Base64, JSON formatter, text kit, password generator, QR studio — everything on-device.',
      'No accounts anywhere: a session exists when you open it and is discarded when it ends.',
    ],
  },
]
