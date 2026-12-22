import type { AppDef } from '@/lib/registry'

// Q13 — the seed-first five. The discovery pass this time started from the
// curated search-seed list itself: 'gst calculator' had sat in the seed list
// for weeks pointing at pages about a tool that did not exist (the same
// seed-before-tool mismatch Q12's contrast checker retired), 'transcribe' and
// 'speech to text' were answered only partially by live dictation, and the
// subtitle, campaign-link and sun-schedule jobs were not in the catalog at
// all. Every candidate was dedup-checked against the full 239-tool registry
// before it was written — and four others were rejected as duplicates in the
// same pass: age calculator (Date Math Studio already computes age in years,
// months and days), metronome (Sound Tools carries one), line list-cleaner
// (Text Tools already sorts, dedupes, trims, reverses and numbers lines) and
// PDF merge/split (PDF Toolkit's own job). Q12's round note rejected a GST
// splitter on the grounds that the invoice carries tax lines — the re-read
// found the opposite argument in the quotation tool's own words: "there are
// no per-item tax classes, no HSN column, no CGST/SGST split. If your
// registration needs line-level tax, this sheet cannot represent it
// honestly." The document tools refuse the split by design, so a price-level
// GST calculator that prints the split is derived-not-duplicated: it answers
// the seed, and it does not print documents. All five are instant, all five
// compute in the tab (the transcriber's one stated gateway trip is named on
// its own page), and four of the five keep no localStorage key — reload
// resets every panel, which for these jobs is the honest default.

