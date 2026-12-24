import type { AppDef } from '@/lib/registry'

// Q25's fifth tool: the label sheet studio. The round checked the full
// catalog before anything was written, and the put-codes-on-sheets job came
// back unclaimed. The neighbors were checked and named: QR Studio makes one
// code at a time, Barcode Studio makes one barcode, Sticker Sheet composes
// image stickers — nothing composed captions and codes onto print sheets for
// bins and shelves, so the job was free and the tool moved in.

export const Q25_LABEL_SHEET_APPS: AppDef[] = [
  {
    id: 'label-sheet',
    name: 'Label Sheet Studio',
    category: 'codes',
    status: 'live',
    kind: 'instant',
    icon: 'tags',
    tagline:
      'Compose QR and Code128 labels onto print sheets \u2014 three fixed grids, codes embedded as inline SVG, and empty cells left honestly empty.',
    description:
      'Label Sheet Studio puts captions and codes onto print sheets, in one tab. The header carries the sheet title (\u201Cthe pantry shelves\u201D) and an optional footer contact carried onto the last page of the export and printout. Up to 120 label rows, each a big line (line 1), an optional small line (line 2, shown by its own toggle), and an optional code \u2014 QR or Code 128, encoding line 1 exactly as typed. Code generation rides the installed libraries through dynamic imports and produces inline SVG strings, cached in component state keyed by label id, text and kind and regenerated from the text \u2014 never stored, so the saved file stays small and the codes always match what is written. The amber flags are counted, never blocked: a code toggle on with an empty line 1 raises \u201Cnothing to encode\u201D and prints an honest empty frame, never a placeholder graphic; Code 128 text outside ASCII 0\u2013127 and over-long QR text are flagged with the reason. Three fixed sheet grids \u2014 small 8\u00D75 (40 cells per A4 page), medium 5\u00D73 (15), large 3\u00D72 (6) \u2014 with the live preview drawing page 1 and a page count, and the export and print spilling onto as many pages as needed in row order; empty cells print as empty dashed cut-guide frames. Bulk add takes one label per line with \u201C | \u201D splitting line 1 from line 2 (\u201CBasement | winter boxes\u201D), and a toast says how many landed \u2014 lines beyond the 120 cap are refused and named (\u201C12 added, 4 refused \u2014 the sheet holds 120\u201D). Deleting a label is one step and the toast names what went. The whole sheet exports as JSON and imports back through a validator that refuses a defective file by name (\u201Cimport refused: label 5 has no line 1 text\u201D), never applied half-way. One renderer builds the sheet and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 every QR and barcode embedded as an inline SVG string, so the file carries no script and still scans \u2014 and the print path on A4 portrait with page breaks kept off label cells. Everything persists under kontivo-label-sheet-v1 in this browser: no account, no sync. A sample \u2014 twelve pantry labels on the medium grid with five codes on, both kinds demonstrably rendering \u2014 loads on first visit. The page says plainly what it is not: labels print exactly what you wrote \u2014 no templates are fetched, no barcode registry is consulted. The neighbors are named: QR Studio makes one code at a time, Barcode Studio makes one barcode, Sticker Sheet composes image stickers; nothing put codes and captions onto print sheets \u2014 this one does.',
    intents: [
      'label sheet template printable free',
      'qr code label sheet print a4',
      'barcode labels for storage boxes',
      'pantry label maker no signup',
      'printable labels with qr codes',
      'code128 label sheet generator offline',
      'label sheet maker no account',
    ],
    features: [
      'A header with the sheet title and an optional footer contact carried onto the last page of the export and printout',
      'Up to 120 label rows, each a big line, an optional small line behind its own toggle, and an optional code \u2014 QR or Code 128 \u2014 encoding line 1 exactly as typed',
      'Codes generated from the installed qrcode and jsbarcode libraries as inline SVG strings, cached by label id, text and kind and regenerated from the text \u2014 never stored, so the saved file stays small',
      'Amber flags, counted, never blocked: \u201Cnothing to encode\u201D on an empty big line, non-ASCII Code 128 text and over-long QR text flagged with the reason, honest empty frames instead of placeholder graphics',
      'Three fixed grids \u2014 small 8\u00D75, medium 5\u00D73, large 3\u00D72 per A4 page \u2014 with the preview showing page 1 and a page count, and export/print spilling onto pages in row order; empty cells print as dashed cut-guide frames',
      'Bulk add, one label per line with \u201C | \u201D splitting the big line from the small, a toast saying how many landed, and lines beyond the 120 cap refused and named',
      'One renderer feeds the live preview, the zero-JavaScript HTML export with every code embedded as inline SVG \u2014 the file carries no script and still scans \u2014 and the print path on A4 portrait with page breaks kept off label cells',
      'Persists under kontivo-label-sheet-v1 in this browser only, with JSON export/import that refuses a defective file by name, a two-step erase naming the count, and a twelve-label sample with five codes loading on first visit',
    ],
  },
]

export const Q25_LABEL_SHEET_SEO_TITLES: Record<string, string> = {
  'label-sheet': 'Label Sheet Studio \u2014 QR and Code128 on print sheets',
}

export const Q25_LABEL_SHEET_SEO_DESCRIPTIONS: Record<string, string> = {
  'label-sheet':
    'Compose QR and Code128 labels onto print sheets \u2014 three fixed grids, codes embedded as inline SVG, zero JavaScript. Saves in this browser.',
}
