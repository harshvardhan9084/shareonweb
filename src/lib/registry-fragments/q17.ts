import type { AppDef } from '@/lib/registry'

// Q17 — the broader-thinking five, fifth count. The discovery pass walked
// every shelf first and checked each candidate against the full 259-tool
// registry before anything was written — the same dedupe discipline Q12
// through Q16 ran — and it rejected five ideas in the same breath: a
// stopwatch-and-countdown set (Timer Studio already runs timestamp-accurate
// clocks, which is why every timer idea since Q14 has died there), a VAT
// calculator (GST Calculator owns tax-in and tax-out in both directions; a
// different acronym is the same job), a plain human-age calculator (Date Math
// Studio computes age in years, months and days — Q13's rejection stands), a
// tap-tempo BPM counter (Sound Tools' metronome already carries tap tempo,
// averaged over the last four taps — Q14's rejection stands) and a quick
// km/h-to-mph box (Unit Converter owns exact published factors, and two
// units in a row is exactly its job). Five jobs nobody owned survived: the
// care tag's pictograms (every text and byte tool on the catalog reads
// characters or signatures, but nothing read the one label every household
// owns), the pet's age chart (Date Math owns calendar arithmetic; dog and
// cat aging is a convention table by size class — a chart, like the shoe
// chart, not an equation, which is why Unit Converter correctly does not
// carry it), the status code reference (API Tester sends a request and
// reports what came back; nothing on the bench names what came back), the
// brew ratio (Recipe Converter converts cups to grams for ingredients; the
// 1:16 that names a pour-over is a proportional convention, not a unit
// factor), and the paper shelf (page-size dropdowns exist inside Images to
// PDF and the resume preview, but a dropdown is a setting — nobody carries
// the reference that compares the series and prints the pixels). All five
// are instant, all five compute in the tab with no network code, and none of
// them keeps a localStorage key — reload resets every panel, which for these
// jobs is the honest default.

