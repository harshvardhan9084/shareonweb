import type { AppDef } from '@/lib/registry'

// Q22's tool: the seating chart studio. The round checked the full
// 279-tool catalog before anything was written, and the guest-seating job
// came back unclaimed. The neighbors were checked and named: Event Planner
// holds the event's dashboard — RSVPs, budget, countdown; Floor Plan Studio
// draws the room itself at real scale with furniture; Form Builder collects
// the answers — nothing seated the guests at their tables, so the job was
// free and the tool moved in.

export const Q22_SEATING_APPS: AppDef[] = [
  {
    id: 'seating-chart',
    name: 'Seating Chart Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    icon: 'armchair',
    tagline:
      'Seat wedding and banquet guests at tables by dragging, let the math flag the over-capacity and the duplicates honestly, and export the chart as SVG or one script-free HTML file.',
    description:
      'Seating Chart Studio seats the guests at their tables, in one tab, before the day. The header names the title, the venue, the date as free text (\u201CSaturday the 14th, dinner at eight\u201D \u2014 no calendar picker, the chart prints it as typed) and an optional footer contact line. Guests cap at one hundred twenty, each a name, a free-text group (\u201Cbride\u2019s side\u201D, \u201Cwork\u201D \u2014 the dot color follows the group name everywhere it appears) and a short note; a pasted list of comma- or line-separated names lands many at once, and the toast names how many made it and how many the cap refused. Tables cap at twenty, round or rectangular, one to twenty-four seats each and sized by that count; rows edit inline, show \u201C5 / 8 seated\u201D, and a table holding more guests than chairs is flagged amber inline \u2014 flagged, never blocked; deleting a table unseats its guests and says so. The board is a fixed 1200\u00D7800 canvas the SVG scales to any width: tables drag with a 10px snap and stay inside the frame, a click selects, the tray under the board lists the unseated and assigns them to the selected table, and the \u00D7 on a seated guest\u2019s card unseats them \u2014 assignments are one table or unseated, never stored twice. The math banner keeps the arithmetic live \u2014 \u201C18 guests \u00B7 24 seats \u00B7 3 tables \u00B7 2 unseated\u201D \u2014 and names over-capacity tables and duplicate guest names (counted, never blocked). One renderer draws the board and feeds every consumer: the live preview, the SVG file download, and the standalone HTML export with zero JavaScript \u2014 header, board and a guest directory of name, group, table and note, with a footer saying the file carries no script \u2014 plus a print path on A4 landscape through the browser\u2019s own dialog. The chart persists under kontivo-seating-v1 in this browser: no account, no sync. A reception sample \u2014 18 guests, three tables, one deliberately over capacity, two deliberately unseated, one duplicate name \u2014 loads on first visit so the shape is visible before you type. The neighbors are named: Event Planner holds the event\u2019s dashboard \u2014 RSVPs, budget, countdown; Floor Plan Studio draws the room itself at real scale with furniture; Form Builder collects the answers \u2014 nothing seated the guests at their tables; this one does.',
    intents: [
      'wedding seating chart maker',
      'banquet seating plan template',
      'assign guests to tables free',
      'table plan maker drag and drop',
      'printable seating chart template',
      'wedding table arrangement tool no signup',
      'guest seating chart svg html export',
    ],
    features: [
      'A chart header: title, venue, date as free text \u2014 you type exactly what you mean \u2014 and an optional footer contact line carried onto the export',
      'Up to 120 guests, each a name, a free-text group whose dot color follows the name, and a note; a comma- or line-separated pasted list lands many at once, with the landed and refused counts named in the toast',
      'Up to 20 tables, round or rectangular, 1\u201324 seats each and sized by that count; rows edit inline and show \u201C5 / 8 seated\u201D, an over-capacity table is flagged amber \u2014 flagged, never blocked \u2014 and deleting one unseats its guests, never deletes them',
      'A 1200\u00D7800 board: tables drag with a 10px snap and stay inside the frame, a click selects, the tray assigns unseated guests to the selected table, and the \u00D7 on a seat card unseats \u2014 assignments are one table or unseated, never stored twice',
      'Live math \u2014 \u201C18 guests \u00B7 24 seats \u00B7 3 tables \u00B7 2 unseated\u201D \u2014 with over-capacity tables and duplicate guest names named in amber, counted and never blocked',
      'One renderer feeds the live preview, the SVG file and the HTML export \u2014 the chart you look at is the chart you get',
      'Two exports: the board alone as a .svg, and one standalone HTML file with zero JavaScript \u2014 header, board and the guest directory table, every string escaped, working opened straight from disk',
      'Print path on A4 landscape \u2014 header and board, then the directory on the next page; the chart persists under kontivo-seating-v1 in this browser only, with a two-step Clear everything and a reception sample that loads on first visit',
    ],
  },
]

export const Q22_SEATING_SEO_TITLES: Record<string, string> = {
  'seating-chart': 'Seating Chart Studio — seat guests at tables by drag',
}

export const Q22_SEATING_SEO_DESCRIPTIONS: Record<string, string> = {
  'seating-chart':
    'Seat wedding and banquet guests at tables by dragging — 120 guests, 20 tables of 1–24 seats, over-capacity and duplicate names flagged — and export the chart as SVG or one script-free HTML file. No account; the chart saves in this browser.',
}
