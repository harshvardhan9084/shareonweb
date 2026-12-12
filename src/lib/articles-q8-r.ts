import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch R — mind-map, flowchart-maker, color-palette-extractor,
// password-strength, og-preview. Depth pattern follows Q7: what it is, how it
// works in this tab, step-by-step, choosing settings, when it beats the
// alternatives, honest limits, where your content goes, details worth knowing.
// Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_R: Record<string, AppArticle> = {
  // -------------------------------------------------------------- mind-map
  'mind-map': {
    lede: [
      'Mind Map Maker turns an indented outline into a finished map in one paste: indentation becomes depth, the first line becomes the hub, and every level beneath it becomes a branch in its own color. You can just as well build node by node — select a node, press Add child, rename it, drag it anywhere — with the tidy horizontal layout one button away whenever a dragging session turns wild. Undo covers the last 24 states, the map auto-saves in this browser between visits, and a focused node moves with the arrow keys, so mapping does not require a mouse at any step.',
      'Everything happens in this tab. There is no canvas library and no server: one SVG element does the drawing, node boxes are sized from the browser\u2019s own text measurements so every pill fits its label, and exports are real files — SVG for documentation, PNG at 2× for slides — generated on this device. The map persists in this browser\u2019s localStorage, so closing the tab loses nothing, and a second tab open on the same page mirrors every edit as it lands.',
    ],
    sections: [
      {
        heading: 'What Mind Map Maker is for',
        paragraphs: [
          'A mind map is a tree given shapes: one idea in the middle, branches radiating out, sub-branches hanging off each branch. The jobs this page fits are the ones where the thinking matters more than the artifact — dumping a brainstorm into shape, carving a lecture or a book chapter into study notes, planning an article, a launch or a project, breaking a large task into owned pieces. Type, see, rearrange, export: the loop runs in seconds because nothing asks for an account or a sync first.',
          'The map this tool draws is deliberately plain: colored pills, curved connectors, a single root. The plainness is the point — the exported file drops into a README, a slide or a homework document without carrying anyone\u2019s branding with it. Branch colors inherit down the tree, so each top-level thought keeps one color from trunk to leaf, which is what makes a finished map readable at a glance.',
          'What it is not: a collaborative whiteboard. There is no live cursor, no comments, no attachments, no shareable editing link — the map belongs to this browser until you export it. For a solo think-out that is the quicker tool; for a team workshop, a whiteboard app earns its weight.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The layout is a horizontal tidy tree recomputed from the node list on every change. Leaves stack in rows, an internal node centers on the band its children occupy, and depth sets the column, so the map reads left to right: root, branches, leaves. Node widths come from real text measurement — the browser measures each label on a canvas at the exact font the pills use — so a box is exactly as wide as its text, never estimated.',
          'Dragging writes a manual position that wins over the computed spot for that one node; everything around it keeps flowing. Tidy layout clears every manual position at once and lets the algorithm reflow the whole tree. Renaming a node also releases its manual position, so a renamed idea re-docks into the structure rather than drifting with an old arrangement.',
          'Connectors are curves drawn in the branch\u2019s color. Colors are assigned with inheritance in mind: the root wears the house teal, the root\u2019s children cycle through an eight-color palette, and deeper levels inherit their parent\u2019s color. All the ink resolves to real hex values at draw time, per theme — which is why exports match the screen, because the export serializes the live SVG itself.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'The quick start is the Outline \u2192 map button. It opens a box labeled Paste an outline (indentation = depth); type or paste lines, indenting each level — the placeholder shows the shape. Build the map replaces the canvas with your tree; Cancel backs out without touching anything. The Sample map button restores a small demo — a product launch with marketing, build and support branches — whenever you want something to poke at instead of a blank start.',
          'Growing node by node: select any node and a panel opens with its label in an input, a Rename button (Enter works too) and a Child button; the toolbar\u2019s Add child does the same, falling back to the root when nothing is selected. Delete removes the selected branch and everything hanging under it. Under the canvas, a status line keeps a live node count and notes that the map auto-saves on every change.',
          'Exporting is two buttons: SVG downloads mind-map.svg, a vector clone of the live map on white with selection rings and focus hints stripped out; PNG downloads mind-map.png at double size, painted on white for slides. Both render here; neither uploads anything.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The tool has almost no settings, so the real choices are conventions. In the outline, one level of indentation is one level of depth: a single space or a single tab both count, and the two-space indent most outliners paste lands at the same depth. Outline depth is capped at six levels, and labels are kept up to 80 characters while the pill shows roughly the first 34 before an ellipsis — so write labels that survive a trim.',
          'Drag versus tidy is the other recurring choice. Drag when a personal arrangement means something — a priority read top to bottom, a cluster you want adjacent. Tidy when the free-form session has drifted and the canonical tree reading is what you want. Undo covers the last 24 states either way, and a burst of arrow-key nudges counts as one undo step, not one per keypress.',
          'Keyboard work is first-class: every node is focusable, the arrow keys move the focused node in 10-pixel steps, Shift refines the step to a single pixel, and Escape deselects. The node count under the canvas is announced politely to assistive tech as it changes, so the state of the map is not silent for a screen-reader user.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Mind-mapping suites — Miro, XMind, draw.io — are capable and heavy: accounts, workspaces and feature surfaces built for teams. This page fits the solo loop where the map is a means to an end:',
        ],
        list: [
          'Turn lecture notes or meeting minutes into a visual structure without signing up for anything',
          'Draft a talk, article or launch plan as an outline and see the map in the same second',
          'Hand a clean SVG to documentation or a 2× PNG to a slide deck, both generated on this device',
          'Keep planning private by default: the map never leaves this browser unless you export it',
          'Work on a locked-down machine — a work laptop, a library computer — where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'One trade-off deserves its own line before the limits: a tree is a tree. No cross-links between branches, no second root, no freehand — if the thinking needs a graph rather than a hierarchy, a whiteboard or a diagram tool is the honest choice.',
          'The outline paste enforces exactly one root: extra top-level lines — ones without indentation — become children of the first line rather than a forest. If a paste comes out flatter than you meant, the usual cause is lost indentation: some sources strip leading spaces, and every de-indented line lands at the top level. Paste, look at the shape, fix the indents, build again.',
          'Renaming re-docks a node: the rename clears the node\u2019s manual position, which surprises people who dragged a node and then edited its text. Drag it again afterwards, or tidy and rearrange deliberately. If a parent vanishes mid-edit, its children are not lost — orphaned nodes render, docked to the bottom of the canvas, where they can be re-hung or deleted.',
          'Labels longer than 80 characters are trimmed at input; long labels elide on the canvas while their full text stays in the data and the exports. Undo is a window of 24 states, not an infinite history. And if the browser blocks or fills localStorage, the tab keeps working — the map just stops surviving reloads until storage is freed.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The map lives in this browser\u2019s localStorage under one key. Every committed change — add, rename, delete, tidy, a released drag — writes through at once; the frames of a drag in progress stay off the disk until you let go, so a gesture does not hammer storage on its way across the canvas. Nothing about the outline, the labels or the drags is ever sent to a server: the network tab shows nothing but the page itself.',
          'A second tab of the same browser mirrors edits through the browser\u2019s storage events — a quiet hand-off between tabs, not cloud sync; different browsers and devices stay separate. Clearing site data is what deletes a map. The Sample map button replaces the current content with the demo tree, so treat it as a reset rather than an addition.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Exports are honest clones. The SVG is the live element serialized with a content-fitted viewBox and a white background, selection rings and keyboard hints removed, so the file contains the map and nothing else. The PNG is drawn from that SVG at double scale onto white, which is why slide-sized images stay crisp.',
          'Node pills resolve their ink — fill, text, selection ring — to per-theme hex values at draw time, because the export serializes the live SVG verbatim and CSS variables would not survive the trip. That is also why an exported file looks the same in whatever viewer opens it later.',
          'The layout constants show in the result: leaves sit in even rows, siblings keep their column, and the canvas auto-fits its content with a margin, so a growing map never clips — the viewBox expands with it on screen and in the export. File names stay predictable: mind-map.svg and mind-map.png.',
        ],
      },
    ],
  },

  // ------------------------------------------------------- flowchart-maker
  'flowchart-maker': {
    lede: [
      'Diagram & Flowchart Maker gives you the four shapes that actually mean things in a flowchart — a start pill, process boxes, decision diamonds and an end pill — and joins them with arrows you draw by clicking one shape and then the next. Label the branches yes and no, drag anything anywhere, and when a free-form session turns into spaghetti, Tidy restores a clean layered layout in one click. A shape\u2019s box is sized from the real measured width of its label, arrows leave from a shape\u2019s edge rather than its center, and a sample flow is one button away when you would rather edit than start blank.',
      'The diagram is drawn on one SVG element in this tab — no canvas library, no server, nothing to install. Undo covers the last 24 moves, the diagram auto-saves in this browser between visits, and a second tab on the same page mirrors every edit. Exports are honest files: SVG for docs and READMEs, PNG at 2× for slides, both rendered here on a plain white background with the same ink you see on screen.',
    ],
    sections: [
      {
        heading: 'What Diagram & Flowchart Maker is for',
        paragraphs: [
          'Flowcharts earn their keep wherever a process has branches: approval flows with a review step, support triage trees, onboarding checklists with decisions, the happy path and the failure path of an order. The shape vocabulary is small on purpose — start and end pills so a reader knows where to enter and leave, process boxes for the doing, decision diamonds for the asking — because a flowchart\u2019s meaning lives in the shapes, not in the decoration around them.',
          'The built-in sample shows the grammar at work: Customer order flows into Item in stock?, the yes branch goes to Pack & ship and on to Order delivered, the no branch detours to Restock from supplier and loops back to the decision. That loop is the part worth stealing for your own diagrams — real processes cycle, and the tool does not pretend otherwise.',
          'This is a solo drawing tool. There are no swimlanes, no database shapes, no shared cursors and no commenting — the aim is a clean, correct flowchart in minutes, exported as a file that drops straight into a document.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'Every shape and arrow is SVG computed from the data on each change. A shape\u2019s box is sized by measuring its label with the browser\u2019s text metrics — capped and padded per shape type, wider for diamonds — so text fits without guessing. Arrows are computed geometrically: each end starts where the straight line between the two shapes\u2019 centers crosses that shape\u2019s boundary, pulled back slightly so the arrowhead lands on the outline instead of floating inside it.',
          'Clicking an arrow is easy even though arrows are thin, because a fat invisible line runs the arrow\u2019s length just for clicks. The label sits in a small chip at the arrow\u2019s midpoint, and the arrow, its head and its chip all take the theme\u2019s ink — real hex values resolved at draw time for light and dark, which is why exports match the screen.',
          'Tidy is a layered layout, not a shuffle: it finds the entry shapes — start pills first, then anything no arrow points into — walks outward through the arrows assigning each shape a column, and centers each column\u2019s stack. Shapes the walk cannot reach dock at the deepest layer rather than disappearing, and cycles like the sample\u2019s restock loop are handled the same way: the walk simply does not revisit a shape it has already placed.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Pick a shape type in the dropdown — Process box, Decision diamond, Start pill or End pill — and press Add shape. The shape lands below the lowest one with a name like Process — rename me, already selected. Rename it in the panel (the Rename button or Enter), or Delete shape, which removes its arrows with it.',
          'Press Connect and the tool coaches you in a status line: click the source shape first, then the target — the arrow lands there, and pressing the same shape again cancels. Duplicate arrows are refused in both directions, so a double-click cannot invent a parallel edge. Outside Connect mode, clicking an arrow opens its own panel: type the label — yes and no are the classics — press Save label, or Delete arrow.',
          'Tidy when the canvas drifts, Undo when a move was wrong (24 states deep). Export with SVG (flowchart.svg) or PNG (flowchart.png, double size on white). The footer counts what you have — shapes and arrows — and notes the auto-save; the Sample flow button restores the demo at any point.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Shape choice is meaning: readers parse a diamond as a question and expect its arrows labeled, so put decisions where the process actually branches and label both exits. Node labels are kept up to 60 characters and arrow labels up to 24 — enough for yes, no, retry or skip, not for sentences; the canvas elides a shape\u2019s label around 30 characters, so the tightest label that carries the meaning draws best.',
          'Drag when placement means something — keep a loop visibly apart, line up a pipeline — and tidy when you want the canonical layered reading. Tidy respects the arrows, not your drag history: entries go left, later steps go right, and a shape many arrows point into lands wherever its column puts it. Keyboard moves work like the mind map\u2019s: focus a shape, arrow keys move it in 10-pixel steps, Shift refines to a pixel, Escape deselects, and a burst of nudges is one undo step.',
          'Start and end pills are drawn filled and dark so a flow\u2019s entry and exit read instantly; process boxes stay outlined and light, decisions tinted. Leave the pills as terminals and the palette does a quarter of the explaining for you.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Full diagram suites — draw.io, Lucidchart, Miro — are the right call for org charts, network maps and team editing. This page is built for the flowchart that needs to exist today:',
        ],
        list: [
          'Sketch a process or decision tree in minutes, with shapes that mean things rather than naked rectangles',
          'Export an SVG a README or help-center article can embed, crisp at any zoom, generated locally',
          'Produce a 2× PNG for slides without a screenshot-and-crop detour',
          'Edit on a machine where nothing can be installed, with no account between you and the canvas',
          'Keep internal process maps on this device — nothing about your workflow uploads anywhere',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest boundary first: four shape types, straight arrows only (no curved or orthogonal routing), one label per arrow, and no collaboration. Diagrams that need swimlanes, subgraphs or seat-based editing belong in the big tools; flowcharts that need to be clear, correct and finished in one sitting belong here.',
          'Duplicate arrows are refused in both directions between two shapes; to draw a genuine two-way exchange, use two arrows with labels that say which way each one goes. If a straight arrow crosses a shape, drag one of the shapes until it does not — tidy untangles columns, not crossings.',
          'Tidy rearranges by arrow structure, so a diagram you carefully dragged will move — tidy is a reset, and Undo brings your arrangement back if you change your mind. Shapes with no arrows at all are treated as entries or, after the walk, docked at the deepest layer, which is where loose shapes go rather than being dropped.',
          'If the PNG encode fails — rare, but browsers can refuse canvas encoding — a toast says Could not encode the image — try again, and the SVG export remains. If the browser blocks localStorage, editing continues and persistence pauses until storage is freed.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The diagram lives in this browser\u2019s localStorage under one key: shapes, labels, positions and arrows. Committed moves write through at once; drag frames stay off the disk until the pointer is released, and arrow-key nudges persist like released drags. Labels, positions and arrows never touch a server — the network tab shows nothing but the page itself.',
          'A second tab of the same browser mirrors the diagram live through storage events, which makes it a two-pane view rather than collaboration — the last write still wins per tab. Clearing site data deletes the diagram; the Sample flow button replaces the current content with the demo, so it is a reset, not an addition.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The SVG export serializes the live diagram with a content-fitted viewBox and a white background, selection rings stripped; the PNG draws that SVG at double scale onto white. Because the ink resolves to per-theme hex at draw time, both files match what you saw — a dark-theme diagram exports dark-theme ink, which is worth knowing before you drop one into a light document.',
          'Arrows are geometry, not routing: a straight line between shape boundaries with a small trim so heads land on edges. The arrowhead, the line and the label chip are separate drawn pieces, which is why a selected arrow lights up as a whole.',
          'The status line under the canvas counts shapes and arrows, reminds you arrows are clickable for labels, and confirms the auto-save. Between the coach lines in Connect mode, the rename-me placeholder names and the counted footer, the page says what it is doing at every step in plain words.',
        ],
      },
    ],
  },

  // ------------------------------------------------- color-palette-extractor
  'color-palette-extractor': {
    lede: [
      'Drop an image and Color Palette Extractor returns the palette the image actually contains: a median-cut quantizer walks the real pixels, splits the color space on its widest channel again and again, and hands back the dominant colors with exact hex, RGB and HSL — each swatch carrying its share of the frame, sorted by how much of the image it owns. Choose 4 to 16 colors, re-extract on any change, click any value to copy it, and read each swatch\u2019s label comfortably: the text color is picked by the WCAG luminance math, not by eye.',
      'The pixels never leave this tab: the image is decoded and read on a canvas right here, nothing uploads, and large photos are quietly downsampled to a working size so the analysis stays instant. Exports are practical — CSS variables with each color\u2019s share as a comment, a JSON file for design tools, a copy-all hex string — and the share link carries the whole palette in the URL, so you send the exact colors rather than a screenshot of them.',
    ],
    sections: [
      {
        heading: 'What Color Palette Extractor is for',
        paragraphs: [
          'The everyday jobs: pull the brand colors out of a logo, seed a website theme from a photo that already has the mood you want, match a poster to its hero image, or recover the palette of a screenshot of something you like. An eyedropper answers one pixel at a time; a quantizer answers the question people actually ask — what are this image\u2019s colors, and how much of the frame does each own.',
          'The share percentages are the part most tools skip, and they change decisions: a color that owns 40% of the image is a background; one that owns 2% is an accent. The extractor sorts by that share by default, so the reading order is dominance, and the sort can be flipped to hue or lightness when you are building a scale rather than reporting a census.',
          'Three sample gradients — Sunset, Forest and Studio — render locally so there is something to try without hunting for a file. They are honest test images too: smooth gradients show how the quantizer divides a simple space before you trust it with a photograph.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The image is decoded by the browser and drawn onto a local canvas, downsampled first so any photo fits a working cap of 262,144 pixels. From that canvas the tool reads real pixel data and samples it — at most about 100,000 pixels — skipping transparent ones entirely, because a transparent pixel owns no frame space.',
          'Median cut then does the sorting. All sampled pixels start in one box; the box with the widest channel range is split at that channel\u2019s median into two; the split repeats until the requested count is reached or every remaining box is already tight — a channel range under 8 stops the split. Each final bucket reports its mean color, the average of its members, and its share: bucket size over sampled pixels.',
          'The result is sorted by share, converted to hex, RGB and HSL, and each swatch\u2019s label color is chosen by the WCAG relative-luminance formula, so dark text lands on light colors and white on dark. Nothing in that pipeline touches a network: the canvas is local, the math is local, and the palette is computed from the image you loaded and nothing else.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop an image onto the zone, pick a file, or paste one from the clipboard with Ctrl/Cmd+V — PNG, JPG, WebP, GIF and BMP work. The thumbnail appears with the extraction already run; a spinner covers the moment the pixel walk takes on a big image. No image handy: the Sunset, Forest and Studio samples are one click each.',
          'Above the swatches sit the two settings: Colors (4, 6, 8, 10, 12 or 16 — 8 by default) and Sort (Dominance, Hue or Lightness). Changing the count re-extracts automatically; Re-extract reruns on demand. Each swatch copies its hex on click; Copy all hex copies the displayed set as one comma-separated string; CSS variables downloads palette.css and JSON downloads palette.json.',
          'Copy share link puts the palette in the page\u2019s URL as a #pal= list of hex values and copies the address — anyone who opens it sees the same swatches in a read-only view, with a button to head back and extract from their own image.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Color count is the one decision with real consequences. Fewer colors — 4 to 6 — force the cut to merge close shades, which suits posters and brand boards; 8 is the sensible default for photographs; 12 to 16 finds the subtle shifts in a gradient or a landscape but will hand you near-duplicates of a dominant color. Changing the count re-extracts rather than re-sorting, because more boxes genuinely re-divide the space.',
          'Sort changes the reading, not the data. Dominance is the census order; Hue walks the palette around the color wheel for building schemes; Lightness reads dark to light for scales and ramps. Everything downstream — the grid, copy-all, the CSS and JSON exports — follows the displayed order, so what you copy is what you see.',
          'The share percentages report the sampled pixels, and the CSS export writes each color\u2019s share as a comment beside its variable — a small honesty marker for whoever inherits the file. The JSON adds RGB and HSL strings and each share to one decimal place.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A screenshot plus an eyedropper answers one pixel; design apps bury extraction behind subscriptions; upload-based extractors ask you to send the image away. This page fits the jobs where the image and the palette should both stay put:',
        ],
        list: [
          'Pull brand colors from a logo before the brand guide is written',
          'Seed a site or app theme from a photo, then paste the CSS variables straight into a stylesheet',
          'Check what a hero image will actually contribute to a page\u2019s palette before committing to it',
          'Share an exact palette with a link that carries the hex values, not a compressed screenshot of swatches',
          'Do it on a phone or a locked-down work machine — the image never leaves the device',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'One boundary before the failure modes: the tool reports, it does not design. There are no locks, no shade ramps, no adjustments — extraction hands you the census, and palette engineering happens in a design tool afterwards.',
          'Images that yield nothing say so: No distinct colors could be pulled from this image — it may be fully transparent or empty — and the count can be changed and re-extracted without re-uploading. A file that is not an image is refused with the formats that work; one that fails to decode says that too; and a read error names restricted sources and corruption as the likely causes.',
          'Downsampling is the honest cost of instant analysis: a wide photo is read at its downsampled working size, so a detail covering a handful of full-resolution pixels may not survive to influence the palette. For logos and flat art the effect is nil; for photographs it can shift a marginal swatch.',
          'Heavily compressed images can produce muddy mid-swatches between two real colors, because the quantizer averages each bucket; raising the count usually separates them. The ceiling is 16 swatches — palettes beyond that are an editing job, not an extraction one.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The image is decoded and read on a canvas inside this tab; the pixels, the palette and the exports never touch a server. The only thing that persists is small and deliberate: your Colors and Sort choices are remembered in this browser under one settings key, so the next extraction starts where the last left off. The image itself and the palette are tab state — gone when the tab closes.',
          'Share links carry the palette in the URL fragment — the #pal= hex list — and nothing else: no image, no server round-trip, nothing uploaded to make the link. Opening such a link renders a read-only view computed from the hash in the recipient\u2019s own tab; the RGB and HSL values there are re-derived from the hex by plain arithmetic, and the dominance percentages are left out rather than guessed, because the link does not carry them.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The share-link format is strict on purpose: up to 16 swatches, each a six-digit hex (three-digit shorthand is accepted and expanded), and one broken entry invalidates the whole link rather than silently dropping a color. A malformed or foreign hash is ignored, and the page behaves exactly as if no link was pasted.',
          'Copy feedback is honest: a swatch\u2019s check mark appears only when the hex actually reached the clipboard — the async clipboard API first, a legacy fallback where it is rejected — and a failed copy of the larger exports says so in words instead of pretending.',
          'Behind the scenes, every intake bumps a load generation, so a slow decode from a previous image can never repaint its palette under a newer one — drop images in quick succession and the palette always belongs to the image on screen. The palette.css file names its variables --palette-1 and up, each with its share as a trailing comment, ready to paste into a stylesheet\u2019s :root.',
        ],
      },
    ],
  },

  // ------------------------------------------------------- password-strength
  'password-strength': {
    lede: [
      'Type a password and the Password Strength Analyzer shows the real math instead of a color bar alone: character-pool entropy as the floor, then the pattern penalties where real passwords die — a common-password dictionary (checked against the de-leeted form too, so substitutions fool nothing), keyboard walks like qwerty, repeats and sequences, years and dates — each finding priced in the bits it costs. The result is an honest guesses estimate and a crack-time table at two attacker speeds: a throttled web login and a serious offline rig.',
      'Every number is computed in this tab as you type: no network calls, no storage, no account — paste a password from your manager and the network log stays empty. The findings are ranked with the costliest first, a copyable checklist says what to change first, and a Generate a stronger one button builds a 16-character replacement locally and hands it to the site\u2019s password generator. What the tool will not do is pretend to know more than the math: it never queries breach databases.',
    ],
    sections: [
      {
        heading: 'What the Password Strength Analyzer is for',
        paragraphs: [
          'Two moments: choosing a password, and learning what made the last one weak. Before you commit a new password or a passphrase, paste it here and read the findings rather than absorbing a vague score — the tool names the exact pattern that costs the most, which is the part that changes behavior. It is also a quiet teacher: after a few analyses you start spotting keyboard walks and year suffixes in the wild and rejecting them yourself.',
          'It answers \u201Chow strong is this?\u201D honestly and locally: entropy from the character pool, penalties on top, crack-time estimates at a throttled web login and at an offline attack. What it does not answer is \u201Chas this leaked?\u201D — that needs a breach database, which would mean sending the password or something derived from it to a server, and this tool deliberately does neither.',
          'Managers rate passwords too, at creation time, against their own rules. This one is product-agnostic: it judges the string in front of it, explains itself, and works in any browser tab without an install — including the moment you are staring at a signup form wondering whether the passphrase you just invented is good enough.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The floor is character-pool entropy: lowercase adds 26, uppercase 26, digits 10 and symbols 33 to the pool, and entropy is length times the log base two of the pool. Then the penalties stack, in order. A hit on the built-in common-password list — exact or reversed, checked against the de-leeted form as well — caps the estimate near zero, because a password on every leak\u2019s first page is cracked instantly however long it looks.',
          'Keyboard walks — five-character runs along the qwerty, asdf, zxcvbn and number rows or the qaz column, forward or backward — cost roughly 40% of the remaining bits; three or more of the same character in a row cost a quarter; sequence runs like 123 or abc cost 30%; a year between 1980 and 2039 costs 8 flat bits; a password under 12 characters, or one drawn from a single character class, is flagged with its own finding. Each finding states its cost, and the list is sorted so the most expensive weakness reads first.',
          'The final score bands the result: under 20 bits is Very weak, under 36 Weak, under 52 Fair, under 72 Strong, and everything at or above 72 is Very strong. Crack time is the average case — half the keyspace — at 100 guesses per second for a throttled web login and 100 billion per second for a stolen hash on serious GPUs. Entropy beyond 128 bits is capped for that table so the numbers stay finite; the badge above still shows the true figure.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Type or paste into the field — analysis runs on every keystroke, entirely in this tab — and use the eye toggle to switch between hidden and shown. Above the bar sit the badges: the strength label from Very weak to Very strong, the entropy in bits, the length, and the size of the character pool. Four numbers that describe the password rather than judging it.',
          'The What it would cost an attacker table shows the two crack times side by side, with the speeds stated under each. Below it, What costs you the most, first lists the findings with their explanations; Copy checklist puts the whole list on the clipboard as bullet lines to take to whatever needs fixing. If there are no findings, the page says exactly that: the remaining strength is just length times pool, which is how it should be.',
          'Generate a stronger one builds a 16-character password locally — upper case, digits and symbols, ambiguous characters excluded — and opens the site\u2019s password generator with it, so the replacement is one click away from being saved where passwords belong: a manager, not a sticky note.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The analyzer has no strength dial to tune — by design; a checker with knobs invites gaming the knobs. The interactive surface is small and worth knowing: the eye toggle for show and hide (handy when pasting from a manager so you can confirm what landed), an input cap of 128 characters, and the reuse advisory that stays dismissed for the rest of the session once you close it.',
          'Reading the crack table well matters more than any setting: both figures are average-case estimates at the stated speeds, not guarantees about any real site\u2019s defenses. A throttled web login at 100 guesses per second models a site that slows repeated attempts; the offline figure of 100 billion per second models a stolen database attacked with serious GPUs. The gap between the two numbers is the argument for unique passwords everywhere — you cannot choose which side of that table an attacker gets.',
          'Act on the checklist in cost order: replace dictionary hits and reversed hits outright, break walks and sequences, drop years, add length. Length is the cheapest strength — every character multiplies the work — which is why a four-or-five-word passphrase with nothing else wrong with it outranks a short password full of clever substitutions.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Online strength checkers mostly come in two shapes: score bars with no explanation, or breach checkers that need your password — or a derivative of it — to travel somewhere. This one takes neither path:',
        ],
        list: [
          'Explains every penalty in words and bits, so the lesson transfers to the next password you invent',
          'Runs entirely in this tab — the password never crosses the network, which matters precisely when the password is valuable',
          'Prices crack time at two attacker speeds instead of one optimistic number',
          'Names the specific patterns — walks, repeats, sequences, years, leetspeak — that rule-of-thumb checkers round off into a color',
          'Works offline, on any machine, with nothing installed and no account',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest boundary, stated on the page itself: this tool checks strength only and never queries breach databases, so it cannot tell you whether a password has already appeared in a leak. Strength is half the defense; uniqueness and two-factor authentication are the other half, and the advisory at the bottom of the page says as much.',
          'The built-in dictionary is the visible limit: it catches the passwords that fail first in every real leak, but a personal phrase — a band name plus a birthday — is not on any list and scores as plain entropy unless a pattern penalty catches it. Absence of findings is not proof of safety, only proof of no known pattern.',
          'Crack times are estimates: average-case at the two stated speeds, capped at 128 bits for display so the table stays finite — the entropy badge keeps the true figure, and a note under the table says the capped numbers are a floor. They model an attacker who wants your specific password; they do not model a site\u2019s rate limits, lockouts or two-factor prompts, which change the real world without changing the math.',
          'The input accepts up to 128 characters; paste is fine, and analysis stays instant because the work is arithmetic, not network. If a score looks harsher than expected, read the findings — the penalties, not the length, are usually what moved the band.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Everything is computed in this tab as you type: the password never leaves the device, nothing is stored between visits, and the network log stays empty. The tool avoids even the localStorage habits of its neighbors — close the tab and the analysis is gone, because it was never anywhere else.',
          'One deliberate exception, stated so there are no surprises: Generate a stronger one writes the newly generated suggestion — not the password you typed — into this tab\u2019s sessionStorage, so the password generator tool can pick it up when it opens; that handoff clears with the tab. Dismissing the reuse advisory is remembered in memory for the session, not on disk.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The leetspeak check runs both ways the dictionary does: the de-leeted form of your password is checked against the list alongside the original, so substitutions like @ for a or 0 for o fool exactly nothing. Reversed hits are caught the same way — crackers try reversals the same second they try the original.',
          'The strength bands are entropy thresholds, which is why the score moves as you fix things: a finding that costs a few bits can move a password across a band, and the badges — bits, length, pool size — show the moving parts separately so you can see what changed.',
          'The checklist the copy button produces is plain bullet lines — finding, then explanation — formatted to paste into a ticket, a note or a message to whoever owns the weak password. And the advisory at the bottom is the tool\u2019s only lecture: never reuse, prefer long passphrases, let a manager remember, turn on two-factor — strength is only half of the real-world defense.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- og-preview
  'og-preview': {
    lede: [
      'Paste a link and Open Graph Preview shows what it will look like when someone shares it: a large Facebook/WhatsApp/LinkedIn-style card, an X summary card and a Slack unfurl, all rendered from the page\u2019s real Open Graph tags. A tag inspector lists og:title, og:description, og:image, og:url, og:type and og:site_name with present and missing badges, flags the fix-first gaps, draws missing values as dashed slots instead of blank boxes, and copies the whole tag set as JSON.',
      'The rendering, the inspector and the JSON copy all run in this tab. The one exception is the fetch itself: a browser is not allowed to read another site\u2019s pages directly, so the URL you paste goes to ShareOnWeb\u2019s server once — the public HTML is read, and only the social-card tags come back. Meta tags only, nothing logged, nothing stored. After that single fetch, everything you see is computed and drawn here.',
    ],
    sections: [
      {
        heading: 'What Open Graph Preview is for',
        paragraphs: [
          'The moment before you post a link anywhere: a blog post headed for Slack, a product page headed for X, a doc someone will drop into a group chat. Networks render shared links as cards built from Open Graph tags, and the failure modes are silent — no og:image and most networks show a bare link; a missing og:title and they guess from the page. This page makes the card visible before the audience is.',
          'The tag inspector is the diagnostic half: every tracked tag gets a present or missing badge, and the two that break shares worst — og:title and og:image — are flagged fix-first with a plain-language reason when they are missing. Missing values render as dashed not-set slots in the previews rather than quiet blanks, so a gap is visible instead of producing an empty-looking card.',
          'It is also a redirect checker in passing: the fetch follows up to three redirects with every hop validated, so a URL that bounces to somewhere unfetchable is caught here, with the reason, rather than by the first person who shares it.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'Pressing Fetch preview sends one GET to /api/og-preview with your URL. The server side is guarded like the classic foot-gun it is: only public http(s) URLs are accepted — private, loopback and link-local addresses are refused — redirects are followed manually up to three times with every hop re-validated, each hop gets an 8-second timeout, and at most 1 MB of the response is read, because tags almost always live in the first kilobytes. Non-HTML answers are refused with a clear error.',
          'From the served HTML the fetcher reads the social-card tags with practical fallbacks: the title falls back to the page\u2019s <title> when og:title is absent, the description to the plain meta description, the image to twitter:image. Relative image, URL and favicon values are resolved against the final page address. The response carries title, description, image, site name, type, URL and favicon — every one of them allowed to be null, and the previews treat null as not set rather than inventing text.',
          'The extraction reads the HTML as the server serves it: tags injected by JavaScript after load are not seen, because the fetcher does not run the page\u2019s scripts. Server-rendered tags — which is what share crawlers read too — are exactly what lands here, which makes the preview an honest model of what the networks will get.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste the link — example.com/article is enough, and https:// is added when the scheme is missing — then press Fetch preview. A Fetched line confirms the exact URL used. Three preview cards render: the Facebook/WhatsApp/LinkedIn large card with og:image at 1.91:1, the X compact summary card, and the Slack unfurl with the site\u2019s favicon.',
          'A platform toggle at the top reframes one card to per-network proportions — Google (a text snippet without an image card), X (image at 2:1), Facebook and LinkedIn (1.91:1, LinkedIn with a tighter center crop and shorter text) — labeled approximate, because each network renders its own final card. The tag inspector below lists every tracked tag with its status and value; Copy JSON puts the whole set on the clipboard, and Open page opens the fetched URL in a new tab.',
          'Fix-first notes appear inline where they matter: a missing og:title or og:image carries a warning saying what breaks without it — networks guess from the page title, or show a plain link instead of a card. Fix the page, fetch again; nothing is cached, so every fetch is fresh.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The tool remembers exactly one preference in this browser: which platform frame you last looked at. The URL you check is per-visit input — typed or pasted each time, never stored — so the page starts clean, and switching platforms never re-fetches; all four frames read the same one tag set.',
          'Reading the badges: present means the tag was published, missing means it was not, and the assumed and fallback statuses describe what the previews use rather than what the page declares. The twitter:card row is marked assumed because this checker does not read it — the X preview infers summary_large_image or summary from og:image — and twitter:title is marked fallback because it falls back to og:title when absent. A footer under the table says the same, so the badges cannot be misread as page content.',
          'One warning renders itself: if the og:image URL is served over http, the page warns that browsers on https pages may block it — the mixed-content trap that breaks otherwise correct cards. An image that fails to load in the preview gets its own message too, distinguishing a broken tag from a missing one.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Every network ships its own debugger, and each answers for its own card only. This page is the pre-flight check that fits between writing the tags and running the per-network inspectors:',
        ],
        list: [
          'See four networks\u2019 proportions from one fetch, side by side, instead of four tools',
          'Get a present and missing audit of the og: tags with fix-first notes, not just a picture of one card',
          'Catch redirect chains and unfetchable targets with plain-language errors before the audience does',
          'Copy the whole tag set as JSON for the pull request that adds the tags, or for a bug report',
          'Check a link without pasting it into a live chat to see what happens',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest boundary, printed on the page: the proportions and truncation are approximations, and each network renders its own final card — verify with the platform\u2019s own inspector before shipping anything high-stakes. What this page guarantees is the input side: the tags are real, the gaps are visible, and the fetch behaves.',
          'Errors are named, not guessed: a URL that is not fetchable public http(s) is refused; a redirect to somewhere unfetchable is refused with the reason; a page that answers an HTTP error surfaces the code; a non-HTML answer is refused; a page that loads but publishes no social-card tags at all gets its own message; more than three redirects stops with a clear error. The browser-side watchdog gives up at 20 seconds; the server\u2019s own timeout per hop is 8.',
          'A preview where the image box says the og:image did not load is a different failure from a missing tag: the tag exists, but the image URL is broken, blocked or slow — and your browser, not the server, is what loads preview images from the site. The Open page button puts the source one click away.',
          'JavaScript-only tags are invisible here: the fetcher reads served HTML without running scripts, which mirrors what share crawlers do but will not reflect a page that sets its tags client-side after load. If a site you control shows tags in a browser but nothing here, that is the likely reason.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The URL you paste travels once, to ShareOnWeb\u2019s own /api/og-preview, for that one fetch. The response is the public meta tags and nothing else; the page itself is never proxied to you, nothing is cached, and nothing is stored — the answer is marked no-store and the fetch is per request. There is no record of what was checked.',
          'In this browser, only the platform choice persists, under one small settings key; the URL is per-visit and remembered nowhere. The preview images and favicons are loaded directly from the source site by your browser — a normal image request the site can see, from you, exactly as on any page that displays the image.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The fallback chain is worth knowing when you edit tags: the title falls back to the <title> tag, the description to the plain meta description, the image to twitter:image — so a page can render a card with zero og: tags, which is why a present badge on og:title and og:image is the real test rather than a card having appeared.',
          'The JSON copy includes the derived twitter pair — twitter:card inferred from og:image and twitter:title from the title — clearly the checker\u2019s reading rather than the page\u2019s declaration. The inspector\u2019s value column shows the full, absolutized values: relative image paths are resolved against the final URL, so what you copy is what a crawler would see.',
          'The dashed not-set slots, the fetched-URL line and the assumed-fallback footer exist for one reason: a link preview fails silently everywhere else, so this page refuses to render silence. Empty value, missing tag, broken image, wrong content type — each says its name in words where a blank box would have stood.',
        ],
      },
    ],
  },
}
