import type { AppDef } from '@/lib/registry'

// Q6 codes-category growth — one reader and three generators. The reader
// decodes codes out of images in-tab (bundled jsQR for QR everywhere, the
// browser's own BarcodeDetector for the rest when it exists, availability
// stated plainly). The generators drive the installed bwip-js engine,
// lazy-loaded in-tab, with the applied options named on the page. All four
// run entirely on the device; control settings and text drafts stay in this
// browser and files never persist.

export const CODES_Q6_APPS: AppDef[] = [
  {
    id: 'barcode-reader',
    name: 'Barcode Reader',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline: 'Decode barcodes from images in this tab — QR in every browser, more when your browser ships BarcodeDetector.',
    description:
      'Barcode Reader decodes barcodes from images, entirely in this tab. QR always decodes: each image is drawn to an offscreen canvas with a 1600 px long-edge cap and its pixels are handed to the bundled jsQR engine, with an optional single 2x retry for small or soft codes. When the browser ships the native BarcodeDetector, it runs alongside jsQR to add EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Data Matrix, Aztec and PDF417 — and when it is absent, the page says plainly that QR is the only symbology it can read here. Every finding is named: symbology in words, the engine that read it, and for QR payloads a smart-parse line (URL, Wi-Fi join, vCard, email, phone, geo). Links are shown as text and never opened automatically. Nothing uploads.',
    icon: 'scan-search',
    intents: [
      'decode barcode from image',
      'scan qr code from a picture',
      'read ean-13 barcode online',
      'what does this qr code say',
      'extract barcode number from photo',
      'decode data matrix from image',
      'read aztec code from screenshot',
      'bulk barcode image reader',
    ],
    features: [
      'QR always decodes — the bundled jsQR engine runs in every browser, with a 2x upscale retry for small or soft codes',
      'Native BarcodeDetector adds EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Data Matrix, Aztec and PDF417 when the browser ships it',
      'When BarcodeDetector is missing the page says so plainly — QR keeps working, no pretending about the rest',
      'Up to 20 images per run (png, jpg, webp, bmp) with drag-drop, file picker and Ctrl+V paste',
      'Every finding is labeled with its symbology in words and the engine that read it; duplicate hits collapse to one row',
      'QR payloads are named — URL, Wi-Fi join, vCard, email, phone, geo — and links are never opened automatically',
      'A sample QR is drawn in-tab and fed through the same decode path as a dropped file',
    ],
    howItWorks: [
      'Drop up to 20 images, paste one, or generate the sample QR in-tab',
      'Codes decode one file at a time — QR via jsQR always, more via BarcodeDetector when present',
      'Read the named symbology and payload, then copy out the text you trust',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API, the bundled jsQR engine and the browser\u2019s own BarcodeDetector when present. Input is capped at 20 images per run; the decode canvas is capped at a 1600 px long edge, with one 2x retry drawn from that base.',
    accepts: ['.png', '.jpg', '.jpeg', '.webp', '.bmp'],
  },
  {
    id: 'gtin-check',
    name: 'GTIN Check',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline: 'Validate GTIN check digits stepwise and decode GS1 element strings with hand-written parsers.',
    description:
      'GTIN Check validates and decodes GS1 identifiers with two hand-written parsers, entirely in this tab. Check-digits mode runs the GS1 mod-10 rule stepwise — every digit, weight, product and running sum — for GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, with the ISBN-13 bookland note) and GTIN-14 (ITF-14), and an invalid number states the exact expected digit. GS1 string mode walks element strings the way a scanner hands them over: application identifiers named in words, dates decoded with the 51-year window rule, implied decimal points inserted, embedded GTIN and SSCC check digits re-verified, and the AI-lookahead heuristic honestly flagged where it decided a split. A bulk list checks up to 500 numbers, one per line, with family, verdict and prefix. Nothing is sent to any registry or service.',
    icon: 'barcode',
    intents: [
      'check gtin check digit',
      'validate ean-13 number',
      'gs1 application identifier decoder',
      'decode gs1 element string',
      'is my barcode number valid',
      'itf-14 check digit calculator',
      'ean-13 prefix country',
      'upc-a check digit validator',
    ],
    features: [
      'Check digits for GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13, with ISBN-13 bookland) and GTIN-14 (ITF-14)',
      'The mod-10 rule shown stepwise — every digit, weight, product and running sum, ending in (10 − sum mod 10) mod 10',
      'An invalid number states the exact expected digit: position 13 must be 7, you typed 4',
      'GS1 string decoder — AI 00/01/02, dates, lot, serial, counts, decimal-point measures (310n-399n), 400-403 and 7003',
      'Accepts | or real GS separators and the parenthesized (01)... form, and names what the AI-lookahead heuristic decided',
      'Bulk list up to 500 GTINs with family, verdict and prefix country per line',
      'Published GS1 prefix ranges, abridged — a prefix says where a number was registered, never where the item was made',
    ],
    howItWorks: [
      'Pick Check digits, GS1 string or Bulk list',
      'Type the digits or the element string — verdict, steps and decoded fields fill in live',
      'Fix the number, or copy the decoded fields out',
    ],
    deviceNote:
      'Runs entirely on this device — the mod-10 arithmetic and the GS1 string parser are hand-written JavaScript on the page. No registry lookup happens anywhere, so prefix labels come from an abridged published table carried in the file.',
    accepts: [],
  },
  {
    id: 'datamatrix',
    name: 'DataMatrix Studio',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline: 'Draw Data Matrix symbols in-tab with bwip-js — scale, colors, rectangular shapes and ^FNC1 parsing.',
    description:
      'DataMatrix Studio draws Data Matrix symbols in this tab with the installed bwip-js engine, lazy-loaded on first render so it never touches the server. The content renders live onto a canvas (150 ms debounce) with a scale slider from 2 to 10 px per module, foreground and background color pickers, a fixed 4-module quiet zone, a rectangular-shape preset passed as bwip\u2019s format rectangle, and ^FNC1 parsing for GS1-style strings. A WCAG-style contrast check warns below 3:1 — in words, not just color. Exports are honest: PNG at 1x-8x and true vector SVG via bwip-js\u2019 own toSVG, and when the data is too big for the symbology the engine\u2019s error message is surfaced verbatim. Nothing uploads.',
    icon: 'qr',
    intents: [
      'generate data matrix code',
      'data matrix generator online',
      'create datamatrix png',
      'rectangular data matrix',
      'gs1 data matrix generator',
      'data matrix svg export',
      'datamatrix from serial number',
      'make a data matrix label',
    ],
    features: [
      'bwip-js datamatrix engine, lazy-loaded in-tab and rendered to canvas as you type (150 ms debounce)',
      'Scale 2-10 px per module, foreground and background color pickers, fixed 4-module quiet zone',
      'Rectangular symbol preset — passes bwip format rectangle and the engine constrains the shape',
      '^FNC1 parsing (parsefnc) for GS1-style payloads like ^FNC101...^FNC10...',
      'Content presets: plain text, URL, Wi-Fi join with proper escaping, vCard snippet',
      'WCAG-style contrast warning below 3:1 — words, never color alone',
      'PNG export at 1x-8x and true vector SVG via bwip-js toSVG; oversized data surfaces the engine error verbatim',
    ],
    howItWorks: [
      'Type or paste the content, or start from a preset',
      'Tune scale, colors, shape and ^FNC1 parsing — the canvas updates live',
      'Export PNG at 1x-8x or vector SVG',
    ],
    deviceNote:
      'Renders entirely in this tab with the bundled bwip-js engine, loaded on first symbol. Oversized payloads are refused by the engine with its real message; the quiet zone is a fixed 4 modules because scanners need it.',
    accepts: [],
  },
  {
    id: 'aztec',
    name: 'Aztec Studio',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline: 'Draw Aztec codes in-tab with bwip-js — error correction and layer control, honestly labeled.',
    description:
      'Aztec Studio draws Aztec codes in this tab with the installed bwip-js engine, lazy-loaded on first render so it never touches the server. The content renders live onto a canvas (150 ms debounce) with an error-correction slider from 10 to 90 percent (bwip eclevel) and a layer menu — auto (bwip layers -1), compact 1-4 or full-range 1-32 — plus foreground and background color pickers and the same 3:1 contrast warning as the other 2D tools. A line under the controls names exactly what was passed to the engine, and a fixed 4-module quiet zone keeps the symbol scannable. Exports: PNG at 1x-8x and true vector SVG via bwip-js\u2019 own toSVG; forced layers that cannot fit the data are refused with the engine\u2019s real message. Nothing uploads.',
    icon: 'layers',
    intents: [
      'generate aztec code',
      'aztec barcode generator',
      'create aztec code online',
      'aztec code with error correction',
      'aztec compact vs full range',
      'aztec code png download',
      'boarding pass aztec code',
      'aztec barcode svg',
    ],
    features: [
      'bwip-js azteccode engine, lazy-loaded in-tab and rendered to canvas as you type (150 ms debounce)',
      'Error correction slider 10-90% (bwip eclevel), default 33%',
      'Layer menu: auto (bwip layers -1), compact 1-4 or full-range 1-32 — the applied option line says exactly what was passed',
      'Content presets: plain text, URL, boarding-pass-style text, Wi-Fi join with proper escaping',
      'Foreground and background color pickers with a WCAG-style contrast warning below 3:1',
      'PNG export at 1x-8x and true vector SVG via bwip-js toSVG',
      'Engine errors surface verbatim — forced layers that cannot fit the data are refused, not silently changed',
    ],
    howItWorks: [
      'Type or paste the content, or start from a preset',
      'Set error correction and the layer family — the option line shows what is passed',
      'Export PNG at 1x-8x or vector SVG',
    ],
    deviceNote:
      'Renders entirely in this tab with the bundled bwip-js engine, loaded on first symbol. Forced layer counts and oversized payloads are refused by the engine with its real message; the quiet zone is a fixed 4 modules.',
    accepts: [],
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const CODES_Q6_SEO_TITLES: Record<string, string> = {
  'barcode-reader': 'Barcode Reader — Decode Barcodes From Images In-Tab',
  'gtin-check': 'GTIN Check — Validate Check Digits And Decode GS1',
  datamatrix: 'DataMatrix Studio — Generate Data Matrix Codes',
  aztec: 'Aztec Studio — Generate Aztec Codes In-Browser',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const CODES_Q6_SEO_DESCRIPTIONS: Record<string, string> = {
  'barcode-reader':
    'Read QR and other barcodes out of images in this tab — jsQR for QR everywhere, native BarcodeDetector when the browser ships one. Nothing uploads.',
  'gtin-check':
    'Check GTIN-8/12/13/14 check digits stepwise and decode GS1 element strings with a hand-written parser — prefix hints included. Runs on your device.',
  datamatrix:
    'Generate Data Matrix codes in-tab with the bwip-js engine — scale, colors, rectangular shapes and GS1 ^FNC1 parsing, exported as PNG or vector SVG.',
  aztec:
    'Generate Aztec codes in-tab with the bwip-js engine — error correction 10-90%, auto, compact or forced layers, exported as PNG or vector SVG.',
}
