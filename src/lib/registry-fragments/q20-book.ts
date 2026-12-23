import type { AppDef } from '@/lib/registry'

// Q20 opens with the long-form five, and the round's boundary was set before
// anything was written: every candidate was checked against the full 274-tool
// catalog, and the book-building job came back unclaimed. Markdown Studio
// owns the single document, Deck Builder owns the talk, Landing Page Builder
// owns the product one-pager, and the EPUB Reader reads other people's
// packages — nobody here builds a multi-chapter book as one file you own.

export const Q20_BOOK_APPS: AppDef[] = [
  {
    id: 'book-builder',
    name: 'Book Builder',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    tagline:
      'Write a multi-chapter book with a cover and a table of contents, read it in this tab, and export it as one standalone HTML file.',
    description:
      'Book Builder builds the book that is still just chapters in a notes app. The metadata panel names the title, the author, the tagline and an optional dedication; the chapter list holds up to sixty chapters, each with a title and a body edited in plain text where a blank line is the paragraph break, reorderable, duplicable, capped and the cap named. One renderer lays every chapter out in the book\u2019s real typography \u2014 serif, generous leading, drop caps on the opening paragraph \u2014 and it has two consumers: the live preview and the export, so the book you look at is the book you get. Read mode turns this tab into the reader: fullscreen, arrow keys to move between chapters, a chapter counter, Escape to leave. The export is one standalone HTML file with zero JavaScript: the cover, the table of contents built from your own chapter titles with real anchor links, every chapter with prev and next links at the foot, and a word count and reading estimate printed where you download it. A print path lays the cover, the contents and one chapter per page through the browser\u2019s own dialog, which does the PDF. The book persists under kontivo-book-v1 in this browser: no account, no sync. The neighbors are named: Markdown Studio owns the single document and Deck Builder owns the talk; the EPUB Reader reads files, this one builds yours.',
    icon: 'book-open',
    intents: [
      'book writer online free',
      'multi chapter document builder',
      'make an ebook in browser',
      'chapters to html book',
      'write a book no signup',
      'standalone html book export',
      'free ebook maker no account',
    ],
    features: [
      'Up to sixty chapters with titles and plain-text bodies, reordered, duplicated and deleted in a list; a blank line is the paragraph break and the cap is named when it binds',
      'Book metadata: title, author, tagline and an optional dedication, carried onto the cover and the export',
      'One renderer feeds the live preview and the export \u2014 serif book typography with drop caps, so the book you look at is the book you get',
      'Read mode: fullscreen in this tab, arrow keys between chapters, a chapter counter, Escape to exit',
      'One standalone HTML export with zero JavaScript: cover, table of contents from your own titles, per-chapter prev/next anchor links, everything escaped',
      'Print path: cover, contents and one chapter per page through your browser\u2019s own dialog for the PDF; word count and reading estimate beside the download',
      'The book persists under kontivo-book-v1 in this browser only, with a two-step Clear everything',
      'A four-chapter sample book loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q20_BOOK_SEO_TITLES: Record<string, string> = {
  'book-builder': 'Book Builder — write chapters, export one HTML book file',
}

export const Q20_BOOK_SEO_DESCRIPTIONS: Record<string, string> = {
  'book-builder':
    'A multi-chapter book editor with cover metadata, a live serif preview, fullscreen read mode and one standalone HTML export with a built table of contents. No account; the book saves in this browser.',
}
