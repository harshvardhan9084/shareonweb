import type { AppDef } from '@/lib/registry'

// Q19 — fifth tool, the pre-build sketch. Wireframe Studio joins the round
// with a job nobody owned: sketching the screens before the build. The
// candidate was checked against the full 269-tool catalog first, and the two
// near-collisions were settled by ownership rather than feature lists:
// Flowchart Maker owns logic shapes (boxes, diamonds, arrows, decisions), and
// the live Canvas room owns drawing together, so a wireframe tool that grew
// flow arrows or a shared board would be duplication, not derivation. What
// survived is the stencil editor: twelve lo-fi UI parts placed on a snapped
// 8 px grid, up to eight frames as tabs on one board, a fifty-step undo, and
// one geometry model feeding both the SVG and the 2x PNG export, so the files
// cannot drift from the screen. It persists under kontivo-wireframe-v1 like
// the other builders do, because screens worth sketching are work worth
// keeping, and a sample flow loads on the first visit so the shape of the
// thing is visible before anything is placed.

export const Q19_WIREFRAME_APPS: AppDef[] = [
  {
    id: 'wireframe-studio',
    name: 'Wireframe Studio',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline: 'Lo-fi UI wireframes from real stencils: browser frames, nav bars, buttons and image boxes on a snapped grid, exported as crisp SVG.',
    description:
      'Wireframe Studio is the pre-build sketch. Twelve lo-fi stencils, the browser window with its chrome dots, a top nav bar, hero heading lines, paragraph lines, buttons, input fields, the image box with its X, cards, list rows, the avatar circle, a footer bar and a plain spacer, land on an 800 by 600 frame that snaps everything to an 8 px grid. Click a stencil and then the board, or drag one straight from the palette; drag to move, pull the corner handle to resize (every stencil has a named minimum), duplicate, remove, and undo up to fifty steps with the button or Ctrl+Z. Up to eight frames live as tabs on one board so a small flow reads in order, and each frame’s label prints above its frame in the export. Both exports come from one geometry model: the SVG is real vector, rect, line, circle and text, crisp at any size, and the PNG rasterizes the same primitives at 2x. Grayscale is the discipline: one accent marks the selection and nothing else. The board persists under kontivo-wireframe-v1 in this browser only, a sample flow loads on the first visit, and Clear everything wipes the key. Derived, not duplicated: Flowchart Maker models the logic, the Canvas room draws together, this one sketches the screens before the build.',
    icon: 'pen-tool',
    intents: [
      'wireframe tool free',
      'ui wireframe online',
      'app wireframe maker',
      'website wireframe template',
      'low fidelity wireframes',
      'wireframe to svg',
      'quick ui sketch tool',
    ],
    features: [
      'Twelve lo-fi stencils: browser frame, nav bar, heading and paragraph lines, buttons, inputs, image boxes, cards, list rows, avatar, footer and spacer, grayscale on purpose',
      'Click to place, drag to move, corner handles to resize, snap to an 8 px grid, with a 50-step undo',
      'Up to eight frames per board as tabs, so a small flow fits on one page',
      'SVG export that stays crisp at any size, plus a PNG at 2x, both serialized from one geometry model',
      'The board persists under kontivo-wireframe-v1 in this browser only, with a two-step Clear everything',
      'Derived, not duplicated: Flowchart Maker models logic, the live Canvas room draws together, this one sketches the screens before the build',
    ],
  },
]

export const Q19_WIREFRAME_SEO_TITLES: Record<string, string> = {
  'wireframe-studio': 'Wireframe Studio — lo-fi UI wireframes exported as crisp SVG',
}

export const Q19_WIREFRAME_SEO_DESCRIPTIONS: Record<string, string> = {
  'wireframe-studio':
    'Place real UI stencils on an 8 px grid across up to eight frames, undo freely, and export crisp SVG or 2x PNG. The board saves in this browser; nothing uploads.',
}