export const Q17_APPS: AppDef[] = [
  {
    id: 'care-label',
    name: 'Laundry Symbols Decoder',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Tap the pictograms off the garment tag and read them in plain language — wash, bleach, dry, iron and the circle\u2019s professional care — as a row you can copy.',
    description:
      'Laundry Symbols Decoder reads the one label every household owns but no text tool can parse: the pictograms printed on a garment\u2019s care tag. The page carries twenty-four symbols across the six families the standard uses — washing tubs (temperatures from 30 to 95, the gentle bar, the hand, the crossed tub), bleach triangles (any bleach, non-chlorine only, none), tumble-dry squares (low, normal, forbidden), the natural-dry squares (line, drip, flat), irons (one, two and three dots plus the crossed iron) and the professional-care circles (P, F, W and the crossed circle) — and you build a label by tapping tiles: each tap joins the label strip in order, each chip taps off again, and the decode panel prints every symbol\u2019s meaning in plain language beside the numbers the standard publishes — 40 means 40 \u00b0C, three iron dots mean 200 \u00b0C, one tumble dot means low heat — so the readout is checkable rather than trusted. The dots and bars are the standard\u2019s own conventions and the page names them as it decodes: bars under the tub are reduced treatment, the letters in the circle name solvent families (P the perchloroethylene ones, F the hydrocarbons, W wet cleaning), not brands. A sample fills a common five-symbol label, a copy button hands over the decoded sentence as plain text, and the honesty is printed on the page: the pictograms here are drawn in this tab as recognisable approximations of the ISO care symbols, and the garment\u2019s own tag wins over any decoder — a torn label, a translation and a manufacturer\u2019s variation are all real cases where the tag is the only authority. No storage \u2014 reload clears the label.',
    icon: 'washing-machine',
    intents: [
      'laundry symbols meaning',
      'care label symbols',
      'washing symbols decoder',
      'what do washing symbols mean',
      'dry clean symbol meaning',
      'iron symbol dots laundry',
      'laundry tag reader',
    ],
    features: [
      'Twenty-four symbols across the six families of the care standard — tub, triangle, tumble square, natural-dry square, iron and professional circle',
      'Tap-to-build: symbols join the label strip in tap order, chips tap off, and the decode prints each meaning beside the standard\u2019s own numbers',
      'The conventions named as they decode: 40 \u00b0C tubs, 110/150/200 \u00b0C iron dots, low-and-normal tumble dots, the P, F and W solvent circles',
      'A decoded sentence you copy as plain text, ready to paste into a listing or a wash-bag note',
      'A sample five-symbol label shows the shape before you hunt for a real tag',
      'No storage: reload clears the label strip and the decode',
    ],
    howItWorks: [
      'Lay the garment tag beside the keyboard and tap the matching tiles — or start from the sample label',
      'Read the decode panel: each symbol\u2019s meaning with the temperature, the treatment and the solvent family named',
      'Copy the decoded sentence if the tag is torn or a gift needs washing instructions; close the tab and nothing remains',
    ],
    deviceNote:
      'Runs entirely on this device: a static symbol table and a decode list, computed on tap with no library and no network code. The pictograms are drawn in this tab as recognisable approximations. Nothing is stored \u2014 no localStorage key exists, so reload clears the label.',
  },
  {
    id: 'pet-age',
    name: 'Pet Age Calculator',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Dog and cat years by the published convention charts — size class for dogs, interpolation printed with the rows it used, and the chart shown openly instead of hidden in a formula.',
    description:
      'Pet Age Calculator translates a pet\u2019s age into the human-equivalent years people actually ask for, and it does it the honest way: with the widely circulated convention charts printed on the page, not buried in a mystery multiplier. Dogs get the size-class table the veterinary world circulates — the same age lands differently for a small dog (15 human years at one), a medium, a large (15 at one, 66 at ten) and a giant breed (12 at one, 79 at ten) — and the sixteen-row chart prints in full so the answer is checkable. Cats get their own convention: fifteen in the first year, nine more in the second, four a year after. Type the age in years and months and the interpolation prints its arithmetic — the two rows it sat between and the fraction it applied — so a four-and-a-half-year large dog shows the rows for four and five and the half it carried, rather than a number from nowhere. Life-stage context rides beside the result with its nature named: the years vets call senior arrive earlier for the big ones — around seven for small and medium dogs, six for large, five for giant, around ten for cats — conventions in the consulting room, not rows in the chart. The honesty is printed in the same breath as the features: these charts are conventions, not biology — aging depends on breed, weight, dental care and the individual animal, and the seven-year myth the page replaces was always an oversimplification; a vet who knows the animal wins over any table. A sample fills a four-and-a-half-year large dog. No storage \u2014 reload resets the form.',
    icon: 'dog',
    intents: [
      'dog age calculator',
      'cat age calculator',
      'dog years to human years',
      'how old is my dog in human years',
      'how old is my cat',
      'pet age converter',
      'dog age by breed size',
    ],
    features: [
      'The dogs\u2019 sixteen-row convention chart printed in full, split by size class — small, medium, large and giant carry different rows and the page shows all four',
      'The cats\u2019 own convention (15, then 9, then 4 a year) beside the dogs\u2019, because the species are not the same curve',
      'Years-and-months input with the interpolation printed: the two chart rows used and the fraction applied',
      'Life-stage context with its nature named — senior arrives earlier for the big ones, as a convention vets use, not a chart row',
      'The seven-year myth retired on the page, and the vet-wins rule stated beside the chart',
      'No storage: reload clears the species, the size class and the age',
    ],
    howItWorks: [
      'Pick the species, the size class for a dog, and type the age in years and months — or start from the sample',
      'Read the human-equivalent years with the interpolation\u2019s arithmetic, then the chart itself to see where the number came from',
      'Take the context, not the verdict: the chart is a convention and the vet who knows the animal wins',
    ],
    deviceNote:
      'Runs entirely on this device: two static charts and one linear interpolation, computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the form.',
  },
  {
    id: 'http-status',
    name: 'HTTP Status Code Explorer',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Forty-two status codes from the RFCs in plain language — what each says, when real traffic hands it to you, and what to check first — filtered by class and keyword.',
    description:
      'HTTP Status Code Explorer is the reference half of the conversation API Tester starts: it sends the request and reports what came back, and this page names what came back. Forty-two codes from the HTTP RFCs sit in the table — the informational 100 and 101, the 2xx successes, the redirect family with 301 against 308 and the 304 that makes caches work, the 4xx client errors from 400 through 429\u2019s rate limits to 451\u2019s legal refusal, the 5xx server failures from the generic 500 to 502\u2019s bad gateway and 504\u2019s timeout — and each row carries three fields in plain language: what the code says, when real traffic actually hands it to you, and what to check first. The rows are searchable — type \u201c401\u201d or \u201ctoken\u201d or \u201cloon\u201d and the table narrows — and the class filters (1xx through 5xx) sit beside the search, because the fastest diagnosis is often \u201cit\u2019s their fault, not mine\u201d, which is exactly what the 4-versus-5 split answers. The famous corners are kept honestly: 418 is in the table with its history named (an April Fools\u2019 RFC that the ecosystem adopted anyway), 451 names the government censorship its number was chosen to honour, and 402 stays Payment Required with the reservation it never shipped under. The plain language is the point and the authority is stated on the page: the definitions mirror the RFCs\u2019 meanings in plain words, the semantics live in the RFCs themselves, and a server\u2019s response body with its own error detail always wins over a table row. No storage \u2014 reload clears the search.',
    icon: 'server',
    intents: [
      'http status codes list',
      '401 vs 403 difference',
      '502 bad gateway meaning',
      'http 429 too many requests',
      '308 vs 301 redirect',
      '418 im a teapot',
      'status code reference',
    ],
    features: [
      'Forty-two codes across the five classes, each with what it says, when you meet it and what to check first',
      'Search across codes and keywords — the words a real error teaches you, not just the number',
      'Class filters 1xx through 5xx, because the 4-versus-5 split is the fastest diagnosis there is',
      'The famous corners kept honestly: 418\u2019s April Fools\u2019 history, 451\u2019s named homage, 402\u2019s unused reservation',
      'The redirect family read apart: 301 against 308, 302 against 307, and what 304 means for a cache',
      'No storage and no send: the search runs as text in this tab, and no network code exists on the page',
    ],
    howItWorks: [
      'Type the code from an error page or a log line — or a word from the error you actually saw',
      'Read the row: what the code claims, the traffic that produces it, and the first thing worth checking',
      'Move on — the RFCs hold the semantics, your response body holds the detail, and nothing was sent anywhere',
    ],
    deviceNote:
      'Runs entirely on this device: a static table and a text filter, computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the search.',
  },
  {
    id: 'coffee-ratio',
    name: 'Coffee Brew Ratio Calculator',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'Coffee and water on both sides of the brew ratio — dose, water and 1:R linked three ways, the method presets named as the conventions they are, spoons converted with its count stated.',
    description:
      'Coffee Brew Ratio Calculator does the one conversion every brew needs and every recipe states differently: how much water a dose of coffee wants. Three linked inputs — dose in grams, water in grams, and the ratio printed as 1:R — answer in whichever direction you edit: dose and ratio produce water (dose \u00d7 R, formula printed), typing water into a dose produces the ratio (water \u00f7 dose, printed to one decimal), so a 30 g dose with 500 g of water reads back as about 1:16.7 and the page calls that what it is — the filter neighborhood. Six method presets set the conventions by name — espresso near 1:2, cold-brew concentrate around 1:6 (diluted before serving, the page says so), moka at 1:10, French press at 1:15, pour-over at 1:16, batch drip at 1:17 — and each lands as a note that names its nature: a convention that names the drink, not a law of extraction. The result carries the household conversions in the same breath: cups at the machine-cup 125 ml or the mug 250 ml convention, and the spoon line converts the dose at the six-gram level-tablespoon convention with the honesty printed — weigh once and the spoon stops mattering. Classification bands print beside the ratio as ranges, not verdicts: concentrate territory below 1:9, strong moka ground, the filter neighborhood from 1:14 to 1:18, and beyond that a light cup. The limits are stated where they land: a ratio below 1:3 or above 1:30 draws a units-check note rather than a number, grind size, bean freshness and water chemistry move the cup more than a gram or two of water, and every preset is a starting point your palate overrides. No storage \u2014 reload resets the brew.',
    icon: 'coffee',
    intents: [
      'coffee ratio calculator',
      'coffee to water ratio',
      'pour over ratio calculator',
      'french press ratio',
      'cold brew ratio',
      'how much coffee per cup',
      'espresso ratio',
    ],
    features: [
      'Three linked inputs — dose, water and 1:R — with the direction printed: dose \u00d7 R gives water, water \u00f7 dose gives the ratio',
      'Six method presets (espresso, cold brew, moka, French press, pour-over, drip), each named as the convention it is',
      'Classification bands printed as ranges: concentrate, strong, the filter neighborhood, light — with the numbers beside each name',
      'Cups at the 125 ml machine-cup or 250 ml mug convention, and the spoon line at six grams a level tablespoon',
      'A units-check note below 1:3 and above 1:30 instead of a number from nowhere',
      'No storage: reload clears the dose, the water and the ratio',
    ],
    howItWorks: [
      'Weigh the dose if you have a scale — type it and the ratio you brew at, or tap a method preset to fill one',
      'Read the water it wants in grams and millilitres, the cups it fills at your cup\u2019s convention, and the band the ratio lands in',
      'Brew, taste, and move the ratio a point at a time — the page\u2019s numbers are the starting point, the palate is the judge',
    ],
    deviceNote:
      'Runs entirely on this device: one multiplication or one division and a band lookup, computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the brew.',
  },
  {
    id: 'paper-sizes',
    name: 'Paper Size Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'A-series to Letter in millimetres, inches and pixels at your DPI, drawn to scale beside A4 — the halving rule and the envelope logic printed with the sizes.',
    description:
      'Paper Size Studio is the reference page behind the dropdowns: every other tool that mentions paper carries a page-size setting, and this one carries the sizes themselves. The table spans the ISO A series (A0\u2019s 841 \u00d7 1189 mm down to A8), the B series, the envelope C sizes and DL, and the North American set (Letter, Legal, Tabloid, ANSI C and D, Executive) — each row in millimetres and inches, each with a pixels line at the DPI you pick (72, 96, 150 or 300) computed as millimetres \u00f7 25.4 \u00d7 DPI and printed with its arithmetic, because the pixels a canvas or a print job needs are the number people actually came for. The drawing panel renders any size to scale beside an A4 outline, and the compare mode overlays any two at one scale with the area difference printed as a percent — A4 beside Letter shows the narrow-taller-versus-wide-shorter split the two conventions have argued about for decades, with the numbers instead of folklore. The system\u2019s own logic prints beside the table: A0 is exactly one square metre and every step down halves it, the \u221a2 aspect is what survives the halving so nothing is re-laid-out, B sits as the geometric mean between the A steps, C envelopes take the A sheet of their own number (with C4, C5, C6 and DL named for A4 at zero to three folds), and the NA set half-folds its own way — Tabloid into Letter by two folds. The honesty is the standards themselves: these are the published conventions (ISO 216 and the ANSI/ASME sheets), the arithmetic is exact to the millimetres they publish, and your printer\u2019s margins rule the day\u2019s real usable area. No storage \u2014 reload resets the DPI and the picks.',
    icon: 'printer',
    intents: [
      'paper size chart',
      'a4 size in pixels',
      'a4 vs letter size',
      'a3 paper size mm',
      'paper dimensions comparison',
      'envelope size for a4',
      'ansii paper sizes',
    ],
    features: [
      'Twenty-nine sizes across the ISO A, B and C series plus DL and the North American set, in millimetres and inches',
      'A pixels row at 72, 96, 150 or 300 DPI with the arithmetic printed — the number a canvas or print job actually needs',
      'A to-scale drawing beside an A4 outline, and a compare mode that overlays any two with the area delta in percent',
      'The system\u2019s logic printed with the sizes: A0\u2019s square metre, the \u221a2 halving, B\u2019s geometric mean, C\u2019s envelope fit with the fold count',
      'The NA family read on its own terms — Letter, Legal, Tabloid and the ANSI steps that fold into each other',
      'No storage: reload clears the DPI, the pick and the comparison',
    ],
    howItWorks: [
      'Pick the DPI you are designing for and tap a size to see it drawn against A4 — or start from the sample pair',
      'Read the millimetres, the inches and the pixels with their arithmetic; run a compare to see two sheets overlaid',
      'Take the numbers to the layout: the margins your printer enforces stay the last mile of the job',
    ],
    deviceNote:
      'Runs entirely on this device: a static dimensions table, one multiplication for the pixels and an SVG drawing, computed on pick with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the picks.',
  },
]

