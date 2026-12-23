import type { AppDef } from '@/lib/registry'

// Q19 — fourth tool of the round, and the award document. The discovery pass
// checked the certificate job against the full 269-tool catalog before a line
// was written, and both neighbors are owned on purpose: Signature Studio signs
// documents that already exist, and the money-document tools (Receipt
// Generator, Purchase Order Generator) bill and order. Nobody else renders the
// award itself, so this tool takes that job: an A4 landscape canvas at 300
// DPI, one render function feeding the preview and every export, three border
// styles, six accents, and a batch roster that never leaves the tab.

export const Q19_CERTIFICATE_APPS: AppDef[] = [
  {
    id: 'certificate-studio',
    name: 'Certificate Studio',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Award certificates with real borders and real names: single or a batch of recipients, printed through your browser or exported as PNGs.',
    description:
      'Certificate Studio is the award document: achievement, completion, appreciation, drawn on an A4 landscape canvas at 300 DPI and taken away as PNGs. The fields are the whole document: a title line that opens as Certificate of Achievement, the recipient\u2019s name in big type, a citation line, the organisation, the date, and two signature lines, each a name over a role. One render function draws the certificate, feeding both the live preview and every exported pixel, so what you see is the file you get. The borders are drawn with canvas paths, never images: a classic double rule, a minimal single rule, or corner ticks, in one of six accents, amber the default and no blue, serif or sans type. Batch mode takes a pasted roster, one name per line, up to a hundred, stepping through the rendered certificates with per-name PNG downloads; Print all hands the print dialog one landscape sheet per recipient, and the dialog makes the PDF. Only the field text and the design choices persist, under kontivo-certificate-v1 in this browser; images are never stored, and the pasted roster is not stored either, it lives in the tab and reload clears it. Signature Studio signs documents that already exist and the money-document tools bill; this one awards. A sample fills every field on the first visit.',
    icon: 'award',
    intents: [
      'certificate maker free',
      'award certificate generator',
      'printable certificate template',
      'certificate of achievement maker',
      'batch certificates from name list',
      'blank certificate maker',
    ],
    features: [
      'Title, recipient, citation, organisation, date and two signature lines rendered on an A4 landscape canvas at 300 DPI',
      'Three border styles and six accents (amber default), serif or sans type, all drawn with canvas paths and no images',
      'One render function feeds both the preview and the export, so what you see is the file you get',
      'Batch mode: paste a name list one per line, step through rendered certificates, per-name PNG download and print-all for the PDF path',
      'Fields persist under kontivo-certificate-v1 in this browser only; images are never stored, so the roster never leaves the tab',
      'A sample certificate fills every field so the shape is visible before you type',
    ],
  },
]

export const Q19_CERTIFICATE_SEO_TITLES: Record<string, string> = {
  'certificate-studio': 'Certificate Studio — printable award certificates, single or batch',
}

export const Q19_CERTIFICATE_SEO_DESCRIPTIONS: Record<string, string> = {
  'certificate-studio':
    'Build an award certificate on an A4 landscape canvas: borders, accents, two signature lines, and a batch mode that renders a name list one certificate at a time. PNG at 300 DPI or print to PDF.',
}
