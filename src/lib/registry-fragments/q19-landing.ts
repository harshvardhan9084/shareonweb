import type { AppDef } from '@/lib/registry'

// Q19, third tool of the round: the product one-pager. The discovery pass
// checked it against the full 269-tool catalog first, and the boundaries were
// already on the books: Bio Page Builder owns the personal links page and
// Form Builder owns forms, so this tool survives by building neither. It
// builds the page a product sends people to, and the CTA links out of the
// page rather than into it. Same builder discipline as its Q18 siblings: one
// build function feeds both the preview and the file, the export is one
// standalone HTML document with no JavaScript and no external requests, and
// the draft persists under one kontivo-* key in this browser only.

export const Q19_LANDING_APPS: AppDef[] = [
  {
    id: 'landing-page',
    name: 'Landing Page Builder',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'One-pager site builder: hero, features, proof and a call to action, exported as one standalone HTML file any host serves.',
    description:
      'Landing Page Builder builds the product one-pager: a hero with optional eyebrow, headline, subhead and a call-to-action button; three to six feature cards, each a title and a one-liner, floor and cap named in the editor; a proof band with one quote and its attribution; and a footer with a contact line and one link. URLs are stored as typed: a CTA or footer link without a scheme gets https:// added at export (mailto: is allowed for the CTA) with the change printed under the field. The export is one standalone HTML document: inline styles, no JavaScript, no external requests, every user string escaped (a script tag in a headline lands as text), real anchors with target=_blank and rel=noopener, the title from the headline, and a small Built with ShareOnWeb line at the foot. The browser-frame preview renders the exact markup and stylesheet the export writes, phone or desktop width, so the frame cannot drift from the file. The theme panel: six accent swatches (amber the default, no blue), dark or light ground, sans, mono or serif type, sharp, rounded or pill corners. There is no hosting here: the file drops onto any static host. The build persists under kontivo-landing-v1 in this browser; Clear everything deletes it.',
    icon: 'globe',
    intents: [
      'landing page builder free',
      'one page website maker',
      'startup landing page html',
      'product page builder',
      'marketing one-pager',
      'landing page without code',
      'static landing page generator',
    ],
    features: [
      'Four sections under one builder: hero with CTA, three to six feature cards, a proof quote band and a footer, each edited in place',
      'Browser-frame preview fed by the same build functions as the export, phone and desktop widths, so the frame cannot drift from the file',
      'Standalone HTML export: inline styles, no JavaScript, no external requests, every user string escaped, real anchors with rel=noopener',
      'CTA links typed without a scheme get https:// added (mailto allowed) and the change is printed',
      'Theme panel: six accents (amber default), dark or light, three type styles, three corner styles',
      'The build persists under kontivo-landing-v1 in this browser only; Clear everything removes it for good',
    ],
  },
]

// The Q19 SEO layer, same fragment discipline as Q8 and Q11 through Q18 and
// the same honesty rule: every sentence here mirrors behavior the page
// actually ships.
export const Q19_LANDING_SEO_TITLES: Record<string, string> = {
  'landing-page': 'Landing Page Builder — one-pager sites exported as one HTML file',
}

export const Q19_LANDING_SEO_DESCRIPTIONS: Record<string, string> = {
  'landing-page':
    'Hero, features, proof and CTA edited in place, previewed on phone and desktop frames, exported as one standalone HTML file with inline styles and no external requests. The file is the site.',
}