// The Q17 SEO layer, same fragment discipline as Q8 and Q11 through Q16 and
// the same honesty rule: every sentence here mirrors behavior the page
// actually ships.
export const Q17_SEO_TITLES: Record<string, string> = {
  'care-label': 'Laundry Symbols Decoder — read the care tag in plain language',
  'pet-age': 'Pet Age Calculator — dog and cat years by the open charts',
  'http-status': 'HTTP Status Code Explorer — 42 codes, what they say, what to check',
  'coffee-ratio': 'Coffee Brew Ratio Calculator — dose, water and 1:R linked three ways',
  'paper-sizes': 'Paper Size Studio — mm, inches and pixels at your DPI, drawn to scale',
}

export const Q17_SEO_DESCRIPTIONS: Record<string, string> = {
  'care-label':
    'Tap the pictograms off a garment tag and read them in plain language — wash, bleach, dry, iron and professional care across 24 symbols, decoded beside the standard\u2019s own numbers. Computed in this tab.',
  'pet-age':
    'Dog and cat years by the published convention charts — four size classes for dogs, months interpolated with its arithmetic printed, the chart shown openly. Computed in this tab.',
  'http-status':
    'Forty-two HTTP status codes in plain language — what each says, when real traffic hands it to you, what to check first — searchable and class-filtered. Read in this tab.',
  'coffee-ratio':
    'Dose, water and the 1:R brew ratio linked three ways, six method presets named as conventions, cups and spoons converted with their counts stated. Computed in this tab.',
  'paper-sizes':
    'ISO A, B, C and the North American set in millimetres, inches and pixels at your DPI, drawn to scale beside A4, with the halving rule printed. Computed in this tab.',
}
