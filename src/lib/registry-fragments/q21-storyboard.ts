import type { AppDef } from '@/lib/registry'

// Q21 opens on pre-production. The round checked the full 279-tool catalog
// before anything was written, and the shot-planning job came back
// unclaimed: Screenplay Studio owns the words of the script, Frame Grab
// pulls stills from real footage, Video Studio edits recorded footage, and
// Wireframe Studio plans UI screens — nothing plans the shot sequence
// before the camera rolls, so the job was Storyboard Studio's.

export const Q21_STORYBOARD_APPS: AppDef[] = [
  {
    id: 'storyboard',
    name: 'Storyboard Studio',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline:
      'Plan a scene shot by shot before the camera rolls: sketch 16:9 panels, tag shot sizes and camera moves, and export a contact sheet.',
    description:
      'Storyboard Studio plans the shots of a scene before the camera rolls. The scene panel names the title and the logline; the panel list holds up to 48 panels \u2014 the cap is named when it binds \u2014 each with an auto shot number, a title, a 16:9 sketch drawn with the pointer, a shot size select (ECU, CU, MS, WS, EWS), a camera move select (Static, Pan, Tilt, Dolly, Handheld, Crane), a duration from half a second to two minutes in half-second steps, and short audio and action notes. The sketch canvas keeps a pencil, an eraser that lifts whole strokes, three ink colors and line widths of 2, 4 and 6, with undo of the last stroke; strokes are stored as vectors with normalized coordinates, capped at 400 points and 200 strokes a frame, both named, so sketches redraw at any size, the storage stays small, and the honest trade is that sketches are simple line drawings, not paintings. One renderer lays every panel out as a contact-sheet card and it has three consumers: the live preview, the export and the print pages, so the board you look at is the board you get. The export is one standalone HTML file with zero JavaScript \u2014 the header carries the scene name, the panel count and the total runtime, and every sketch is redrawn as an inline SVG polyline; the print path runs the same grid through the browser\u2019s own dialog on A4 landscape, which does the PDF, and a two-step Clear everything guards the board. The board persists under kontivo-storyboard-v1 in this browser: no account, no sync, and a six-panel sample scene, Tea at Midnight, loads on first visit. The neighbors are named: Screenplay Studio owns the words of the script, Frame Grab pulls stills from real footage, Video Studio edits recorded footage, and Wireframe Studio plans UI screens \u2014 nothing plans the shot sequence before filming, so the job was unclaimed.',
    icon: 'storyboard',
    intents: [
      'storyboard tool online free',
      'storyboard template for film',
      'shot list maker with sketches',
      'draw storyboard panels in browser',
      'storyboard contact sheet export',
      'film pre production planner no signup',
      'storyboard to pdf print',
    ],
    features: [
      'Up to 48 panels per board, each with an auto shot number, a title and short audio and action notes, reordered, duplicated and deleted in a list; the cap is named when it binds',
      'A 16:9 sketch canvas per panel: pencil and eraser, three ink colors, line widths 2, 4 and 6, undo of the last stroke; the eraser lifts whole strokes, and a frame holds at most 200 strokes, named when it binds',
      'Sketches are stored as vector strokes with normalized coordinates \u2014 capped at 400 points a stroke, named when it binds \u2014 so they redraw at any size and the storage stays small',
      'Shot size select (ECU, CU, MS, WS, EWS), camera move select (Static, Pan, Tilt, Dolly, Handheld, Crane) and a duration from half a second to two minutes in half-second steps',
      'One renderer feeds the live contact-sheet preview, the export and the print pages, so the board you look at is the board you get',
      'One standalone HTML export with zero JavaScript: a title header with the scene name, panel count and total runtime, every sketch redrawn as an inline SVG polyline, everything escaped',
      'Print path: the contact sheet in a page-break-friendly grid on A4 landscape through your browser\u2019s own dialog for the PDF',
      'The board persists under kontivo-storyboard-v1 in this browser only, with a two-step Clear everything, and a six-panel sample scene, Tea at Midnight, loads on first visit',
    ],
  },
]

export const Q21_STORYBOARD_SEO_TITLES: Record<string, string> = {
  storyboard: 'Storyboard Studio — sketch shots, export a contact sheet',
}

export const Q21_STORYBOARD_SEO_DESCRIPTIONS: Record<string, string> = {
  storyboard:
    'Sketch 16:9 panels with the pointer, tag shot size, camera move and duration, and export a zero-JavaScript contact sheet. Saves in this browser; no account.',
}
