import type { AppDef } from '@/lib/registry'

// Q16 — the broader-thinking five, fourth count. The discovery pass walked
// every shelf first and checked each candidate against the full 254-tool
// registry before anything was written — the same dedupe discipline Q12, Q13,
// Q14 and Q15 ran, and it rejected five ideas in the same breath: a pomodoro
// timer (Timer Studio already runs work/short/long phase cycling on
// timestamp-accurate clocks), a dice-and-coin set (Random Picker Studio owns
// coin flips, dice from d4 to d20 and custom, all on crypto randomness), a
// currency converter (it needs live rates, and rates on a zero-network page
// go stale — an honest one cannot exist on this catalog, so the job stays
// refused rather than faked), a compound-interest projection (SIP & Compound
// Growth already runs lumpsum plus monthly compounding with the year-by-year
// table), and a days-until countdown (Date Math Studio owns date differences
// in both directions). Five jobs nobody owned survived: the radio spelling of
// plain text (Morse is Morse, not the ICAO alphabet), the teardown of a
// pasted user-agent string (Device Test reads your own device live; nothing
// on the bench reads a string you paste), the courier's chargeable weight
// (the business shelf bills time and money but not volumetric mass), the
// paint a room actually needs, and the tire-size decode (a sidewall size is
// convention-encoded geometry — a decode, not a unit conversion, which is
// why Unit Converter correctly does not carry it). All five are instant, all
// five compute in the tab with no network code, and none of them keeps a
// localStorage key — reload resets every panel, which for these jobs is the
// honest default.

