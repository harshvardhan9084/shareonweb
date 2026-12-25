import type { AppDef } from '@/lib/registry'

// Q27 — the everyday five. The owner's directive this round: the catalog had
// drifted rare-usage while the internet's most-typed jobs went unanswered, so
// the pick is the everyday set, dedup-checked against the full catalog with
// the neighbors named: a currency converter (the converters shelf has waited
// since Q12, when a rate feed lost to the no-network gate; the owner has
// since relaxed that gate for jobs that earn their stop, and this is the
// first non-AI rates endpoint, cached six hours, storing nothing), an income
// tax calculator answering new-versus-old on the same numbers (the money
// shelf kept GST, SIP and loans; nothing computed the form-season question),
// the calorie and macro math beside BMI and the heart zones (formulas
// printed, never trusted), the passport photo sheet at true millimeters (the
// images shelf edits photos; nothing produced the ID-print sheet), and Word
// to PDF (the PDF shelf ends where the .docx begins; mammoth was already in
// the repo). All five are instant and none keeps a localStorage key: reload
// resets every panel, which for these jobs is the honest default.

export const Q27_APPS: AppDef[] = [
  {
    id: 'currency',
    name: 'Currency Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    serverAssisted: true,
    serverNote:
      'The amounts you convert never leave this tab. The one server stop is ShareOnWeb\u2019s rates endpoint, which fetches the day\u2019s reference rates once, caches them for six hours, and stores no amount, no pair, no log.',
    tagline:
      'Convert any amount between the world\u2019s currencies at the day\u2019s reference rates, with the cross-rate math printed beside the result.',
    description:
      'Currency Converter fills the oldest hole on the converters shelf: the Q12 pass wanted one and refused it, because a rate needs a feed and the site\u2019s gate was no network at all. The gate has since been relaxed for jobs that earn their stop, and this is the first: the tool fetches the day\u2019s reference rates (160+ currencies, published as units per US dollar) through ShareOnWeb\u2019s own rates endpoint, which caches the feed for six hours and stores nothing about your use of it. Type an amount, pick two currencies, and the result prints beside the math that produced it: the cross rate through the USD base, the inverse rate, and the date of the feed, so staleness is a fact you read rather than a surprise you trust. When the feed does not answer, the tool refuses to invent a rate: it switches to a manual mode where you type the rate yourself and the arithmetic runs identically on your number. Popular pairs sit one click away, the copy button carries the full conversion, and every refusal names its reason. No amount, no pair, no log: the one server stop is the rates fetch, shared by everyone who opens the tool today.',
    icon: 'banknote',
    intents: [
      'currency converter',
      'usd to inr',
      'inr to usd',
      'exchange rate today',
      'eur to usd',
      'aed to inr',
      'currency conversion online',
      'live exchange rates',
    ],
    features: [
      '160+ currencies at the day\u2019s reference rates, cached six hours on ShareOnWeb\u2019s server, the fetch date printed beside every result',
      'Cross rates computed honestly through the USD base, with the division printed so the math is checkable',
      'Manual-rate fallback when the feed is down: your own rate drives the same arithmetic, labeled as manual',
      'Popular pairs one click away: USD to INR, EUR to USD, GBP to INR, AED to INR, JPY to USD, AUD to INR',
      'Amounts parsed with the reasons named: blank waits, letters are refused, two decimal points are refused',
      'One copy button carrying the full conversion; no account, no storage, no log',
    ],
    howItWorks: [
      'Type the amount and pick the two currencies; the result updates as you go',
      'Read the rate line, its inverse and the feed date before you trust the number',
      'Feed down? Type your own rate and the same math runs on it, labeled manual',
    ],
    deviceNote:
      'The conversion math runs in this tab. The one server stop is ShareOnWeb\u2019s rates endpoint fetching the day\u2019s reference rates once for everyone, cached six hours; nothing about your amounts or pairs is sent or kept. If the feed fails, manual mode works with zero network.',
  },
  {
    id: 'income-tax',
    name: 'Income Tax Calculator',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'The new and the old regime computed on the same numbers, slabs printed line by line, deductions capped honestly, the cheaper one declared with its savings.',
    description:
      'Income Tax Calculator answers the question every form season raises: new regime or old, and by how much. Both regimes compute on the same inputs under the published FY 2025-26 (AY 2026-27) rules. The new regime carries its seven slabs from 0 to 30 percent, the 75,000 rupee standard deduction for salaries, the 87A rebate up to 12 lakh with the marginal relief that softens the cliff just above it, and surcharge tiers to 25 percent. The old regime carries the age-aware basic exemption (2.5, 3 or 5 lakh), the 50,000 deduction, the Chapter VI-A set (80C, 80D, NPS 80CCD(1B), home-loan interest under 24(b), the three-way HRA minimum), the 5 lakh rebate and surcharge tiers to 37 percent. Every cap is applied and stated (\u201CCapped at X, you entered Y\u201D), never silent; the surcharge gets its own marginal-relief arithmetic when income crosses a threshold; 4 percent cess lands last. The verdict card names the cheaper regime, the savings figure and the reason, and two slab tables print the tax charged inside every band for your income, so the arithmetic is auditable rather than trusted. It is arithmetic, not advice: a CA confirms what this tab estimates.',
    icon: 'receipt-indian-rupee',
    intents: [
      'income tax calculator',
      'new regime vs old regime',
      'tax slab fy 2025-26',
      '87a rebate calculator',
      'hra exemption calculator',
      'income tax india ay 2026-27',
      'surcharge marginal relief calculator',
    ],
    features: [
      'Both regimes on the same inputs, the verdict declaring the cheaper one with the exact savings',
      'Slab tables for each regime showing the tax charged inside every band for this income',
      'Deduction caps applied and stated in amber when breached, never silently clipped',
      'The 87A rebate with marginal relief at 12 lakh, and surcharge marginal relief at every threshold crossed',
      'HRA computed as the statutory three-way minimum, disabled with a stated reason when not salaried',
      'Nothing stored: reload resets the panel, the numbers belong to this sitting',
    ],
    howItWorks: [
      'Type your gross income and mark salaried or not',
      'Fill the deductions you actually have; caps are stated when they bite',
      'Read both regime cards and the verdict, then check the slab tables line by line',
    ],
    deviceNote:
      'All slab, rebate, surcharge and cess arithmetic runs in this tab with no network and no storage. The rules are the published FY 2025-26 ones for individual residents; confirm filings with the department or a CA.',
  },
  {
    id: 'calorie',
    name: 'Calorie & Macro Calculator',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'BMR on Mifflin-St Jeor, TDEE by activity, a target by goal, macros by split, and every equation printed with your own numbers in it.',
    description:
      'Calorie & Macro Calculator computes the three numbers every intake conversation starts from, and keeps the formulas where they can be checked. BMR comes from Mifflin-St Jeor, the equation the evidence reviews still back for the general population: 10 times weight in kilograms, plus 6.25 times height in centimeters, minus 5 times age, plus 5 for men and minus 161 for women. TDEE multiplies it by one of five activity factors from 1.2 to 1.9, each with a plain-language note about what it assumes. The target adds the goal delta (maintain, mild or full loss and gain at 250 and 500 kcal), and the macro table splits the target into carbs, protein and fat at 4 and 9 kcal per gram under a preset or your own split, normalized with the scaling stated. Metric and imperial inputs convert on switch, BMI prints with its WHO band and the healthy weight range for your height, and a target below 1200 or 1500 kcal earns an amber warning rather than a silent pass. These are estimates from published equations, not medical advice; the page says so where the numbers are.',
    icon: 'flame',
    intents: [
      'calorie calculator',
      'tdee calculator',
      'bmr calculator',
      'macro calculator',
      'maintenance calories',
      'calorie deficit calculator',
      'mifflin st jeor calculator',
    ],
    features: [
      'BMR by Mifflin-St Jeor with the substituted formula printed beside the figure',
      'Five activity factors and five goal deltas, each printed with its number',
      'Macro grams at 4 and 9 kcal per gram under Balanced, Protein-forward, Lower-carb or your own normalized split',
      'Metric and imperial inputs that convert on switch and validate with the ranges named',
      'BMI with the WHO band and the healthy weight range for your height, in your units',
      'The low-target floor warned in amber, never crossed silently; nothing stored',
    ],
    howItWorks: [
      'Pick sex, units, age, height and weight; refusals name the range',
      'Choose the activity note that matches your week and the goal you mean to run',
      'Read BMR, TDEE, target and the macro grams, each beside its equation',
    ],
    deviceNote:
      'Pure arithmetic in this tab on published equations: no network, no storage, reload resets the panel. Estimates, not medical advice; a doctor or dietitian plans real intakes.',
  },
  {
    id: 'passport-photo',
    name: 'Passport Photo Sheet',
    category: 'images',
    status: 'live',
    kind: 'instant',
    accepts: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'],
    tagline:
      'Crop a photo to true-millimeter ID sizes, check the print resolution honestly, and print a cut-out sheet of copies at 300 or 600 dpi.',
    description:
      'Passport Photo Sheet does the one photo job every application form demands: the right millimeters, enough resolution, and a sheet of copies you can cut with scissors. Pick a size (35 by 45 for India and Schengen, 51 by 51 for the US visa, 25 by 35 stamp, or a custom pair), and the crop frame locks to that aspect over your photo with the head-position guides drawn on. The honesty is in the numbers: the tool computes the pixels your millimeters need at 300 or 600 dpi and names the shortfall when your crop falls short (\u201Cthis crop is 380 x 490 px; printing at 300 dpi wants 413 x 531; the print will be soft\u201D), and a corner-brightness read hints when the background runs dark against what agencies usually want. Output goes two ways: a single JPEG at exactly the needed pixels, or the print sheet (A4 portrait, A4 landscape or 10 by 15 cm) computing how many copies fit with cut guides, printed through your browser\u2019s own engine or saved as a PNG. Everything is canvas math in this tab; the photo is never uploaded.',
    icon: 'id-card',
    intents: [
      'passport photo maker',
      'passport size photo print sheet',
      '35x45 photo crop',
      'us visa photo 51x51',
      'id photo sheet printer',
      'passport photo resize online',
      'photo for application form',
    ],
    features: [
      'Size presets at true millimeters: 35 x 45, 51 x 51, 25 x 35 and custom from 20 to 80 mm',
      'Aspect-locked crop with head guides, keyboard-moveable, pointer-draggable, wheel-zoomable',
      'The DPI check stated in exact pixels, the soft-print shortfall named, never hidden',
      'A background-lightness hint from the crop corners against what agencies usually expect',
      'A print sheet computing how many copies fit, with cut guides, on A4 or 10 by 15 cm',
      'Photo and sheet export in-tab: JPEG and PNG, nothing uploaded, nothing stored',
    ],
    howItWorks: [
      'Drop a photo and pick the millimeter size the form asks for',
      'Fit the head inside the guides; read the resolution line before you trust the print',
      'Download the photo, or print the sheet and cut along the guides',
    ],
    deviceNote:
      'All cropping, checking and sheet drawing is canvas math in this tab: no upload, no storage, closing the tab forgets the picture. The print path uses your browser\u2019s engine, so nothing reaches a server.',
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    category: 'pdf',
    status: 'live',
    kind: 'instant',
    accepts: ['.docx'],
    tagline:
      'Convert a .docx in this tab and print it to PDF through your browser\u2019s own engine; the document is never uploaded.',
    description:
      'Word to PDF completes the PDF shelf at the front door: the document that starts as a .docx and has to land as a PDF, without a converter site reading it. The file is read in your tab, converted to clean HTML by mammoth (headings, paragraphs, bold and italics, lists, tables, embedded images, hyperlinks), laid out on A4 pages with 20 by 18 mm margins, and handed to your browser\u2019s own print engine, where Save as PDF finishes the job. The honesty card sits before the upload zone and lists both directions: what converts and what does not (multi-column layouts, headers and footers, text boxes, comments, tracked changes, the document\u2019s exact fonts; your browser supplies the fonts). Script tags and event-handler attributes are stripped from the conversion and the removal is counted, word and character and image and table counts print under the preview, the legacy .doc binary is refused with the save-as-.docx instruction, 50 MB is the cap, and a self-contained HTML download is the honest plan B when print is not wanted. The whole job is local: no upload, no storage, and closing the tab forgets the document.',
    icon: 'file-output',
    intents: [
      'word to pdf',
      'docx to pdf',
      'doc to pdf converter',
      'convert word to pdf free',
      'docx converter online',
      'word document to pdf without upload',
    ],
    features: [
      'Headings, paragraphs, bold and italics, lists, tables, images and links convert in-tab by mammoth',
      'PDF through your browser\u2019s print engine on A4 with 20 by 18 mm margins; Save as PDF finishes it',
      'The honesty card lists what converts and what does not, before any file is chosen',
      'Script and event-handler attributes stripped from the conversion, the removal counted',
      'Word, character, image, table and link counts printed under the preview',
      'Legacy .doc refused with the instruction; 50 MB cap; a self-contained HTML download as plan B',
    ],
    howItWorks: [
      'Drop a .docx; the preview renders as the conversion completes',
      'Check the counts and the preview against what you expected',
      'Print to PDF and choose Save as PDF, or take the HTML download',
    ],
    deviceNote:
      'The document is read and rendered entirely in this tab; the PDF comes from your browser\u2019s print engine. No upload, no storage; closing the tab forgets the document.',
  },
]

