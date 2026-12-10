import type { AppDef } from '@/lib/registry'

// Q2 image-category growth — eight on-device canvas tools. Every one takes
// images in, shows a live proof (or composed sheet) before any download, and
// keeps its control settings in this browser. The pixels never leave the
// device: each tool renders through the browser's own Canvas API and encoders.

export const IMAGE_TOOLS_APPS: AppDef[] = [
  {
    id: 'duotone',
    name: 'Duotone',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Map a photo onto two colors — a shadow tone and a highlight tone — with a strength dial.',
    description:
      'Duotone rewrites every pixel from its luminance: dark areas take the shadow color, bright areas take the highlight color, and a strength slider blends the effect back toward the original. Four presets (Noir, Sepia, Cyan, Forest) set both colors in one click. The whole map runs on the browser Canvas in this tab, with a live before/after proof before anything is saved.',
    icon: 'palette',
    intents: [
      'duotone effect',
      'two color photo effect',
      'duotone image maker',
      'tint a photo two colors',
      'duotone filter online',
      'black and white tint photo',
      'poster two color look',
    ],
    features: [
      'Two color pickers — one for shadows, one for highlights',
      'Strength slider blends from the original grayscale to the full duotone',
      'Noir, Sepia, Cyan and Forest presets set both colors at once',
      'Live before/after proof re-renders on every change',
      'PNG, JPEG or WebP export with a quality slider',
      'Everything runs on this device — the image never uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample generated in the tab',
      'Pick two colors (or a preset) and set the strength',
      'Download the duotone the live proof showed you',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'posterize',
    name: 'Posterize',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Snap every color channel to flat levels — the screenprint look, live before you save.',
    description:
      'Posterize reduces each red, green and blue channel to a fixed number of evenly spaced values, collapsing smooth gradients into flat tonal bands. Two levels per channel is harsh black-and-white; sixteen is nearly continuous. The reduction is plain per-pixel math on the browser Canvas in this tab — a live before/after proof re-renders with every slider move, and the download matches it exactly.',
    icon: 'layers',
    intents: [
      'posterize image',
      'poster effect photo',
      'reduce colors in image',
      'flat color look photo',
      'screenprint effect online',
      'banding effect photo',
      'posterize online free',
    ],
    features: [
      'Levels slider from 2 to 16 per channel',
      'Alpha is never touched — cutouts keep their transparency',
      'Live before/after proof re-renders on every change',
      'PNG, JPEG or WebP export with a quality slider',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample generated in the tab',
      'Set the levels per channel and watch the proof re-render',
      'Download the posterized result the proof showed you',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'vignette',
    name: 'Vignette',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Ease the frame edges into shadow or tint — radius, softness and color under your control.',
    description:
      'Vignette blends the frame edges toward a chosen color with a smooth radial falloff: an inner radius where pixels stay untouched, a softness span where the falloff eases in and out, and a strength cap at the farthest corner. Black darkens the edges; any other color tints them. The falloff is computed per pixel on the browser Canvas in this tab, and a live before/after proof re-renders on every change.',
    icon: 'circle-dot',
    intents: [
      'vignette effect',
      'add vignette to photo',
      'soft edge photo effect',
      'darken photo edges',
      'lens vignette online',
      'faded print edges photo',
      'vignette maker free',
    ],
    features: [
      'Strength, inner radius and softness sliders with honest ranges',
      'Any vignette color — black darkens, warm browns give a faded print',
      'Smooth falloff (smoothstep) — no hard rings',
      'Live before/after proof re-renders on every change',
      'PNG, JPEG or WebP export with a quality slider',
      'Everything runs on this device — the image never uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample generated in the tab',
      'Set strength, inner radius, softness and the vignette color',
      'Download the result the live proof rendered',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'film-grain',
    name: 'Film Grain',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Add seeded, reproducible grain — monochrome or color noise, coarse or fine.',
    description:
      'Film grain adds noise around every pixel the honest way: a seeded PRNG (mulberry32) drives the speckle pattern, so the same seed re-renders the exact same grain and a saved look stays reproducible. Monochrome grain drives all three channels with one noise value; color noise gives each channel its own. Block size 1–3 px sets how coarse the emulsion reads. The pass runs on the browser Canvas in this tab with a live proof before download.',
    icon: 'sparkles',
    intents: [
      'film grain effect',
      'add noise to photo',
      'analog film look online',
      'grainy photo effect',
      'retro grain filter',
      'reproducible grain seed',
      'photo noise overlay',
    ],
    features: [
      'Intensity slider and 1–3 px grain block size',
      'Monochrome or per-channel color noise',
      'Seeded noise — the same seed re-renders the same grain',
      'Live before/after proof re-renders on every change',
      'PNG, JPEG or WebP export with a quality slider',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample generated in the tab',
      'Set intensity, grain size, mono or color, and a seed',
      'Download the grained result the live proof rendered',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'auto-crop',
    name: 'Auto Crop',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Detect a uniform border and trim it — with an editable rectangle and honest detection.',
    description:
      'Auto Crop samples the four corners, walks rows and columns inward while every pixel stays within tolerance of that reference color, and shows the detected rectangle on the preview — dimmed outside, outlined inside. The X/Y/W/H fields are always editable, and editing one honestly switches the tool to manual until Re-detect is pressed. When no border matches, it says so plainly. The scan and crop run on the browser Canvas in this tab, with a live cropped-versus-original proof.',
    icon: 'frame',
    intents: [
      'auto crop image',
      'trim white border photo',
      'remove image border online',
      'crop uniform background',
      'auto trim screenshot margins',
      'scan border crop tool',
      'autocrop free online',
    ],
    features: [
      'Corner-sampled border detection with a 0–60 tolerance slider',
      'Optional color match — pick the border color yourself',
      'Editable X/Y/W/H fields with honest manual/auto state',
      'Detection failures are reported plainly, never faked',
      'Live cropped-vs-original proof before download',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample with its flat border',
      'Set the tolerance (or a match color) and check the rectangle',
      'Download the cropped result the live proof rendered',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'blur-region',
    name: 'Blur Region',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Draw rectangles over what must hide — blur, pixelate or black out exactly those regions.',
    description:
      'Blur Region lets you drag rectangles on the preview and choose how each one is destroyed: blur (with a box-blur fallback on browsers without canvas filters), pixelate (collapsed to 1/12 size and re-scaled), or solid black redaction. The export composites exactly the listed regions — nothing more, nothing less — and the live proof renders those composites before any download. Drawing and compositing run on the browser Canvas in this tab; nothing uploads.',
    icon: 'image-minus',
    intents: [
      'blur part of image',
      'redact image online',
      'pixelate region photo',
      'blur faces in photo',
      'black out image area',
      'hide license plate photo',
      'censor part of screenshot',
    ],
    features: [
      'Drag rectangles on the preview; every row is switchable and removable',
      'Blur (4–24 px), pixelate (1/12 blocks) or solid redaction per region',
      'Honest fallback note when canvas filters are unsupported',
      'The export applies exactly the listed regions',
      'Live original-vs-redacted proof before download',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop one image, or try the sample with a plate to redact',
      'Drag rectangles and pick an effect for each one',
      'Download the composite the live proof rendered',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 25 MP is downscaled first, so the tab stays responsive.',
  },
  {
    id: 'image-blend',
    name: 'Image Blend',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Combine two images with multiply, screen, overlay, difference, lighten or darken.',
    description:
      'Image Blend takes a base image and a layer image, scales the layer to cover the base frame, and combines them with a classic per-channel blend mode plus an opacity slider. The result always comes out at the base size, and the blend is plain per-pixel math on the browser Canvas in this tab — no filters, no servers. The live render runs through the same encode path as the download, so the result card shows exactly what gets saved.',
    icon: 'shapes',
    intents: [
      'blend two images',
      'multiply blend online',
      'overlay two photos',
      'screen blend mode online',
      'difference blend images',
      'combine images with opacity',
      'image blend mode tool',
    ],
    features: [
      'Six blend modes with one honest line explaining each',
      'Layer opacity slider — from base untouched to full blend',
      'Layer is cover-cropped into the base frame, never stretched',
      'Base capped at 12 MP so the pixel pass stays responsive',
      'Live result render through the download encode path',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop a base image and a layer image (samples included)',
      'Pick a blend mode and set the layer opacity',
      'Download the blended result the card rendered',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused; the base is downscaled to 12 MP first so the blend pass stays quick.',
  },
  {
    id: 'sticker-sheet',
    name: 'Sticker Sheet',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Lay up to 20 images out on one print-ready grid — cell size, gap, margin and labels.',
    description:
      'Sticker Sheet composes your images into one printable PNG: choose the cell size, column count, gap, margin, background and whether cells get rounded corners or small index labels. Every cell is one of your images, cover-cropped to fill the cell, so nothing is squashed. The live preview composes the exact sheet the export saves, all on the browser Canvas in this tab.',
    icon: 'smile',
    intents: [
      'sticker sheet maker',
      'contact sheet generator',
      'image grid layout print',
      'sticker print sheet png',
      'photo grid composer',
      'arrange images in a grid',
      'printable sticker layout',
    ],
    features: [
      'One to twenty images per sheet, added or removed freely',
      'Cell sizes 128/256/384 px, columns 2–6, gap and margin controls',
      'Transparent, white or custom background — PNG keeps transparency',
      'Rounded corners and index labels as toggles',
      'Live sheet preview matches the export exactly',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Drop one to twenty images, or add the sample a few times',
      'Tune cell size, columns, gap, margin, background and labels',
      'Download the sheet PNG the preview composed',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Images over 100 MP are refused and anything over 12 MP is downscaled first — cells never use more pixels than that anyway.',
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const IMAGE_TOOLS_SEO_TITLES: Record<string, string> = {
  duotone: 'Duotone Effect — Two-Color Photos In Your Browser',
  posterize: 'Posterize Image — Flat Color Levels In Your Browser',
  vignette: 'Vignette Effect — Soft Photo Edges In Your Browser',
  'film-grain': 'Film Grain Effect — Seeded Photo Noise In-Browser',
  'auto-crop': 'Auto Crop Image — Trim Uniform Borders In-Browser',
  'blur-region': 'Blur Image Regions — Redact, Pixelate Or Black Out',
  'image-blend': 'Blend Two Images — Multiply, Screen, Overlay Modes',
  'sticker-sheet': 'Sticker Sheet Maker — Print Grid For Up To 20 Images',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const IMAGE_TOOLS_SEO_DESCRIPTIONS: Record<string, string> = {
  duotone:
    'Map a photo onto two colors with a strength dial and Noir, Sepia, Cyan or Forest presets. Live before/after proof, PNG or WebP export — runs on your device.',
  posterize:
    'Snap every color channel to 2–16 flat levels for the screenprint look. Live before/after proof on every change, PNG or WebP export — runs on your device.',
  vignette:
    'Blend photo edges into shadow or tint with strength, inner radius, softness and color controls. Live before/after proof — runs entirely on your device.',
  'film-grain':
    'Add seeded, reproducible film grain — mono or color noise in 1–3 px blocks. Live before/after proof, PNG or WebP export — runs entirely on your device.',
  'auto-crop':
    'Detect and trim a uniform border with a tolerance slider, optional color match and an editable rectangle. Live proof before download — runs on your device.',
  'blur-region':
    'Drag rectangles over what the export must hide — blur, pixelate or black out exactly those regions. Live redacted proof — runs entirely on your device.',
  'image-blend':
    'Combine a base and layer image with multiply, screen, overlay, difference, lighten or darken plus opacity. Live render — runs entirely on your device.',
  'sticker-sheet':
    'Compose 1–20 images into one print-ready PNG grid — cell size, columns, gap, margin, background and labels. Live preview — runs entirely on your device.',
}
