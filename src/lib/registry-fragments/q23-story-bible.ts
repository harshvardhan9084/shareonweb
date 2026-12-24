import type { AppDef } from '@/lib/registry'

// Q23's tool: the story bible studio. The round checked the full
// 289-tool catalog before anything was written, and the fiction-continuity
// job came back unclaimed. The neighbors were checked and named: Screenplay
// Studio owns the formatted script in the trade's layout, Book Builder owns
// the manuscript file itself, Mind Map scatters freeform boxes — nothing
// held the cast, the places and the continuity between writing sessions,
// so the job was free and the tool moved in.

export const Q23_STORY_BIBLE_APPS: AppDef[] = [
  {
    id: 'story-bible',
    name: 'Story Bible Studio',
    category: 'text',
    status: 'live',
    kind: 'instant',
    icon: 'book-user',
    tagline:
      'Hold a fiction project\u2019s continuity \u2014 the cast, the roles, the lines between them, the places, a timeline \u2014 and export the bible as one script-free HTML file.',
    description:
      'Story Bible Studio keeps a fiction project\u2019s continuity in one tab, between writing sessions. The header names the project, the author and the kind of story as free text, with an optional footer contact line. The cast holds up to forty characters \u2014 a name, an alias, a free-text role whose dot color follows the role name everywhere it appears (hashed, not random), an age written however the writer means it, a look and a continuity note; a duplicate name is flagged amber and counted, never blocked, because twins and recasts exist. The lines between them hold up to sixty directed relationships \u2014 Vera \u2192 Dara, recruits \u2014 with a note; a line from someone to themselves is refused with the reason named, and deleting a character deletes the lines that pointed at them and says so. The cast web draws itself: every character one node on a ring, drawn alphabetically, every relationship one arrow pointing from \u2192 to, node fill painted in the role\u2019s dot color \u2014 one stated layout, never an auto-layout pretending to see structure. Places hold up to twenty entries; the timeline holds up to forty events in row order with a when written as words (\u201Cthree weeks before the job\u201D \u2014 no date picker on purpose). The math banner keeps the arithmetic live \u2014 \u201C6 characters \u00B7 7 lines \u00B7 4 places \u00B7 6 timeline entries \u00B7 most connected: Vera (5 ties)\u201D \u2014 and names duplicate names and relationship lines with a missing endpoint (kept, never dropped). One renderer draws every section and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, cast web, a dossier per character with their ties listed by direction, the relationship table, the places, the timeline, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait. The bible persists under kontivo-story-bible-v1 in this browser: no account, no sync. A heist novella\u2019s bible \u2014 six characters, seven lines, two deliberately named Sol so the duplicate flag\u2019s arithmetic is visible before you type \u2014 loads on first visit. The neighbors are named: Screenplay Studio owns the formatted script, Book Builder owns the manuscript file, Mind Map scatters freeform boxes; nothing held the cast, the places and the continuity between writing sessions; this one does.',
    intents: [
      'story bible template for writers',
      'character relationship map maker free',
      'fiction continuity tracker no signup',
      'novel character database template',
      'cast of characters organizer writing',
      'worldbuilding character sheet tool offline',
      'story character web svg html export',
    ],
    features: [
      'A bible header: project title, author and kind of story as free text \u2014 you type exactly what you mean \u2014 and an optional footer contact line carried onto the export',
      'Up to 40 characters, each a name, an alias, a free-text role whose dot color follows the role name (hashed, not random), an age written however you mean it, a look and a continuity note; duplicate names flag amber \u2014 counted, never blocked',
      'Up to 60 directed relationship lines \u2014 from \u2192 to, a kind written in your story\u2019s own grammar, a note; a self-line is refused with the reason named, and deleting a character deletes the lines that pointed at them and says so',
      'The cast web draws itself: one ring, alphabetical, one arrow per relationship, node fill in the role\u2019s dot color \u2014 one stated layout, never an auto-layout pretending to see structure',
      'Up to 20 places and a 40-entry timeline printed in row order, with a when written as words \u2014 \u201Cthree weeks before the job\u201D, no date picker on purpose',
      'Live math \u2014 \u201C6 characters \u00B7 7 lines \u00B7 4 places \u00B7 6 timeline entries \u00B7 most connected: Vera (5 ties)\u201D \u2014 with duplicates and missing endpoints named in amber, counted and never blocked',
      'One renderer feeds the live preview and the HTML export \u2014 the bible you look at is the bible you get; character dossiers list every tie by direction, incoming and outgoing, never merged',
      'The export is one standalone HTML file with zero JavaScript \u2014 header, cast web, dossiers, relationship table, places, timeline, every string escaped, working opened straight from disk \u2014 plus a print path on A4 portrait; the bible persists under kontivo-story-bible-v1 in this browser only, with a two-step Clear everything and a heist-novella sample that loads on first visit',
    ],
  },
]

export const Q23_STORY_BIBLE_SEO_TITLES: Record<string, string> = {
  'story-bible': 'Story Bible Studio — hold your fiction\u2019s continuity',
}

export const Q23_STORY_BIBLE_SEO_DESCRIPTIONS: Record<string, string> = {
  'story-bible':
    'Hold a fiction project\u2019s continuity in one tab \u2014 40 characters with role-colored dots, 60 directed relationship lines, the cast web drawn on a stated ring, places and a timeline \u2014 and export one script-free HTML file. No account; the bible saves in this browser.',
}
