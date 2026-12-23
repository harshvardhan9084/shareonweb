import type { AppDef } from '@/lib/registry'

// Q21's floor plan tool. The round checked the full 279-tool catalog, and
// the neighbors were checked and named before anything was written:
// Wireframe Studio draws UI screens (pixels, not meters), Schema Studio
// draws databases, Poster Studio draws print art, and Overlap Check tests
// list overlaps — nothing draws a physical room at real scale, so the job
// was unclaimed. This one draws the room you have to furnish.

export const Q21_FLOOR_PLAN_APPS: AppDef[] = [
  {
    id: 'floor-plan',
    name: 'Floor Plan Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Draw one room at real scale, furnish it from a library of real dimensions, and export a to-scale SVG or PNG.',
    description:
      'Floor Plan Studio draws the room the furniture has to fit into. The room panel sets width and depth in meters or feet \u2014 feet read back as ft-in labels to the nearest inch, and the math stays centimeters underneath \u2014 capped at 30 \u00d7 30 m, and the plan renders on a board with a light 10 cm grid, walls as strokes, and the area and perimeter computed live in m\u00b2 or ft\u00b2. A 23-piece library carries real standard dimensions \u2014 bed 160 \u00d7 200, sofa 220 \u00d7 90, bathtub 170 \u00d7 75 \u2014 grouped by room and added by click. On the board, pieces drag with pointer events, snap to the 10 cm grid, rotate in 90\u00b0 steps, duplicate and delete, and a live readout names the selected piece with its size, x/y position and rotation; when two footprints intersect, both tint amber and the page counts them, computed from the rotated footprints, with rugs and wall-mounted strips exempt and the page saying why. One renderer feeds every consumer: the live board, an SVG export true to scale (1 unit = 1 cm) with wall dimensions, furniture labels and a scale bar, and a canvas PNG drawn at 2x \u2014 plus a print path through the browser\u2019s own dialog, so the plan you look at is the plan you get. Up to 60 pieces per plan, with the cap named when it binds. The plan persists under kontivo-floor-plan-v1 in this browser: no account, no sync. The neighbors are named: Wireframe Studio draws UI screens in pixels, Schema Studio draws databases, Poster Studio draws print art, and Overlap Check tests list overlaps \u2014 this one draws the physical room, at real scale.',
    icon: 'pencil-ruler',
    intents: [
      'floor plan tool online free',
      'room layout planner no signup',
      'furniture placement tool with dimensions',
      'draw a room to scale in browser',
      'floor plan maker free download svg',
      '2d room designer no account',
      'apartment layout planner online',
    ],
    features: [
      'One room at real scale: width and depth in meters or feet \u2014 feet read back as ft-in labels while the math stays in centimeters \u2014 capped at 30 \u00d7 30 m, with area and perimeter computed live in m\u00b2 or ft\u00b2',
      'A 23-piece furniture library with real standard dimensions in centimeters \u2014 bed 160 \u00d7 200, sofa 220 \u00d7 90, bathtub 170 \u00d7 75 \u2014 grouped by room and added by click',
      'Pieces drag with pointer events, snap to the 10 cm grid, clamp inside the walls, rotate in 90\u00b0 steps, duplicate and delete; a live readout names the selected piece with size, x/y position and rotation',
      'Overlap warnings computed from the rotated footprints: clashing pieces tint amber with a live count; rugs and wall-mounted door and window strips are exempt, and the page says why',
      'One renderer, three consumers: the live board, an SVG export true to scale (1 unit = 1 cm) with wall dimensions, furniture labels and a scale bar, and a canvas PNG drawn at 2x \u2014 plus a print path through the browser\u2019s own dialog',
      'Up to 60 pieces per plan; the cap is named when it binds, and positions persist with the plan',
      'The plan persists under kontivo-floor-plan-v1 in this browser only, with a two-step Clear everything',
      'A furnished studio flat (5.5 \u00d7 4.2 m) loads on first visit so the shape is visible before you place a thing',
    ],
  },
]

export const Q21_FLOOR_PLAN_SEO_TITLES: Record<string, string> = {
  'floor-plan': 'Floor Plan Studio — draw a room to scale, export SVG and PNG',
}

export const Q21_FLOOR_PLAN_SEO_DESCRIPTIONS: Record<string, string> = {
  'floor-plan':
    'Draw one room at real scale with a 23-piece furniture library, drag and rotate on a 10 cm grid, and export a to-scale SVG, a PNG or print. Saves in this browser.',
}
