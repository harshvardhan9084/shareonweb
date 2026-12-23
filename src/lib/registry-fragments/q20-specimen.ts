import type { AppDef } from '@/lib/registry'

// Q20's fourth tool: the type specimen. The dedup check against the full
// 274-tool catalog found the font jobs split between two viewers — Font
// Preview reads a font file, Font Changer applies a font to text — but no
// workspace studies a face and ships the sheet. This is that workspace.

export const Q20_SPECIMEN_APPS: AppDef[] = [
  {
    id: 'type-specimen',
    name: 'Type Specimen Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Study a typeface on a real specimen sheet: waterfall, glyph grid, paragraph and a pairing line — from system fonts or your own font file.',
    description:
      'Type Specimen Studio is the workspace between \u201cthat looks nice\u201d and shipping the font. The subject is a face: pick a system family from a curated list, or drop your own font file (.ttf, .otf, .woff, .woff2) which loads through the browser\u2019s FontFace API entirely on this device \u2014 the file never uploads anywhere, and because image-sized binaries do not belong in localStorage, it re-loads per session and the page says so. The sheet is a real one: the family name set large, a waterfall from ten to seventy-two points, a justified paragraph at reading size, a glyph grid of the letters, digits and punctuation, and a pairing strip where a second face sets the body under the subject\u2019s headline. The preview text is yours, the sheet runs light or dark, and one canvas renderer draws the same sheet the export ships: a 2x PNG big enough for a portfolio page, plus a print path through the browser\u2019s own dialog. The neighbors are named: Font Preview reads a font file and Font Changer applies fonts to text; this one studies a face and prints the sheet, and nothing here touches the network.',
    icon: 'type',
    intents: [
      'type specimen generator online',
      'font preview tool free',
      'font waterfall generator',
      'glyph grid font tool',
      'test my font file online',
      'font pairing preview tool',
      'ttf otf viewer specimen sheet',
    ],
    features: [
      'The subject face: a curated list of system families, or your own .ttf/.otf/.woff/.woff2 loaded through the FontFace API on this device — never uploaded, never stored, re-loaded per session and the page says so',
      'A real specimen sheet: the name set large, a ten-to-seventy-two waterfall, a reading paragraph, the glyph grid, and a pairing strip with a second face under the subject\u2019s headline',
      'Editable preview text and a light or dark sheet',
      'One canvas renderer feeds the preview and the 2x PNG export, so the sheet you look at is the sheet you get',
      'Print path: the sheet through the browser\u2019s own dialog for paper or PDF',
      'Text, face choices and sheet color persist under kontivo-specimen-v1 in this browser; font files deliberately do not, and the honesty is on the card',
      'A sample sheet loads on first visit so the shape is visible before you pick anything',
    ],
  },
]

export const Q20_SPECIMEN_SEO_TITLES: Record<string, string> = {
  'type-specimen': 'Type Specimen Studio — waterfall, glyphs and pairing sheets',
}

export const Q20_SPECIMEN_SEO_DESCRIPTIONS: Record<string, string> = {
  'type-specimen':
    'Study any typeface on a real specimen sheet: waterfall to 72pt, glyph grid, paragraph, pairing strip. System fonts or your own file, loaded on-device, exported as a 2x PNG. No account.',
}
