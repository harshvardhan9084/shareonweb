import type { AppDef } from '@/lib/registry'

// Q8 — the thin shelves again: the codes shelf grows its 1D label family
// (Code 39, ITF-14, UPC-A — each its own symbology with its own check-digit
// discipline, the way DataMatrix and Aztec joined QR) and the business shelf
// fills two paperwork gaps and one planning gap (Receipt Generator closes the
// invoice loop with a proof of payment, Purchase Order Generator opens the
// quotation-to-invoice chain, Break-even Calculator is the forward math the
// Profit & Loss statement never answers). All six are instant and none of
// them uploads anything: the three code studios draw with the already-bundled
// bwip-js engine and persist control choices only (never the encoded
// content), the two paperwork generators autosave a document draft in this
// browser the way Invoice Studio does, and the break-even math keeps no key
// at all. Check-digit math for ITF-14 and UPC-A was verified against the
// engine itself (13 digits in, engine accepts; 14 digits in, engine verifies)
// before the copy was written.

export const Q8_APPS: AppDef[] = [
  {
    id: 'code39',
    name: 'Code 39 Studio',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline:
      'The classic asset-tag and library barcode — any label in the 43-character alphabet, drawn as crisp SVG or print-safe PNG.',
    description:
      'Code 39 Studio draws the most widely used "everything else" barcode: the symbology behind asset tags, library cards, name badges, warehouse shelves and inventory slips — anywhere a plain 1D scanner has to read a short label it was never going to read off a QR. The alphabet is the standard 43 characters (digits, capital letters, space and the symbols - . $ / + %), and the validator enforces it with words: an invalid character is named with its position before the engine ever runs, and lowercase input is told it needs capitals rather than silently rejected. Bars render in this tab with the bundled bwip-js engine into a live preview, with module scale, bar height, the human-readable text line, ink and background colors — and a fixed quiet zone, because a Code 39 without white margins does not scan reliably. SVG export is true vector for print-perfect labels; PNG exports at up to 8× for screens and documents. Full-ASCII mode (escaped lowercase and control characters) is deliberately not offered: it needs a reader configured to decode the escape pairs, and a code that only scans sometimes is worse than no code.',
    icon: 'barcode',
    intents: [
      'code 39 barcode',
      'code39 generator',
      'asset tag barcode',
      'library barcode generator',
      'inventory barcode maker',
      'make a code 39 barcode',
    ],
    features: [
      'The standard 43-character alphabet, enforced with the invalid character and its position named',
      'Module scale, bar height, the human-readable text line and ink/background colors',
      'A fixed quiet zone — the white margin scanners need to find the bars at all',
      'SVG export (true vector) and PNG export up to 8×, both drawn in this tab',
      'The engine\u2019s own alphabet rule quoted verbatim when something still slips past the validator',
      'Nothing uploaded — the bars are drawn by the bundled bwip-js engine on this device',
    ],
    howItWorks: [
      'Type the label — capitals, digits, space and - . $ / + % are the alphabet',
      'Set the bar height, scale and colors; the preview redraws as you type',
      'Export the SVG for print or the PNG for screens and documents',
    ],
    deviceNote:
      'Runs entirely on this device — the bars are drawn in this tab by the bundled bwip-js engine. Your style choices persist in this browser (sow-code39-settings-v1); the label you type is not stored and never leaves the tab.',
  },
  {
    id: 'itf14',
    name: 'ITF-14 Carton Code',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline:
      'The shipping-carton barcode with its bearer bars — 13 digits in, the check digit computed or verified, the GTIN-14 explained.',
    description:
      'ITF-14 Carton Code draws the barcode printed on shipping cases and distribution cartons — the one the warehouse scanner reads instead of opening the box. Type the 13-digit GS1 item reference and the tool computes the check digit, shows the complete 14-digit GTIN-14 it will print, and breaks the code into its parts: indicator digit, item reference, check digit — with the indicator explained (0 for a regular distribution carton; higher digits for aggregated levels). Type all 14 digits instead and the tool verifies yours, naming the digit it expected when the check fails. The bearer bars are not an option: the engine draws the protective horizontal bars the ITF-14 standard requires, because carton codes get scanned at angles and edges no shelf label meets. Pair it with [GTIN Check](/gtin-check) when the job is validating a number you already have. Rendered in this tab by the bundled bwip-js engine, exported as vector SVG or PNG.',
    icon: 'barcode',
    intents: [
      'itf 14 barcode',
      'itf14 generator',
      'carton code generator',
      'shipping carton barcode',
      'gtin 14 barcode',
      'case code barcode',
    ],
    features: [
      '13 digits in: the check digit is computed and the full GTIN-14 shown before printing',
      '14 digits in: the check digit is verified, and a failure names the expected digit',
      'The code broken into indicator digit + item reference + check digit, with what the indicator means',
      'Bearer bars drawn by the standard — the protective bars carton scanning depends on',
      'SVG and PNG exports from the bundled bwip-js engine, quiet zone included',
      'Verified against the engine itself: the tool\u2019s check-digit math is the engine\u2019s math',
    ],
    howItWorks: [
      'Type the 13-digit item reference — or all 14 digits to verify a code you already have',
      'Read the computed check digit and the indicator-digit breakdown beside the preview',
      'Export the SVG or PNG at the size your carton label needs',
    ],
    deviceNote:
      'Runs entirely on this device — the symbol is drawn in this tab by the bundled bwip-js engine. Your style choices persist in this browser (sow-itf14-settings-v1); the digits you type are not stored and never leave the tab.',
  },
  {
    id: 'upc',
    name: 'UPC-A Studio',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    tagline:
      'The 12-digit North American retail code — check digit computed or verified, the number-system character explained, print-safe exports.',
    description:
      'UPC-A Studio draws the 12-digit code North American retail scans at every checkout — the standard [Barcode Studio](/barcode) covers for EAN-13\u2019s part of the world. Type the 11-digit company-and-item reference and the tool computes the check digit and shows the full 12-digit result; type all 12 and it verifies yours, naming the digit it expected when the check disagrees. The number-system character is explained rather than left mysterious: 0, 6 and 7 for regular products, 2 for random-weight items, 3 for pharmaceuticals, 4 for in-store use, 5 for coupons — and the code\u2019s guard bars (the longer marks at each end and the center) are drawn exactly as the standard prescribes, because scanners read the code through them. Bars render in this tab with the bundled bwip-js engine into a live preview with scale, height, the human-readable digits, colors and a fixed quiet zone; SVG export is true vector, PNG goes up to 8×.',
    icon: 'barcode',
    intents: [
      'upc a barcode',
      'upc code generator',
      'upc-a generator',
      'north american retail barcode',
      '12 digit barcode',
      'upc check digit calculator',
    ],
    features: [
      '11 digits in: the check digit is computed and the full 12-digit code shown',
      '12 digits in: the check digit is verified, and a failure names the expected digit',
      'The number-system character explained: 0/6/7 regular, 2 random-weight, 3 pharmaceuticals, 4 in-store, 5 coupons',
      'Guard bars drawn exactly as the standard places them — the marks scanners read through',
      'Scale, height, readable digits and colors, with the quiet zone fixed for reliable scans',
      'SVG (true vector) and PNG exports, drawn in this tab by the bundled bwip-js engine',
    ],
    howItWorks: [
      'Type the 11-digit company prefix plus item reference — or all 12 digits to verify',
      'Read the computed check digit and the number-system note beside the preview',
      'Export the SVG or PNG at the size your packaging needs',
    ],
    deviceNote:
      'Runs entirely on this device — the bars are drawn in this tab by the bundled bwip-js engine. Your style choices persist in this browser (sow-upc-settings-v1); the digits you type are not stored and never leave the tab.',
  },
  {
    id: 'receipt',
    name: 'Receipt Generator',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'A proof of payment in one tab — amount, method, receipt number and a printable sheet, with a rent-receipt template one click away.',
    description:
      'Receipt Generator prints the document the invoice never prints: proof that money changed hands. An invoice asks for payment; this confirms it — the paper a tenant keeps for the landlord, a client keeps for their books, a customer keeps for their records. Fill in the receipt number, the date, who paid, the amount with the currency selector, how it was paid (Cash, UPI, bank transfer, card or your own wording), what it was a payment toward, and any notes. The document title is editable — Payment Receipt by default, one click to the Rent Receipt template, which fills a realistic tenancy example you overwrite — and the sheet prints exactly what you see: a numbered, dated, signed-at-the-bottom receipt. The math is trivial and that is the point: nothing is computed on a server, nothing is stored anywhere but a draft in this browser (the same autosave pattern as [Invoice Studio](/invoice), key sow-receipt-v1) so an accidental reload never costs you the receipt. Print → Save as PDF in your own browser dialog finishes the job with no upload anywhere.',
    icon: 'receipt',
    intents: [
      'receipt maker',
      'payment receipt format',
      'rent receipt generator',
      'proof of payment',
      'money received receipt',
      'make a receipt online',
    ],
    features: [
      'Receipt number, date, payer, amount, payment method and purpose — the proof-of-payment set',
      'Editable document title: Payment Receipt, Rent Receipt, or anything you type',
      'A rent-receipt template one click away, filled with a tenancy example to overwrite',
      'Currency selector with the same symbol placement rules as the invoice',
      'Live printable sheet — Print doubles as Save as PDF from your own browser dialog',
      'Draft autosaves in this browser (sow-receipt-v1); Clear all wipes it and restores the sample',
    ],
    howItWorks: [
      'Fill the details — or load the rent-receipt template and overwrite its example',
      'Check the live sheet: the title, the numbered amount line and the payment method print as shown',
      'Print or Save as PDF from the browser dialog — nothing is uploaded anywhere',
    ],
    deviceNote:
      'Composed and printed entirely in this tab. A draft of the receipt autosaves in this browser (sow-receipt-v1) so a reload never loses your work; Clear all wipes that stored draft. Nothing is sent anywhere.',
  },
  {
    id: 'purchase-order',
    name: 'Purchase Order Generator',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'The document that starts the chain — line items with units, a separate deliver-to address, terms; the paper your vendor works from.',
    description:
      'Purchase Order Generator writes the paper that sits between the quote and the bill: the [Quotation Generator](/quotation) answers "what will this cost", the invoice asks for the money, and the purchase order is what you send a vendor so both of you know what was ordered, where it goes and on what terms. It carries the fields that make a PO a PO: a PO number and issue date, an expected-delivery date, the vendor block, the buyer block, and a deliver-to address kept separate from the buyer — because the goods usually go where the paperwork does not. Line items add a unit column (pcs, kg, hrs, box, or your own word) next to quantity and rate, with subtotal, tax on the base, shipping and the total computed as you type and the breakdown shown on screen the way [Invoice Studio](/invoice) shows it. The live sheet prints clean: numbered, dated, itemized, addressed to the delivery point, terms at the bottom. The draft autosaves in this browser (sow-po-v1) so a half-finished PO survives a reload; nothing is uploaded, and Print → Save as PDF comes from your own browser.',
    icon: 'clipboard-list',
    intents: [
      'purchase order',
      'po generator',
      'purchase order format',
      'po template',
      'vendor order form',
      'make a purchase order',
    ],
    features: [
      'PO number, issue date and an expected-delivery date — the vendor works to it',
      'A deliver-to address kept separate from the buyer block, because goods and paperwork part ways',
      'Line items with a unit column: pcs, kg, hrs, box or your own wording',
      'Tax on the post-line base, shipping on top, the full math breakdown shown on screen',
      'Live printable sheet — Print doubles as Save as PDF from the browser dialog',
      'Draft autosaves in this browser (sow-po-v1); Clear all wipes it and restores the sample',
    ],
    howItWorks: [
      'Fill the PO number, dates, vendor, buyer and the deliver-to address',
      'List the items with quantities, units and rates; the totals compute as you type',
      'Print or Save as PDF — the sheet your vendor receives is exactly the sheet you see',
    ],
    deviceNote:
      'Composed and printed entirely in this tab. A draft of the purchase order autosaves in this browser (sow-po-v1) so a reload never loses your work; Clear all wipes that stored draft. Nothing is sent anywhere.',
  },
  {
    id: 'break-even',
    name: 'Break-even Calculator',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'The units where losses stop — contribution margin, the break-even point, margin of safety and the crossover chart.',
    description:
      'Break-even Calculator answers the question a profit-and-loss statement cannot: how many units before the losses stop. The [Profit & Loss Calculator](/profit-loss-calculator) scores what already happened; this one plans what has not happened yet. Three inputs — fixed costs, price per unit, variable cost per unit — produce the contribution margin each unit earns toward fixed costs, the break-even point in units and in revenue, and, with an expected-sales figure added, the projected profit and the margin of safety: how far sales can fall before the profit does. The number is stated honestly in whole units — a fractional break-even means the honest answer is the next unit up, because nobody sells two-thirds of a chair — and if the variable cost meets or passes the price, the page says plainly that no break-even exists and every extra unit digs deeper. A crossover chart draws the fixed-cost line, the total-cost line and the revenue line meeting at the break-even point, and a table walks 50%, 100% and 150% of the point so you can see the loss narrow, vanish and flip. The assumptions are on the page: linear pricing, one product, no capacity limits — a first map, not a forecast.',
    icon: 'chart-column',
    intents: [
      'break even calculator',
      'break even point',
      'how many units to break even',
      'contribution margin calculator',
      'fixed costs break even',
      'margin of safety calculator',
    ],
    features: [
      'Contribution margin per unit — what each sale actually contributes toward fixed costs',
      'Break-even in units (rounded up honestly) and in revenue',
      'Profit at expected sales and the margin of safety: how far sales can fall before profit does',
      'The impossible case said plainly: variable cost ≥ price means no break-even exists',
      'A crossover chart of fixed cost, total cost and revenue meeting at the break-even point',
      'A 50% / 100% / 150% table so you watch the loss narrow, vanish and flip to profit',
    ],
    howItWorks: [
      'Enter fixed costs, the price per unit and the variable cost per unit',
      'Read the margin, the break-even units and revenue — and the honesty note if none exists',
      'Add expected sales for projected profit and the margin of safety, then read the chart',
    ],
    deviceNote:
      'Runs entirely on this device — the math is division and multiplication computed in this tab as you type. Nothing is stored or sent: there is no localStorage key, and reload resets the fields.',
  },
]