// The Q27 SEO layer, same fragment discipline as Q12 through Q26 and the same
// honesty rule: every sentence here mirrors behavior the page actually ships.
export const Q27_SEO_TITLES: Record<string, string> = {
  currency: 'Currency Converter \u2014 live rates for 160+ currencies',
  'income-tax': 'Income Tax Calculator \u2014 new vs old regime, FY 2025-26',
  calorie: 'Calorie Calculator \u2014 BMR, TDEE and macros, formulas shown',
  'passport-photo': 'Passport Photo Sheet \u2014 crop to 35x45 mm and print copies',
  'word-to-pdf': 'Word to PDF \u2014 convert .docx in your browser, free',
}

export const Q27_SEO_DESCRIPTIONS: Record<string, string> = {
  currency:
    'Convert between 160+ currencies at the day\u2019s reference rates: cross-rate math printed, feed date shown, manual-rate fallback when the feed is down. One cached server stop; amounts never leave the tab.',
  'income-tax':
    'New and old regime computed on the same numbers under the FY 2025-26 rules: slab tables, capped deductions, the 87A rebate, surcharge relief, cess, and the cheaper regime declared with its savings. In-tab arithmetic.',
  calorie:
    'BMR by Mifflin-St Jeor, TDEE by activity, target by goal, macros by split, BMI with the WHO band. Every equation printed with your numbers in it. Estimates in this tab, not medical advice.',
  'passport-photo':
    'Crop a photo to 35x45, 51x51 or custom millimeters with head guides and an honest DPI check, then print a cut-out sheet on A4 or 10x15. Canvas math in your tab; nothing uploaded.',
  'word-to-pdf':
    'Convert a .docx in this tab by mammoth and print to PDF through your browser\u2019s own engine on A4. What converts and what does not is stated up front; nothing is uploaded or stored.',
}
