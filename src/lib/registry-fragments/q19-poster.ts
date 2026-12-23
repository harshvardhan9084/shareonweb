import type { AppDef } from '@/lib/registry'

// Q19 — second tool of the round: Poster Studio, a canvas-rendered print
// poster. The discovery pass ran the house discipline and checked the
// candidate against the full 269-tool catalog first, and the collision was
// named before a line was written: Meme Maker owns the caption-on-photo job,
// so this tool is deliberately derived, not duplicated. Where Meme Maker
// types onto a picture you already have, Poster Studio is typographic print
// layout from scratch: real millimetre paper presets, one render function
// feeding both the preview and the export, and a print path that stays
// honest about margins. It is also the second no-storage exception in the
// catalog, after Collage, for the same stated reason: image work does not
// belong in localStorage, so nothing persists and reload clears the tray.

export const Q19_POSTER_APPS: AppDef[] = [
  {
    id: 'poster-studio',
    name: 'Poster Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Print-grade posters from a canvas: real millimetres, 300 DPI PNG, and a print path that stays honest about margins.',
    description:
      'Poster Studio is the typographic print layout Meme Maker is not: Meme Maker captions a photo you already have; this lays type out from scratch on a canvas with real millimetre math. The paper presets print their own arithmetic: A4 at 210 × 297 mm becomes 2480 × 3508 px at 300 DPI (millimetres ÷ 25.4 × 300, rounded); A3, Letter and Tabloid run the same sums in millimetres or inches; the 1080 square says out loud it is a feed export, not a print size. One render function feeds both preview and export, so the two cannot drift. Headline, subhead, up to three body lines and a footer strip take left, center or right alignment, a size scale slider, a letter-spacing toggle and a top, center or bottom crowd preference. An optional backdrop image from this device, capped at 8 MB and never uploaded, sits cover-fit behind a scrim dial that keeps the type legible. Ground, text and accent colors come from six swatches plus a validated hex input refusing invalid values by name. The PNG encodes at full 300 DPI pixel size; the print button hands the sheet to your browser\u2019s dialog, which does the PDF. Nothing stores, on purpose: image work does not belong in localStorage, so reload clears the tray and the page says so.',
    icon: 'layout-template',
    intents: [
      'poster maker free',
      'print poster online',
      'event poster maker',
      'flyer maker free',
      'a4 poster template',
      'make a poster in browser',
      '300 dpi poster png',
    ],
    features: [
      'Paper presets with real millimetre math: A4, A3, Letter, Tabloid and a 1080 square for feeds, each printed with its exact pixel size at 300 DPI',
      'Headline, subhead, body and footer blocks drawn on canvas with alignment, size scale and letter-spacing controls',
      'Optional backdrop image picked from this device, cover-fit behind a scrim with an opacity dial, capped at 8 MB, never uploaded',
      'Ground, text and accent colors from six swatches plus a validated hex, refusals named',
      'PNG download at print DPI and a print button for the PDF path through your browser',
      'Nothing stores, on purpose: image work does not belong in localStorage, so reload clears the tray and the page says so',
    ],
  },
]

export const Q19_POSTER_SEO_TITLES: Record<string, string> = {
  'poster-studio': 'Poster Studio — print-grade posters from your browser',
}

export const Q19_POSTER_SEO_DESCRIPTIONS: Record<string, string> = {
  'poster-studio':
    'A canvas poster maker with real millimetres: A4, A3, Letter and feed sizes, text blocks with alignment controls, an optional backdrop image and a 300 DPI PNG export. Nothing uploads; nothing stores.',
}
