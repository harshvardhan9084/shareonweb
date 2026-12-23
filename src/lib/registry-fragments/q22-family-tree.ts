import type { AppDef } from '@/lib/registry'

// Q22's tool: the family tree studio. The round checked the full catalog
// before anything was written, and the lineage-drawing job came back
// unclaimed. The neighbors were checked and named: Mind Map scatters
// freeform boxes for any idea, Schema Studio draws database tables and
// their foreign keys, and Flowchart Maker draws process steps and decisions
// — nothing here drew people and their parent links banded by generation,
// so the job was free and the tool moved in.

export const Q22_FAMILY_TREE_APPS: AppDef[] = [
  {
    id: 'family-tree',
    name: 'Family Tree Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Draw a family tree of people and parent links, let the generations band themselves out, and export the chart as SVG or a script-free page.',
    description:
      'Family Tree Studio draws lineage the way families describe it: people first, links second, layout last. The chart header names the title, the family name, a short note and an optional footer contact line. People hold up to sixty — the cap is named where it binds — each with a full name, free-text years (\u201C1948\u201D or \u201Cc. 1902\u201D, typed exactly as the family remembers them, with Died left empty for the living), an optional note, and at most two parent references chosen from the other people on the chart, never the person itself. The cycle guard is the honest core: a parent choice that would put someone among their own ancestors is refused with the reason named — \u201Cthat would make Ravi their own grandparent\u201D — and the select reverts; deeper loops (A\u2192B\u2192C\u2192A) are refused the same way, and picking the same person for both parent slots is turned back too. Deleting a person nulls the parent slots that pointed at them, and the interface says so. The layout engine computes each generation as the longest distance to a root ancestor, bands the chart oldest-first, orders each band by birth year where the text parses (unparseable years sort last), and draws connectors that join two parents through a small horizontal bar before dropping to the child — one parent draws direct. The live math banner counts people, generations, notes and missing birth years as you type. Clicking a card — or Tabbing to it and pressing Enter — selects it, and the tray computes that person\u2019s parents and children live from the references. One renderer feeds every consumer: the chart exports alone as .svg, named from the title, and as one standalone HTML page with zero JavaScript — chart plus a person directory (name, generation, born, died, parents\u2019 names, note) and a footer that says the file carries no script. Print lays the header, chart and directory onto A4 landscape through the browser\u2019s own dialog, scaling the whole tree to the paper. The tree persists under kontivo-family-tree-v1 in this browser: no account, no sync. An eleven-person Sharma sample — three generations, a \u201Cc.\u201D year, one deliberate single-parent link, one living person — loads on first visit so the shape is visible before you type. The neighbors are named: Mind Map scatters freeform boxes for any idea, Schema Studio draws database tables and their foreign keys, and Flowchart Maker draws process steps and decisions — nothing drew lineage with parent links and generation bands, so this one does.',
    icon: 'network',
    intents: [
      'family tree maker free',
      'draw a family tree online',
      'printable family tree chart',
      'family tree generator no signup',
      'family tree chart with generations',
      'make a family tree in browser',
      'family tree svg export',
    ],
    features: [
      'A chart header: title, family name, a short note and an optional footer contact line',
      'Up to sixty people, each with a full name, free-text years (\u201C1948\u201D or \u201Cc. 1902\u201D, empty Died for the living), an optional note, and at most two parent references — the cap is named where it binds',
      'Parent edits run through two selects per person that never offer the person itself; the cycle guard walks up the parent graph and refuses any looping choice with the reason named and the select reverted, deleting a person nulls the slots that pointed at them, and the loader sanitizes references against a hand-edited key',
      'The layout engine bands every person by generation — longest distance to a root ancestor — orders each band by birth year where the text parses, and draws connectors that join two parents through a small horizontal join bar before dropping to the child; one parent draws direct',
      'A live math banner counts people, generations, notes and missing birth years, and counts orphaned references honestly (there should be none; if any appear, they are named)',
      'Click a card — or Tab to it and press Enter — and the tray computes that person\u2019s parents and children live from the references, with a note shown as the card\u2019s tooltip',
      'Two exports from one renderer: the chart alone as .svg, named from the title, and a standalone HTML page with zero JavaScript carrying the chart plus a person directory — name, generation, born, died, parents\u2019 names, note',
      'Print path: header, chart and directory on A4 landscape through the browser\u2019s own dialog; the tree persists under kontivo-family-tree-v1 in this browser only, with a two-step Clear everything; an eleven-person Sharma sample loads on first visit',
    ],
  },
]

export const Q22_FAMILY_TREE_SEO_TITLES: Record<string, string> = {
  'family-tree': 'Family Tree Studio — draw, lay out and print a family tree',
}

export const Q22_FAMILY_TREE_SEO_DESCRIPTIONS: Record<string, string> = {
  'family-tree':
    'Draw a family tree of people and parent links — generations band themselves out, loops are refused with the reason named, and the chart exports as SVG or a zero-JavaScript HTML page with a person directory. No account; the tree saves in this browser.',
}