export const Q16_APPS: AppDef[] = [
  {
    id: 'nato-alphabet',
    name: 'NATO Phonetic Speller',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline:
      'Spell text the way radio operators do — Alfa, Bravo, Charlie — and read code words back into letters, with the official ITU spellings left uncorrected.',
    description:
      'NATO Phonetic Speller translates plain text into the ICAO/NATO spelling alphabet — the one air traffic control, call centers and bad phone connections actually use — and back again. The forward pass walks your text word by word: letters become their code words (A becomes Alfa, Z becomes Zulu), digits become Zero through Nine, and anything unmapped passes through visibly with a count, because a speller that silently eats a symbol is a speller you cannot trust over a bad line. Words are grouped and numbered (1. HELLO → Hotel Echo Lima Lima Oscar) so the read-back order survives the copy-paste. The reverse pass parses pasted code words — case-insensitive, punctuation-tolerant — into their letters, so a callsign you received can go back to text in one step. The spellings are the official published ones and the page leaves them that way: Alfa with one F and Juliett with two T are the standard\u2019s own spellings, not typos, and the digit table carries the official radio pronunciations (Wun, Too, Tree, Fower, Fife, Ait, Niner) beside the plain words, because the pronunciation guide is part of the standard, not decoration. What the page does not pretend: this alphabet disambiguates letters, not meaning — a spelled word is still spelled letter by letter on the air, and noise between two people is a human problem. Copy the output with one button, fill a sample callsign to see the shape, and no storage exists \u2014 reload wipes the panel.',
    icon: 'radio',
    intents: [
      'nato phonetic alphabet',
      'phonetic alphabet converter',
      'spell alphabet text',
      'alfa bravo charlie converter',
      'military alphabet translator',
      'icao spelling alphabet',
      'radio alphabet online',
    ],
    features: [
      'The 26 official ICAO/NATO code words (Alfa through Zulu) and the ten digit words, applied letter by letter as you type',
      'Word-by-word grouping with numbering, so the read-back order survives the copy-paste',
      'A reverse pass: pasted code words (case-insensitive, punctuation-tolerant) parse back into their letters',
      'Unmapped characters pass through visibly with a count, never dropped silently',
      'The official spellings left uncorrected — Alfa, Juliett — with the radio pronunciations (Wun, Tree, Fife, Niner) printed beside the digit words',
      'No storage: reload clears the text, the direction and the output',
    ],
    howItWorks: [
      'Paste or type your text — a callsign, a postcode, a confirmation code — or start from the sample',
      'Read the spelled output grouped word by word; flip to Read mode to turn received code words back into text',
      'Copy the result; close the tab and nothing about it remains',
    ],
    deviceNote:
      'Runs entirely on this device: two static lookup tables and a character walk, computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the panel.',
  },
  {
    id: 'user-agent-reader',
    name: 'User Agent Reader',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Paste any user-agent string and read what it claims — browser, engine, OS, device class — with the caveats the string itself deserves, stated on the page.',
    description:
      'User Agent Reader takes the string server logs and error reports are full of and reads it into its claims, one row per part: the browser and its version, the rendering engine, the operating system and its version, the device class the string claims for itself. The parser walks the everyday grammar in the order the tokens actually appear — Edg before Chrome before Safari, because Edge, Opera and other Chromium descendants carry the Chrome token too and reading it first would misname the browser — and maps the historical encodings honestly: Windows NT 10.0 prints as Windows 10 or 11, because the UA string genuinely cannot tell them apart; Mac OS X builds print their major number; Android, iPhone OS and CrOS parse with their own rules; Mobi, Tablet and the platform tokens decide the device class, and an empty UA is read as unknown, not guessed. The caveats are the point, so they render as a panel, not a footnote: a user-agent string is a self-reported claim, spoofed in one line of code; modern Chrome freezes most of the minor version tokens, so the numbers are coarse by design; the modern replacement is client hints, which carry truth but need server cooperation; and everything here is a heuristic read of a convention, never ground truth. A one-click button reads this browser\u2019s own string into the panel, a sample shows a messy historical one, unknown tokens land in a reported-not-swallowed list, and no storage exists \u2014 reload clears the paste.',
    icon: 'app-window',
    intents: [
      'user agent parser',
      'user agent lookup',
      'what is my user agent',
      'parse user agent string',
      'user agent checker online',
      'browser user agent reader',
    ],
    features: [
      'One row per claim: browser and version, engine, OS and version, device class — parsed from the tokens in the order they actually appear',
      'Chromium-descendant tokens read in the right order (Edg, OPR, SamsungBrowser before Chrome) so the browser is named correctly',
      'The honest Windows case stated: NT 10.0 prints as Windows 10 or 11, because the string cannot distinguish them',
      'A caveats panel that ships with the result: self-reported claims, trivially spoofed, minor versions frozen by design, client hints as the modern channel',
      'Unknown tokens reported in a list, never swallowed; an empty string reads as unknown, not guessed',
      'No storage and no send: the paste is parsed as text in this tab, and no network code exists on the page',
    ],
    howItWorks: [
      'Paste the user-agent string from a log, an error report or a support ticket — or press the button to read this browser\u2019s own',
      'Read the claim table and the caveats panel; check the reported-tokens list for anything the parser did not recognize',
      'Move on — nothing was sent anywhere, and reload clears the paste',
    ],
    deviceNote:
      'Runs entirely on this device: regular expressions over the string you pasted, computed per keystroke with no library and no network code. The read-your-browser button reads navigator.userAgent locally. Nothing is stored \u2014 no localStorage key exists, so reload clears the paste.',
  },
  {
    id: 'chargeable-weight',
    name: 'Chargeable Weight Calculator',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'The courier\u2019s number, printed honestly: volumetric beside actual, the divisor you pick named in the formula, and the half-kilo round-up shown as the convention it is.',
    description:
      'Chargeable Weight Calculator computes the number a courier actually bills on — the larger of what a parcel weighs and what the space it occupies weighs on paper. Per piece: length, width and height in centimetres and the actual weight in kilograms go in, and the volumetric weight comes out as (L \u00d7 W \u00d7 H) \u00f7 divisor with the formula printed beside the result, so the number is checkable rather than trusted. The divisor is a choice, not an assumption: 5000 is the widely used default, 6000 the other one you meet constantly, 4500 and 7000 serve some express and economy services, and a custom field covers whatever your carrier printed — because the divisor is the courier\u2019s policy, not a law of physics, and a calculator that hides the one it used is quoting you a fiction. The governing weight is the maximum of the two, shown both ways so you can see which side won: a box of feathers and a box of books with the same dimensions land differently, and the page names which one you are shipping. The rounding convention is shown rather than buried: couriers commonly round up to the next half-kilo, so the exact chargeable weight and the rounded one sit beside each other, with the switch that turns the round-up into the printed total. Multiply by the piece count for the shipment line, and the per-piece volume prints in both cm\u00b3 and m\u00b3. The limits are stated in the same breath as the features: this page takes centimetres and kilograms, does not score fuel surcharges or zone rates, and your courier\u2019s own table always wins. No storage \u2014 reload resets every field.',
    icon: 'weight',
    intents: [
      'chargeable weight calculator',
      'volumetric weight calculator',
      'courier weight calculator',
      'dimensional weight',
      'shipping weight calculator',
      'cbm to weight courier',
    ],
    features: [
      'Volumetric weight per piece as (L \u00d7 W \u00d7 H) \u00f7 divisor with the formula printed beside every result',
      'The divisor is a named choice — 5000, 6000, 4500, 7000 or custom — because it is courier policy, not physics',
      'The governing weight shown both ways: which of actual and volumetric won, per piece and for the shipment',
      'The half-kilo round-up shown as the convention it is, beside the exact figure, with a switch that applies it',
      'Per-piece volume in cm\u00b3 and m\u00b3, and a shipment total from the piece count',
      'No storage: reload clears the dimensions, the weights and the totals',
    ],
    howItWorks: [
      'Enter the piece dimensions in centimetres, the actual weight in kilograms and how many pieces — or start from the sample box',
      'Pick the divisor your courier prints; read the volumetric figure, the governing weight and the per-piece chargeable weight with its arithmetic',
      'Apply the half-kilo round-up if that is how your courier bills, then read the shipment total',
    ],
    deviceNote:
      'Runs entirely on this device: multiplication, division and a max — plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the inputs and the totals.',
  },
  {
    id: 'paint-coverage',
    name: 'Paint Coverage Calculator',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Walls minus doors and windows, times coats, over the coverage the tin names — litres and a can mix printed with every step of the arithmetic.',
    description:
      'Paint Coverage Calculator answers the question the paint aisle actually asks: how much does this room need? The room\u2019s length, width and wall height give the wall area (2 \u00d7 (L + W) \u00d7 H, printed), the door and window counts subtract their openings at areas the page states rather than guesses (a door at 2.0 \u00d7 0.9 m, a window at 1.2 \u00d7 1.2 m), and an optional ceiling toggle adds L \u00d7 W when the ceiling joins the job. Coats multiply — one, two or three, because a second coat is not a rounding error but a doubling of the job — and the coverage per litre converts area into litres, defaulting to 10 m\u00b2 per litre with the honesty printed beside it: real coverage depends on the paint, the surface, the roller and whether you are changing colour, and the figure on the tin wins over any default. A wastage margin (default 10 percent) covers the roller tray, the brush drag and the spill every real job has, and the result prints twice: litres needed, and a can mix from 10 L, 4 L and 1 L tins that covers the need with the smallest-over purchase named as such — because paint is bought in cans, not millilitres. Refusals carry their reasons: a zero or negative dimension, a zero or negative coverage, a coat count under one. The scope line stays on the page: this is the arithmetic of a rectangular room, not a quote — primers, textures, accent walls and curved surfaces are real jobs with real answers on the tin. No storage \u2014 reload resets the room.',
    icon: 'paint-roller',
    intents: [
      'paint calculator',
      'paint coverage calculator',
      'how much paint do i need',
      'paint per square metre',
      'wall area calculator',
      'paint litres per room',
    ],
    features: [
      'Wall area from the room\u2019s dimensions with the formula printed, doors and windows subtracted at stated areas, ceiling optional',
      'Coats as a real multiplier (1\u20133) — the page calls a second coat what it is, a doubling of the job',
      'Coverage per litre with the default named (10 m\u00b2/L) and the tin\u2019s own figure declared the winner over any default',
      'A wastage margin (default 10%) for the tray, the drag and the spill every real job has',
      'The result twice: litres needed, and a can mix from 10/4/1 L tins with the smallest-over purchase named',
      'No storage: reload clears the room, the coats and the mix',
    ],
    howItWorks: [
      'Measure the room: length, width, wall height, and count the doors and windows — or start from the sample room',
      'Set the coats, the coverage per litre (your tin\u2019s figure if it differs) and the wastage margin',
      'Read the net area, the litres and the can mix — every step\u2019s arithmetic is printed beside it',
    ],
    deviceNote:
      'Runs entirely on this device: rectangles, subtraction and division — plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the room.',
  },
  {
    id: 'tire-size',
    name: 'Tire Size Calculator',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'Decode 205/55R16 into sidewall, diameter and revs per kilometre, then compare against the stock size — the speedometer error printed as a number, not a shrug.',
    description:
      'Tire Size Calculator reads the size printed on a sidewall and turns it into the geometry it encodes. Type a size like 205/55R16 — the P or LT prefix tolerated, the speed-rating suffix ignored with a note that says so — and the decode prints its four numbers: sidewall height (width \u00d7 aspect \u00f7 100), overall diameter (rim \u00d7 25.4 + two sidewalls), circumference and revolutions per kilometre, every formula shown beside its result so the numbers are checkable rather than believed. The comparison is the reason the page exists: enter the stock size beside the candidate and the differences land in plain figures — diameter delta in millimetres and percent, and the speedometer consequence at whatever speed you enter (default 100): a taller tire makes the speedometer under-read, the true speed prints beside the indicated one, and the error is stated in km/h and percent. The common \u00b13% guidance prints with its nature labeled: a rule of thumb drivers use, not law — your vehicle\u2019s manual, the load the tire must carry and the clearance around the wheel arch are real-world checks no formula settles, and the page says so rather than blessing a swap. Unparseable sizes are refused with the format named, not guessed. The honesty of the job, on the page: a sidewall code is a convention-encoded geometry — width, profile and rim decode exactly, but load index, speed rating and rim width are separate stamps this page does not score. No storage \u2014 reload clears both sizes and the comparison.',
    icon: 'lifesaver',
    intents: [
      'tire size calculator',
      'tyre size comparison',
      'tire diameter calculator',
      'speedometer error calculator',
      'tire size difference',
      'tyre upgrade comparison',
    ],
    features: [
      'A sidewall decode into four numbers — sidewall height, overall diameter, circumference, revolutions per kilometre — each formula printed beside its result',
      'Stock-versus-candidate comparison with the diameter delta in millimetres and percent',
      'The speedometer consequence at your speed: true speed beside indicated, error in km/h and percent',
      'Tolerant parsing: P/LT prefixes accepted, speed-rating suffixes ignored with the note printed, unparseable sizes refused with the format named',
      'The \u00b13% guidance printed as the rule of thumb it is, with the manual-and-clearance caveat stated in the same breath',
      'No storage: reload clears both sizes and the comparison',
    ],
    howItWorks: [
      'Type the stock size and the candidate — straight off the sidewall, 205/55R16 style — or start from the sample pair',
      'Read each size\u2019s decode with its arithmetic, then the delta row and the speedometer line at your speed',
      'Take the numbers to the fitter: clearance, load and the manual\u2019s rules are checks this page deliberately does not pretend to run',
    ],
    deviceNote:
      'Runs entirely on this device: multiplication and one \u03c0 — plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the sizes and the comparison.',
  },
]

