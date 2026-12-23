import type { AppDef } from '@/lib/registry'

// Q20's second tool: the screenplay formatter. The dedup check against the
// full 274-tool catalog found writing tools that treat text as text —
// Markdown Studio, the text shelf — but nothing that knows what a screenplay
// IS: scene headings, character cues, dialogue blocks and transitions with
// the industry's own margins and the Courier face they ship in.

export const Q20_SCREENPLAY_APPS: AppDef[] = [
  {
    id: 'screenplay-studio',
    name: 'Screenplay Studio',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline:
      'Write a screenplay with real scene headings, character cues and dialogue blocks, and print it in the industry layout.',
    description:
      'Screenplay Studio writes the script in the shape the industry ships it. Four block types cover the form: scene headings for INT./EXT., action lines, dialogue with a character cue and an optional parenthetical, and transitions \u2014 edited in a list that reorders, duplicates and deletes, capped at four hundred blocks with the cap named. One renderer lays every block out in the standard screenplay geometry \u2014 Courier at twelve points, one-and-a-half-inch left margin, character cues indented the way readers expect, page breaks estimated at fifty-five lines \u2014 and it has two consumers: the live preview and the export, so the script you look at is the script you get. The export is one standalone HTML file with zero JavaScript and the print stylesheet built in, so the browser\u2019s own dialog produces the industry layout on US Letter; a Fountain text export rides along for apps that speak it, with the title page carried as Fountain\u2019s own key-value header. A title page panel holds the title, the author, the contact line and the draft date, and the page estimate updates as you type. The script persists under kontivo-screenplay-v1 in this browser: no account, no sync. The neighbor is named: Markdown Studio owns writing that treats text as text; this one knows what a screenplay is.',
    icon: 'clapperboard',
    intents: [
      'screenplay formatter online free',
      'write a script in browser',
      'screenplay template courier format',
      'fountain screenplay editor',
      'script writing tool no signup',
      'screenplay to pdf free',
      'film script maker online',
    ],
    features: [
      'Four block types — scene headings, action, dialogue with character cue and optional parenthetical, transitions — edited in a list that reorders, duplicates and deletes, capped at four hundred with the cap named',
      'One renderer feeds the live preview and the export: Courier twelve points, the industry margins, character and dialogue indents as the trade expects, page breaks estimated at fifty-five lines',
      'A title page panel: title, author, contact line and draft date, carried onto the title page of the export',
      'One standalone HTML export with zero JavaScript and the print stylesheet built in — the browser dialog makes the PDF at US Letter',
      'Fountain text export rides along: plain-text interop with apps that speak Fountain, title page as key-value header',
      'The script persists under kontivo-screenplay-v1 in this browser only, with a two-step Clear everything',
      'A two-scene sample script loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q20_SCREENPLAY_SEO_TITLES: Record<string, string> = {
  'screenplay-studio': 'Screenplay Studio — write scripts in the industry layout',
}

export const Q20_SCREENPLAY_SEO_DESCRIPTIONS: Record<string, string> = {
  'screenplay-studio':
    'A screenplay editor with scene headings, character cues and dialogue blocks, a live Courier preview, page estimates, and exports: standalone HTML with print styles plus Fountain text. No account.',
}