export const Q13_APPS: AppDef[] = [
  {
    id: 'gst-calculator',
    name: 'GST Calculator',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Add GST to a base price or strip it out of a final one, with the CGST/SGST or IGST split shown at the rate you actually charge.',
    description:
      'GST Calculator answers the tax question in both directions, because they are two different divisions. Add mode starts from the base price and computes the tax on top; remove mode starts from the final price and walks the tax back out \u2014 dividing by (1 + rate/100), the step that back-of-the-envelope answers get wrong because the tax is inside the total, not added to it. The rate is yours: 5, 12, 18 and 28 percent sit as the common GST slabs, a custom field takes any rate from 0 to 100, and the multiplier in use (\u00d7 1.18, say) is printed beside the result so the arithmetic stays checkable. The split follows your registration: intra-state shows CGST and SGST as two equal halves, inter-state shows IGST as the whole \u2014 the document tools on the business shelf carry one rate line per sheet and state plainly that they cannot represent the split, so this page is where the split math lives. VAT works the same way with the same fields; amounts are plain numbers in your currency\u2019s units with no symbol and no exchange-rate guess. Out-of-range inputs are refused with the limit named, a sample fills the panel in one click, and nothing is stored \u2014 reload resets it. The honesty the page owes: slab presets are the common rates as of writing, tax policy moves, and your own invoice\u2019s rate always wins. This is arithmetic at the rate you type, not filing advice.',
    icon: 'receipt',
    intents: [
      'gst calculator',
      'inclusive gst',
      'cgst sgst calculator',
      'remove gst from price',
      'gst reverse calculation',
      'vat calculator',
    ],
    features: [
      'Add mode (tax on top) and remove mode (tax walked back out of the total, by the correct division)',
      'GST slab presets at 5, 12, 18 and 28 percent plus a custom rate field from 0 to 100',
      'Intra-state split shown as CGST and SGST halves, inter-state as IGST \u2014 the split the document tools decline to represent',
      'The working multiplier (\u00d7 1.18) printed beside the result so the math is checkable',
      'Currency-agnostic plain numbers; works unchanged for VAT at any rate',
      'No storage: reload resets the panel, and the numbers belong to the moment they were asked in',
    ],
    howItWorks: [
      'Pick Add or Remove, type the price, choose a slab preset or a custom rate',
      'Read base, tax and total live, with the CGST/SGST or IGST split and the multiplier shown',
      'Flip the intra/inter-state switch to move between the split and the whole \u2014 both figures stay visible',
    ],
    deviceNote:
      'Runs entirely on this device: the two divisions and the split are plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the panel.',
  },
  {
    id: 'subtitle-shift',
    name: 'Subtitle Shifter',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline:
      'Shift every cue earlier or later, rescale timings after a speed change, and convert SRT to VTT (or back) \u2014 the timings only, nothing re-encoded.',
    description:
      'Subtitle Shifter fixes the timing layer of a subtitle file, which is where most subtitle problems actually live. Paste an .srt or a WebVTT file (or drop one in) and it parses in this tab with a hand-written cue reader: every block, its identifier and its settings line kept as written. Two operations do the work, combined if you need both: a shift in whole or fractional seconds moves every cue earlier or later (negative shifts included), and a speed scale multiplies every timestamp by the factor you type \u2014 the 1.25\u00d7 fix for a video that was re-encoded faster, the 25/23.976 fix for a frame-rate mismatch, any factor down to three decimals. The output format is a choice, not a side effect: SRT (comma milliseconds, sequential numbers) or WebVTT (dot milliseconds, the WEBVTT header), so the conversion rides along with the retiming. Cue numbering can be renumbered cleanly or preserved as-is. The edges are stated, not swallowed: a cue pushed before zero is clamped to 00:00:00 and named in the warnings block, a block the reader could not parse lands there with its line number instead of vanishing, and the first cues preview above the result so the timing is read before the file is taken. The result copies or downloads under its own name. No re-encode, no upload, no storage \u2014 the whole job is timestamp arithmetic on strings in the tab, and reload clears it.',
    icon: 'captions',
    intents: [
      'subtitle delay',
      'srt to vtt',
      'shift subtitles',
      'srt timing fix',
      'subtitle offset',
      'vtt to srt',
    ],
    features: [
      'Shift every cue by a positive or negative offset, whole seconds or fractional',
      'Speed scale: multiply all timestamps by any factor (1.25 for a sped-up encode, 25/23.976 for frame-rate drift)',
      'Output as SRT or WebVTT regardless of input, so the format converts along with the timing',
      'Renumber cue identifiers cleanly or keep them exactly as the file carries them',
      'Line-numbered warnings for unreadable blocks and zero-clamped cues \u2014 nothing dropped silently',
      'Paste or drop the file; parsed, retimed, previewed, copied and downloaded entirely in this tab with no storage',
    ],
    howItWorks: [
      'Paste the .srt/.vtt text or drop the file \u2014 the cue count and the first cues appear immediately',
      'Set the shift seconds, the speed factor, the output format and the numbering choice',
      'Read the retimed preview and the warnings, then copy or download the result',
    ],
    deviceNote:
      'Runs entirely on this device: a hand-written cue parser and timestamp arithmetic on plain strings, no engine, no network code. Nothing is stored \u2014 no localStorage key exists, and reload clears the panel and the pasted file text.',
  },
  {
    id: 'transcribe',
    name: 'Audio Transcriber',
    category: 'ai',
    status: 'live',
    kind: 'instant',
    serverAssisted: true,
    ai: true,
    accepts: ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.aac', '.webm'],
    tagline:
      'Drop a recorded audio file and get its words back as text \u2014 one stated trip to the AI gateway, nothing stored.',
    description:
      'Audio Transcriber turns a recording into text, and it is honest about the one thing that has to leave the tab to do it. The job is genuinely different from dictation: the Voice Notes tool (/voice-notes) listens live through the browser\u2019s own speech engine, which stops at Chromium and at a live mic, while this page takes a file that already exists \u2014 a lecture recording, an interview, a voice memo, a meeting export \u2014 and returns its words. Drop a WAV, MP3, M4A, OGG, FLAC, AAC or WebM file up to 8 MB, read the consent line, run it once: the audio bytes travel to ShareOnWeb\u2019s AI gateway for that single run, the speech model transcribes them, the text comes back, and nothing about the audio is kept \u2014 no server copy, no log entry with the content, no profile. The transcript lands in the panel as plain text to read, copy or download as a .txt file; it is a transcript, not a promise \u2014 the model follows the recording\u2019s language and its accuracy is the accuracy you get, with no timestamps and no speaker labels, and recordings with heavy noise or overlapping voices transcribe worse than clean speech, which is a fact about the job, not this page. Consent is asked once per visit and never remembered; the quota meter on the page counts the run like every other AI tool here.',
    icon: 'speech',
    intents: [
      'transcribe audio',
      'speech to text',
      'audio to text',
      'transcription',
      'convert voice recording to text',
      'transcribe recording online',
    ],
    features: [
      'WAV, MP3, M4A, OGG, FLAC, AAC and WebM files up to 8 MB, read and previewed on this device first',
      'One stated gateway trip per run, guarded by an explicit consent checkbox asked every visit and never stored',
      'Plain-text transcript to read, copy or download as a .txt \u2014 no timestamps, no speaker labels',
      'The same daily AI quota meter and honest refusals as every other AI tool on the site',
      'Over-cap files refused with the ceiling named before anything is read or sent',
      'No storage on your side either: the audio and the transcript live in the tab and vanish on reload',
    ],
    howItWorks: [
      'Drop the audio file \u2014 it is read on this device and shown with its name and size before anything moves',
      'Tick the consent line (asked fresh every visit) and run; the audio makes its single stated trip',
      'Read the transcript, copy it, or download it as a .txt file',
    ],
    deviceNote:
      'The file is read and previewed entirely on this device. The run is the one exception the AI lane always names: the audio bytes go to the AI gateway for that single run and nothing about them is stored \u2014 not on the server, not in this browser (no localStorage key exists; the audio and the transcript clear on reload).',
  },
  {
    id: 'utm-builder',
    name: 'UTM Campaign Builder',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build a campaign URL with utm_source, medium and campaign \u2014 encoded correctly, parsed back for checking, never double-tagged.',
    description:
      'UTM Campaign Builder builds the tagged link a campaign needs and checks it the way you would. The base URL is validated through the browser\u2019s own URL API \u2014 a malformed one is refused with the reason named, not a generic error \u2014 and the five analytics fields (utm_source, utm_medium, utm_campaign, utm_term, utm_content) fill from presets or free text: sources like instagram, youtube, x and newsletter, mediums like social, email, cpc and video. The built URL percent-encodes correctly as you type, and the parameter table shows every value raw beside decoded, so a space in a campaign name is visible as both %20 and the space it becomes. The honest checks are the part most builders skip: a base URL that already carries utm_* parameters is flagged, the duplicates are counted and listed, and the rebuild replaces them rather than stacking a second set of tags; a missing source or medium is warned about, because a tagged link without those two is attribution theater; and the parse-back field takes any existing campaign link and fills the fields from it \u2014 the same teardown the URL Parser bench (/url-parser) does, scoped to the tagging you are about to send. Copy the final URL in one click, load the sample to see the shape, and start over with clear. No storage, no network: the tagging is string work on this device, and reload wipes every field.',
    icon: 'link-2',
    intents: [
      'utm builder',
      'utm link generator',
      'campaign url builder',
      'utm parameters',
      'trackable link builder',
      'utm source medium campaign',
    ],
    features: [
      'Five UTM fields with presets for common sources and mediums, free text everywhere else',
      'Correct percent-encoding live, with raw and decoded values side by side in the parameter table',
      'Existing utm_* parameters in the base URL flagged, counted, listed and replaced on rebuild \u2014 never stacked',
      'Missing source or medium warned about: a tagged link without them tracks nothing worth having',
      'Parse-back: paste an existing campaign link and the fields fill from it for editing or checking',
      'No storage: reload clears every field, and nothing about the link is remembered',
    ],
    howItWorks: [
      'Type or paste the base URL \u2014 it is validated through the browser\u2019s URL API with errors named',
      'Fill source, medium, campaign and the optional term and content from presets or free text',
      'Check the parameter table, copy the built URL, or paste an existing link back in to verify it',
    ],
    deviceNote:
      'Runs entirely on this device: the URL API does the parsing and encoding inside this tab, with no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the base URL and every field.',
  },
  {
    id: 'sun-times',
    name: 'Sunrise & Sunset Times',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Sunrise, solar noon, sunset, day length and the golden-hour windows for any coordinates and date, computed by the published NOAA equations.',
    description:
      'Sunrise & Sunset Times computes the sun\u2019s schedule for a place and a date, from the published NOAA solar equations rather than a lookup table \u2014 which is why it also works offline, for any date this year or a century out, and prints its own provenance. Give it a latitude and longitude (typed, or from the device\u2019s location via a browser permission \u2014 no network, the coordinate comes from the GPS chip) and a date, and the panel fills with the day\u2019s events: civil dawn and civil dusk (the \u22126\u00b0 horizon), sunrise and sunset (the \u22120.833\u00b0 horizon that includes refraction), solar noon, day length, and the golden-hour windows at the +6\u00b0 altitude photographers shoot by, labeled as the approximation they are. Every event shows twice \u2014 in UTC and in this device\u2019s timezone \u2014 with the convention stated in plain words: the sun does not care about zones, so for a place far from you, read the UTC column and convert once. The polar edges are stated instead of faked: a summer Arctic day reports that the sun does not set, a winter one that it does not rise, because the hour-angle equation has no solution and printing a fake time would be the dishonest kind of rounding. Copy the whole day as a text summary, load Delhi or Longyearbyen as a sample, and change the date to see the daylight curve move. Nothing is stored \u2014 reload resets every field.',
    icon: 'sunrise',
    intents: [
      'sunrise time',
      'sunset time today',
      'golden hour calculator',
      'day length calculator',
      'sunrise sunset calculator',
      'civil twilight times',
    ],
    features: [
      'Civil twilight, sunrise, solar noon, sunset, day length and golden-hour windows from the NOAA equations',
      'Every event in UTC and in the device\u2019s timezone, with the convention stated rather than hidden',
      'Golden hour labeled as the +6\u00b0 approximation it is; provenance printed with the zenith angles named',
      'Polar day and polar night reported as facts \u2014 no fake times when the equation has no solution',
      'Use-my-location through the browser\u2019s geolocation permission (no network), plus Delhi and Longyearbyen samples',
      'No storage: reload resets the coordinates, the date and the summary',
    ],
    howItWorks: [
      'Type coordinates, use the device\u2019s location, or load a sample city; pick a date',
      'Read the day\u2019s events in UTC and local time, with day length and the golden-hour windows',
      'Copy the summary, or change the date to watch the daylight move',
    ],
    deviceNote:
      'Runs entirely on this device: the NOAA solar equations are hand-written in this tab with no library and no network call (the location button reads the GPS chip through a browser permission). Nothing is stored \u2014 no localStorage key exists, and reload clears the panel.',
  },
]