// The Q16 SEO layer, same fragment discipline as Q8, Q11, Q12, Q13, Q14 and
// Q15 and the same honesty rule: every sentence here mirrors behavior the
// page actually ships.
export const Q16_SEO_TITLES: Record<string, string> = {
  'nato-alphabet': 'NATO Phonetic Speller — spell text as Alfa Bravo Charlie',
  'user-agent-reader': 'User Agent Reader — parse a user-agent string in the browser',
  'chargeable-weight': 'Chargeable Weight Calculator — volumetric beside actual, honestly',
  'paint-coverage': 'Paint Coverage Calculator — litres and cans for one room',
  'tire-size': 'Tire Size Calculator — decode and compare, speedometer error shown',
}

export const Q16_SEO_DESCRIPTIONS: Record<string, string> = {
  'nato-alphabet':
    'Spell any text in the official ICAO/NATO spelling alphabet — Alfa through Zulu, digits with their radio pronunciations — and parse received code words back into letters. Computed in this tab.',
  'user-agent-reader':
    'Paste a user-agent string and read what it claims: browser, engine, OS and device class, with spoofing and UA-freezing caveats stated on the page. Parsed in this tab, never sent.',
  'chargeable-weight':
    'Volumetric weight beside actual, per piece and per shipment, with the divisor named in the formula and the half-kilo round-up shown as the convention it is. Computed in this tab.',
  'paint-coverage':
    'Wall area minus doors and windows, times coats, divided by coverage — litres and a can mix from 10/4/1 L tins, every step printed. Computed in this tab.',
  'tire-size':
    'Decode a sidewall size into sidewall, diameter, circumference and revs per kilometre, compare against stock and read the speedometer error in km/h and percent. Computed in this tab.',
}