// Hand-tuned SEO copy for the batch, kept beside the tools it describes the
// way the Q6 fragments do it: honest, specific, and inside the 70-character
// title seatbelt with the " · ShareOnWeb" suffix applied downstream.

export const Q8_SEO_TITLES: Record<string, string> = {
  code39: 'Code 39 Studio — Asset Tag Barcodes In-Browser',
  itf14: 'ITF-14 Carton Codes — Check Digit Done Right',
  upc: 'UPC-A Studio — 12-Digit Retail Barcodes',
  receipt: 'Receipt Generator — Payment & Rent Receipts',
  'purchase-order': 'Purchase Order Generator — Print A Clean PO',
  'break-even': 'Break-even Calculator — Units Where Profit Starts',
}

export const Q8_SEO_DESCRIPTIONS: Record<string, string> = {
  code39:
    'Draw the classic asset-tag and library barcode in your browser — the 43-character alphabet enforced, SVG and PNG exports, nothing uploaded.',
  itf14:
    'The shipping-carton barcode: type 13 digits, get the computed check digit and the full GTIN-14 — bearer bars drawn, carton-ready SVG or PNG.',
  upc: 'The North American retail code: 11 digits in, check digit computed or verified, the number-system character explained. SVG and PNG, on your device.',
  receipt:
    'A printable proof of payment — amount, method, receipt number, a rent-receipt template one click away. Autosaves a draft in this browser only.',
  'purchase-order':
    'The paper your vendor works from: PO number, delivery date, a deliver-to address, unitized line items and the math shown. Print or Save as PDF.',
  'break-even':
    'How many units before the losses stop — contribution margin, break-even point, margin of safety and the crossover chart. Computed in your tab.',
}