// The Q13 SEO layer, same fragment discipline as Q8, Q11 and Q12 and the
// same honesty rule: every sentence here mirrors behavior the page actually
// ships.
export const Q13_SEO_TITLES: Record<string, string> = {
  'gst-calculator': 'GST Calculator \u2014 add or remove GST, CGST/SGST split',
  'subtitle-shift': 'Subtitle Shifter \u2014 shift SRT/VTT timings, SRT to VTT',
  transcribe: 'Audio Transcriber \u2014 speech to text for recorded files',
  'utm-builder': 'UTM Campaign Builder \u2014 tagged links built and checked',
  'sun-times': 'Sunrise & Sunset Times \u2014 NOAA math for any place and date',
}

export const Q13_SEO_DESCRIPTIONS: Record<string, string> = {
  'gst-calculator':
    'Add GST to a base price or strip it out of a final one at any rate, with the CGST/SGST or IGST split shown live. Currency-agnostic, computed in this tab.',
  'subtitle-shift':
    'Shift every subtitle cue by seconds or rescale timings after a speed change, and convert SRT to VTT and back. Parsed and retimed in this tab, nothing uploaded.',
  transcribe:
    'Drop a recorded audio file and get its words as text. One stated trip to the AI gateway per run, nothing stored, consent asked every visit. WAV, MP3, M4A and more.',
  'utm-builder':
    'Build campaign URLs with utm_source, medium and campaign, encoded correctly, re-parsed for checking, with duplicate tags flagged and replaced. No account, no storage.',
  'sun-times':
    'Sunrise, solar noon, sunset, day length and golden-hour windows for any coordinates and date, computed by the published NOAA equations in this tab. Works offline.',
}
