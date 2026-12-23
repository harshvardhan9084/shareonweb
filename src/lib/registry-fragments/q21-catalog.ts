import type { AppDef } from '@/lib/registry'

// Q21's catalog tool. The round checked the full 279-tool catalog, and the
// neighbors were checked and named before anything was written: Invoice,
// Quotation, Receipt and Purchase Order are single-paperwork documents,
// Landing Page Builder sells one product on one page, Inventory Manager
// tracks stock levels in tables, Poster Studio designs one image, and
// Newsletter Builder builds the email issue — nothing lays out the whole
// product line as a multi-item catalog document, so the job was unclaimed.

export const Q21_CATALOG_APPS: AppDef[] = [
  {
    id: 'product-catalog',
    name: 'Product Catalog Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Lay out a whole product line as a catalog — header band, category index, item cards — preview it live and export one standalone HTML file.',
    description:
      'Product Catalog Builder lays out the whole line, not one page per product. The meta panel names the brand, the tagline, the currency symbol, the accent — six swatches plus a validated hex — and the footer contact line; the item list holds up to thirty-six products, each with a name, a decimal price of 0 or more rendered with the currency symbol, a free-text category, a short description, an https image link with required alt text, and up to six label-and-value spec lines, reorderable, duplicable, capped and the cap named. One renderer draws the header band, an index of categories with anchor links and the item cards in a responsive grid, and it has three consumers — the live preview, the export and the print path — so the catalog you look at is the catalog you get. The export is one standalone HTML file with zero JavaScript: the band, the category index, every card, the footer contact, and a line saying the file carries no script. Images are linked from public hosts, never uploaded; a missing or refused image leaves an honest empty frame, never a placeholder photo. The item count and the total-catalog value, the sum of every valid price, sit beside the meta. The catalog persists under kontivo-product-catalog-v1 in this browser: no account, no sync. The neighbors are named: Invoice, Quotation, Receipt and Purchase Order are single-paperwork documents; Landing Page Builder sells one product on one page; Inventory Manager tracks stock levels in tables; Poster Studio designs one image; Newsletter Builder builds the email issue — this one lays out the whole line.',
    icon: 'layout-grid',
    intents: [
      'product catalog maker free',
      'product catalogue generator html',
      'product list template with prices',
      'catalog builder no signup',
      'product line catalog export',
      'html product catalog template',
      'make a product catalog online',
    ],
    features: [
      'Up to thirty-six items, each with a name capped at 120 characters, a decimal price of 0 or more rendered with your currency symbol, a free-text category chip, a 500-character description and up to six label-and-value spec lines; the list reorders, duplicates and deletes, and the cap is named when it binds',
      'Catalog meta: brand name, tagline, currency symbol, an accent from six swatches plus a validated hex, and a footer contact line, carried onto the header band and the export',
      'Item images are https links to public hosts — anything else is refused where you type with the reason named — with required alt text; an item without an image gets an honest empty frame, never a fake placeholder photo',
      'One renderer feeds the live preview, the export and the print pages — header band, category index and item cards — so the catalog you look at is the catalog you get',
      'The item count and the total-catalog value, the sum of every valid price, sit beside the meta and inside the header band',
      'One standalone HTML export with zero JavaScript: the header band, an index of categories with anchor links, every item card, the footer contact, and a line saying the file carries no script',
      'Print path: the header band on its own page, then the index and the card grid flowing across pages, through your browser\u2019s own dialog for the PDF',
      'The catalog persists under kontivo-product-catalog-v1 in this browser only, with a two-step Clear everything; a four-product sample catalog loads on first visit',
    ],
  },
]

export const Q21_CATALOG_SEO_TITLES: Record<string, string> = {
  'product-catalog': 'Product Catalog Builder — one HTML file for your product line',
}

export const Q21_CATALOG_SEO_DESCRIPTIONS: Record<string, string> = {
  'product-catalog':
    'Build a product catalog: brand header, category index, item cards with prices, specs and alt-texted https images. One standalone HTML export; no account.',
}
