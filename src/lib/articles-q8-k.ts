import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch K — blur-region, image-blend, sticker-sheet, alt-text,
// batch-resize. Depth pattern: what it is, how it works in this tab,
// step-by-step, choosing settings, when it beats the alternatives, honest
// limits, where your content goes, details worth knowing. Every fact traces
// to the registry entry or the component code.

export const ARTICLES_Q8_K: Record<string, AppArticle> = {
  // ------------------------------------------------------------- blur-region
  'blur-region': {
    lede: [
      'Blur Region does the job photo editors bury under layers and menus: drag a rectangle over whatever must not be seen — a license plate, a face in the background, a passcode on a screenshot — and destroy exactly that area with blur, pixelation or solid black. Each rectangle is its own row, switchable between effects and editable down to the pixel with left X, top Y, width and height fields. The export composites exactly the regions listed — nothing more, nothing less — and the live proof renders the finished composite before anything is downloaded, so the file you save is the file you inspected.',
      'All of it happens in this tab on the browser Canvas: the drawing surface, the live original-versus-redacted proof and the final encode run on this device, and nothing uploads. One image at a time comes in as PNG, JPEG, WebP, GIF or BMP, and the result leaves as a PNG, JPEG or WebP download — or as a data URI copied straight to the clipboard for pasting into a page. A sample image with a plate-shaped block is drawn in the tab, so the whole flow — drag, switch effect, check the proof, download — can be practiced before a real photo.',
    ],
    sections: [
      {
        heading: 'What Blur Region is for',
        paragraphs: [
          'The tool exists for censor jobs that are rectangle-shaped: hiding a plate before a car photo goes public, blacking out a name or an account number on a screenshot, pixelating a face in a crowd shot, covering a message preview or a house number. If the thing to hide fits in a box, this page is the shortest honest route from a dropped file to a safe file.',
          'It is deliberately one image at a time. Drop several files and the tool takes the first and says so in plain words, because redaction is work worth checking region by region rather than batch-committing. Regions belong to the loaded image: swap the image and the rectangles clear with it, so a box drawn for one photo can never leak into another export.',
          'What you draw is the whole specification: the export applies exactly the listed regions — no extra feathering, no approximations — and the proof is rendered by the same composite code the download uses.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Everything runs on canvas. The loaded image is decoded to a bitmap — with EXIF orientation applied when the browser supports it, so phone photos arrive upright — and drawn onto a working canvas at full size. Dragging maps pointer movement into image pixels; when a drag ends it becomes a region, an X, Y, width and height in image coordinates, stored in the list in the order drawn.',
          'The composite pass walks that list and destroys each rectangle in turn. Solid fills the box with flat black. Pixelate redraws the region from a copy collapsed to one-twelfth size and scaled back up with smoothing switched off, so every block of roughly twelve pixels becomes one flat color. Blur applies the canvas filter blur at the radius you set — and it samples a padded neighborhood around the box, twice the radius beyond each edge, so the blur inside the region pulls real image data instead of fading toward transparency at the borders.',
          'Browsers without canvas filters get an honest fallback: a hand-written separable box blur at a fixed radius of 6, applied over the color channels only, with a note on the page saying exactly that. The live proof re-renders a quarter of a second after the last change to the image, the region list or a control, and shows the original and the redacted composite side by side. The download hands over the exact blob that proof rendered.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image onto the zone — the hint names the formats and the size caps — or press Try a sample image, which draws a scene in the tab complete with a plate-shaped block marked REDACT-ME to practice on. Drag on the preview: a dashed rectangle follows the pointer, and a finished drag becomes a numbered region carrying the current default effect. Drags under four pixels draw nothing, because a box that tiny hides nothing either.',
          'Rather not drag? Add a region seeds a rectangle over the middle third of the image and jumps focus straight to its row, where the numbers take over. Every row carries the same set: four fields labeled left X, top Y, width and height, an effect select — Blur, Pixelate, Solid (redact) — and a Remove button. Remove all wipes the list in one click, and regions may overlap: later ones paint over earlier ones.',
          'Below the rows sit the settings: the effect for new regions, the blur radius, the export format and its quality. The live proof updates as you work, showing Original against Redacted with dimensions and bytes. When the composite looks right, Download saves the exact file the proof rendered, or Copy as data URI puts it on the clipboard. Start over clears the image, its regions and its proof — after a confirmation question, so a stray click loses nothing.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The effect chips set the default for newly drawn regions; each existing row keeps whatever its own select says, so a plate can be pixelated while a name above it goes solid black in one composite. Blur is the gentle choice — identity gone, layout and color still readable. Pixelate destroys detail in flat blocks while keeping the broad shape, which suits faces and screenshots where some structure should remain. Solid (redact) fills flat black and is the only effect that destroys the pixels outright; anything that must survive a determined look — a document number, a key — belongs behind it.',
          'The blur radius runs from 4 to 24 pixels, defaulting to 12. Low values leave shapes and text hints; high values smear a wider halo across the box. The slider states its scope plainly: it applies to blur regions only, because pixelate always collapses to one-twelfth and solid always fills black.',
          'Export format is a three-way choice. PNG is lossless and carries no quality slider; JPEG and WebP take a quality from 5 to 100 percent, defaulting to 90, and JPEG flattens any transparency onto white on the way out. For redaction work PNG is the safe default: no re-encode step stands between the proof you checked and the file you keep.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A full photo editor can blur rectangles too — after installing it and learning its layer model. Upload-based redaction sites add a worse trade: the picture that needs censoring is usually the picture that is sensitive, and there it leaves your machine anyway. This page fits the space between, and these are its home jobs:',
          'When a real editor is the better answer, say so plainly: freeform shapes, brush-based masking, or blur that must follow a moving subject across video frames need pixel-level tools. This page draws rectangles and destroys them — that is its whole contract, kept honestly.',
        ],
        list: [
          'Black out a plate, house number or face before a photo goes online',
          'Redact names, emails and account numbers on screenshots before sharing them',
          'Pixelate a bystander in a photo that is otherwise fine to publish',
          'Cover a message preview or a notification on a product screenshot',
          'Do it on a locked-down work machine or a phone, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The pixel ceilings are the cost of working in one tab: over 100 megapixels a file is refused outright, named and with its size stated, because decoding it would spike this tab\u2019s memory; anything over 25 megapixels is downscaled once at intake so the drawing canvas, the proof and the download all share the same pixel grid — the header notes the downscale.',
          'On browsers without canvas filters, blur regions switch to the box-blur fallback and a note appears saying so; the export still applies exactly the listed regions. If the live proof cannot render, the error line says the image may be too large for this device, and nothing half-finished downloads. Copy as data URI can fail when the result exceeds what the clipboard accepts — the toast says to save the file instead. Regions are working state, not settings: they clear when the image changes or the tab closes.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Redaction runs entirely in this browser\u2019s Canvas engine: the image never uploads, and the browser\u2019s network tab will show nothing but the page itself. The sample image is drawn in the tab rather than fetched. Nothing leaves your disk; the only thing that lands back on it is the download you clicked.',
          'What the page remembers splits the same way as everywhere else here. Your settings — the effect for new regions, the blur radius, the export format and quality — persist in this browser under sow-blurregion-settings-v1, so the next session starts where the last left off. The image, its rectangles and its proof live only in the tab and disappear when it closes.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Blur, pixelate and black are not interchangeable privacy levels. Blur and pixelate obscure; with enough context — known text shapes, a limited alphabet such as license plates — a too-light blur or too-coarse pixelation can leave the content guessable. Solid black replaces the pixels outright and is the defensible choice for anything with legal or financial weight. Keeping all three one click apart is the point: the strength of the destruction can match the stakes of the content.',
          'Region coordinates are image pixels — the same numbers a drag produces — so a row reading left X 360, width 190 describes the exact box the export destroys. Overlapping regions composite in list order, later over earlier. EXIF orientation is applied at decode when the browser honors it, which is why a rotated phone photo redacts where you drew the box rather than where the raw file would have put it.',
          'Two export facts. PNG output preserves any transparency the source carried, while JPEG flattens onto white first — both stated where the format chips live. And Copy as data URI exists for the paste-into-HTML case: a small redacted screenshot can go straight into markup without ever becoming a file on disk.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- image-blend
  'image-blend': {
    lede: [
      'Image Blend combines two images the way blend modes do in a desktop editor: a base image and a layer image merged with multiply, screen, overlay, difference, lighten or darken, then dialed back with an opacity slider. The base sets the frame — the layer is scaled and center-cropped to cover it, never stretched — so the result always comes out at the base\u2019s exact size.',
      'The blend is plain per-pixel math on the browser Canvas in this tab: no filters, no servers, nothing uploaded. The live result renders through the same encode path the download uses, so the result card shows byte-for-byte what gets saved, and the export leaves as PNG, JPEG or WebP. Two sample images drawn in the tab — the same scene in different tones — demonstrate every mode before a real pair is dropped.',
    ],
    sections: [
      {
        heading: 'What Image Blend is for',
        paragraphs: [
          'The six modes cover the classic combine jobs. Multiply lays a texture over a photo and darkens it toward ink. Screen does the inverse — it drops light effects, glows and leaks onto a darker picture. Overlay pushes contrast around the base\u2019s midtones. Difference compares two frames pixel by pixel, turning identical aligned areas black. Lighten and darken keep, at every pixel, the lighter or darker of the two channels — the raw material of double exposures and night-sky stacking.',
          'The naming is deliberate about one thing: the result is the base\u2019s size, so the question of which image goes in which slot is really the question of whose frame and crop you want to keep. Drop the image whose dimensions should win into the base slot; the layer conforms to it.',
          'This is a whole-frame tool, and that is the honest scope. There are no masks, no selective regions, no adjustment stacks — one mode, one opacity, one composite, rendered live and saved exactly as shown.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Both slots decode on this device, with EXIF orientation applied when the browser honors it. The base carries a work cap of 12 megapixels: anything larger is downscaled once at intake, and the slot card says so with the words output uses this size, because the blend loop reads the base pixel by pixel and 12 megapixels keeps that pass quick. The layer carries no work cap — it is refused only over 100 megapixels — because it is drawn cover-fit into the base frame and never pixel-scanned at its own size.',
          'The blend itself is a per-pixel pass over two pixel arrays, with the six modes written as pure per-channel functions on 0–255 values: multiply divides the product of two channels by 255, screen is its inverse, overlay switches between deepening shadows and lifting highlights around the base midtones, difference keeps the absolute channel difference, and lighten and darken keep the lighter or darker channel at every pixel. The output value is the base mixed toward that blended value by the opacity percent. Alpha always stays the base\u2019s own, so a transparent base keeps its shape.',
          'The layer\u2019s cover math takes the larger of the two frame ratios, scales the layer until it fills the base frame in both directions, centers it, and lets the overflow bleed off the edges — nothing is stretched out of proportion. The live render re-runs a quarter of a second after the last change to either slot or any control, and the result card displays the already-encoded file, the same bytes the download button saves.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop the base image — the zone\u2019s hint says the blend happens in this image\u2019s frame, and that over 12 megapixels it is downscaled first. Drop the layer image — its hint says scaled and center-cropped to cover the base frame, refused over 100 megapixels. No files at hand? Try a sample base and Try a sample layer load two tone-shifted variants of the same drawn-in-the-tab scene, so the modes have something honest to chew on.',
          'Pick a blend mode from the chips; a one-line note under them explains the current mode in plain words — multiply, for instance, reads white areas vanish, colors darken toward ink. Set Layer opacity, which runs 0 to 100 and defaults to 70: 0 percent is the base untouched, 100 percent is the full blend, and in between the blended result fades back toward the base.',
          'Choose the export format and, for JPEG or WebP, a quality from 5 to 100. The status line reports the result as it renders — dimensions and bytes — and the result card offers Download and Copy as data URI. Remove on either slot swaps that image for another; the note under the result repeats the two guarantees: the download is the exact file the card renders, and the result is always the base\u2019s size.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The mode notes are worth reading where they stand, because each describes both the math and its use. Multiply — white areas vanish, colors darken toward ink — suits textures and watermarks. Screen — the inverse of multiply, black areas vanish — suits light effects. Overlay — shadows deepen, highlights lift — suits a contrast pass. Difference — identical aligned areas turn black — is less a look than a test, covered below. Lighten and darken keep the lighter or darker channel at every pixel, the starting point for blended exposures.',
          'Opacity is the dial that turns a mode from a statement into a seasoning. At 100 percent the mode math is exact; lower, and the blend retreats toward the base, which is how a texture settles into a photograph instead of sitting on it. The default of 70 exists because most blend jobs want the layer present but not dominant — move it in either direction from there.',
          'Format follows the same logic as the sibling image tools. PNG is lossless with no quality slider, and it keeps whatever transparency the result carries. JPEG and WebP take a quality from 5 to 100 percent, defaulting to 90, and JPEG flattens onto white first because the format has no alpha channel. For an archive copy of a blend you tuned, PNG; for a web-sized export, WebP.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop editors own blend modes too — along with masks, layer groups and per-layer adjustments this page deliberately does not attempt. What this page owns is the straight job: two images, one mode, one opacity, a live proof and a download, with nothing installed and nothing uploaded. These are its home jobs:',
        ],
        list: [
          'Lay a texture or pattern over a photo with multiply at partial opacity',
          'Drop a light leak, glow or sky onto a darker frame with screen',
          'Push contrast with a single overlay pass instead of a curves lesson',
          'Check whether two exports differ by blending them in difference mode',
          'Combine two exposures with lighten or darken, then tune the fade',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The ceilings are stated where they bite. Over 100 megapixels either slot is refused, named and with its size given, because decoding happens in this tab\u2019s memory. A base over 12 megapixels is downscaled at intake and the slot card says the output uses that size — worth knowing before you wonder why a 30-megapixel original came back smaller. The layer is never downscaled for work, but it is cropped: content outside the center-cover window does not reach the result, so a wide letterboxed layer will lose its edges.',
          'One behavior follows from the math and is worth knowing before it surprises you: the blend reads the layer\u2019s color channels, and a fully transparent layer pixel reads as black. In multiply mode a cutout PNG layer will darken its transparent areas toward black at full opacity; the fix is a mode that tolerates black (screen ignores it) or an opacity pullback. The base\u2019s alpha, by contrast, always survives — the shape of a transparent base is never disturbed.',
          'If the live render cannot complete, the error line says the images may be too large for this device, and the previous result stays until a render succeeds. And the whole-frame scope is a limit by design: selective, masked or per-region blends need a desktop editor, which is said plainly rather than papered over with half-features.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Blending runs entirely in this browser\u2019s Canvas engine: the images never upload, and the network tab will show nothing but the page itself. The sample images, when you use them, are drawn in the tab rather than fetched from anywhere. Nothing about your pictures exists outside this device.',
          'What persists is settings only, under sow-imageblend-settings-v1: the blend mode, the opacity, the export format and the quality. The images themselves never persist — reload the page and both slots are empty, the result gone with them, by design.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Alpha compositing follows one rule worth internalizing: the output keeps the base\u2019s own alpha channel, always. That is why a cutout base — a logo, a sticker — blends as a cutout in PNG or WebP output, while JPEG flattens the whole frame onto white on the way out. If the result must stay transparent, PNG or WebP is not a preference but a requirement.',
          'The layer is resampled to cover the base frame, so a layer smaller than the base is enlarged on the way in — and enlarged layers go soft. Keeping the layer at least as large as the base is the one preparation step that pays for itself. The other direction is free: a huge layer costs nothing extra because it is drawn cover-fit and never scanned at full size.',
          'Difference mode deserves its own note as a workbench: blend two exports of the same design, and identical aligned areas turn black, while any drift shows as ghosting. It is the same trick QA tools use, running on the pixels you actually have. And Copy as data URI covers the paste-into-HTML case, letting a small blend go straight into markup without becoming a file.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- sticker-sheet
  'sticker-sheet': {
    lede: [
      'Sticker Sheet lays up to twenty images out on one print-ready grid: a cell size of 128, 256 or 384 pixels, two to six columns, a gap and a margin, a background, and optional rounded corners or small index numbers under each cell. Every cell is one of your images, cover-cropped to fill its cell, so nothing is squashed and no cell is left half-painted.',
      'The live preview composes the exact sheet the export saves — both are drawn by the same canvas code, so what you see is what downloads, pixel for pixel. The export is always PNG, which is why a transparent background survives into the file. Everything is composed in this tab on the browser Canvas: nothing uploads, and the finished sheet lands on your disk named for its pixel size.',
    ],
    sections: [
      {
        heading: 'What Sticker Sheet is for',
        paragraphs: [
          'The jobs are all the same shape: many small images, one sheet. Sticker runs for markets and laptops, contact sheets for reviewing a shoot, moodboards, printable labels, photo grids for a handout or a classroom wall. Instead of twenty separate files and a printing app\u2019s contact-sheet dialog, the images go in, the grid is tuned, and one PNG comes out sized and spaced the way you set it.',
          'The sheet holds one to twenty images, added or removed freely. Later drops join the existing set rather than replacing it, so a sheet can be assembled from files found one at a time; the header counts what you have — images and their combined bytes — and the drop zone\u2019s title switches to a running tally of the twenty slots.',
          'Order is the order added, left to right and top to bottom, and the index labels — if you turn them on — read in that same order. Removing an image reflows the grid and renumbers the labels, so the sheet always reflects the current set rather than a snapshot of an earlier one.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'One compose function draws the sheet, and it is called twice: once for the live preview canvas and once, at export time, for an offscreen canvas that encodes the PNG. Same code, same inputs, same pixels — which is the entire guarantee behind the preview matching the export.',
          'The layout math is plain arithmetic. The sheet\u2019s width is twice the margin plus the column count times the cell size plus the gaps between columns; the height is the same arithmetic down the rows, where the row count is the image count divided by the columns, rounded up — and when labels are on, each row grows by a 24-pixel strip under its cells. Every cell is filled by a cover-crop: the image is scaled until it fills the cell and the visible window is centered, so the cell is always fully painted and the aspect ratio is never broken.',
          'Intake caps match the sibling image tools: over 100 megapixels a file is refused, and anything over 12 megapixels is downscaled once — cells top out at 384 pixels, so a source carrying more pixels than that is never used anyway, and the header says how many images were downscaled. The preview recomposes a quarter of a second after the last change to the image set or any control.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop images onto the zone — the empty-state title reads Drop images for the sheet (1 to 20), and once you have some it becomes Add more images with a running count. Or press Try a sample image: every click adds one more copy of a scene drawn in the tab, which is a quick way to fill a grid while you tune the layout.',
          'The thumbnail strip shows each image with an X to remove it, and Start over clears all of them — after asking Remove all N images from the sheet?, so a stray click costs nothing. Then tune the layout with the controls, each named for what it does: Cell size (128, 256 or 384 px), Columns (2 through 6), Gap between cells (8, 16 or 24 px), Sheet margin (a number from 0 to 96), and Sheet background — Transparent, White or Custom color with a color picker.',
          'Two switches finish the design. Rounded corners on cells clips every cell to a rounded rectangle whose radius is 12 percent of the cell size. Index labels under each cell draws small numbers — 1, 2, 3 — in a strip under every cell, which the page notes is useful for cutting prints in order. The preview\u2019s header line reports the arithmetic live: sheet dimensions, cell count, column count. When it looks right, Download PNG sheet composes and saves sticker-sheet-WxH.png; while it works, the button reads Composing…',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Cell size is the detail dial. At 128 pixels a cell is a thumbnail — right for contact sheets and reference grids. At 384 pixels each image keeps enough pixels to survive printing and cutting as a sticker; at 256 the sheet sits between, and it is the default. Because cells are square and cover-cropped, the source\u2019s shape matters less than its center: whatever is in the middle third of the image is what the cell will show.',
          'Columns shape the sheet rather than the cells — with the cell size fixed, more columns make a wider sheet and fewer a taller one, and the rows fill in the order the images were added. Gap separates cells for cutting and breathing room; margin frames the whole sheet. Both are pixel-honest: the preview\u2019s dimension line uses the same numbers the export will.',
          'Background is a three-way choice with a stated reason attached. Transparent suits overlay use — dropping the sheet onto another design — and the page says plainly that transparent survives because the export is always PNG. White is the print default. Custom color takes any color from the picker, for brand paper or dark sheets. As for the toggles: rounded corners soften a sheet of stickers for die-cut aesthetics, and labels earn their strip whenever the sheet will be cut apart by hand.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Office suites can fake a photo grid with tables and careful pasting; upload-based sticker makers want the images sent somewhere first and often watermark the result. This page does the compose locally, without accounts, and its preview-versus-export guarantee removes the print-and-hope step. Its home jobs:',
        ],
        list: [
          'Print a run of stickers from twenty images on one sheet',
          'Build a contact sheet to review a shoot on paper',
          'Assemble a moodboard or reference grid for a handout',
          'Lay out label sets with numbered cells for cutting in order',
          'Compose the grid on a phone or a locked-down machine where nothing installs',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The caps are stated where they trigger. Past twenty images the drop zone says the sheet holds up to 20 images and counts what it skipped. Over 100 megapixels a file is refused and counted; a file the browser cannot decode is counted too, and the run carries on with what it accepted. Images over 12 megapixels are downscaled at intake with a note — cells never use more pixels than that anyway.',
          'Cover-crop is the one behavior worth understanding before it surprises you: non-square images lose their edges, keeping the centered window that fills the cell. There is no per-cell zoom or pan; the composition is the center of each image. If a subject sits near an edge of its photo, crop toward it before dropping the file in.',
          'The export is PNG only — stated next to the background control, because that is the fact transparent backgrounds depend on. If composing fails on a modest device, the toast says so honestly and the preview remains as the last good state. And removing an image reflows the sheet: every grid position and label number after it shifts, so check the preview after any removal before printing.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The sheet is composed entirely in this browser\u2019s Canvas engine: your images never upload, and the network tab will show nothing but the page itself. The sample image is drawn in the tab rather than fetched, so even the practice flow touches nothing outside this device.',
          'What persists is the layout, under sow-stickersheet-settings-v1: cell size, columns, gap, margin, background choice and color, and the rounded-corners and labels toggles. The images never persist — reload, and the sheet is empty waiting for the next set, while the grid comes back exactly as you left it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The export conventions are two. The file is always PNG, which keeps both transparency and lossless quality; and the name carries the sheet\u2019s pixel size — sticker-sheet-WxH.png — so a folder of sheets of different layouts reads itself without opening anything.',
          'The dimension math is worth having in your head when planning a print: width is twice the margin plus columns times the cell size plus the gaps between columns, and height is the same down the rows, each row growing by 24 pixels when labels are on. Twenty cells at 384 pixels in six columns makes a wide sheet; the same cells in two columns makes a tall one. The preview\u2019s header line computes this live, before any pixels are drawn.',
          'On printing: the PNG is a plain pixel image with no print-size metadata, so the printing app decides how it scales onto the paper. Pick the cell size for the detail each sticker should carry, pick columns and gaps for the cutting grid, and let the print dialog handle the physical scale. And a note on the crop: cover-crop fills cells the way cover-crop should — fully, without distortion — which is why the background color appears only in gaps and margins, never inside a cell.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------------- alt-text
  'alt-text': {
    lede: [
      'Alt Text Generator writes what a screen reader should say about an image: drop one picture, tick the consent box, run, and three concise alt-text candidates come back — each 125 characters or fewer, never opening with \u201CImage of\u201D — plus a 2-4 sentence longer description for figures, charts and captions. Every candidate and the description carry copy buttons, ready to paste into an alt attribute.',
      'This tool is honest about its one non-local step: the picture bytes leave the tab for the single run you approve, through the site\u2019s own AI gateway, and nothing is stored — not the image, not the text, nothing. Until you press run, the image is only previewed and read on this device; the consent box is asked once per visit and never remembered, and the only thing this browser keeps is your Concise-or-Detailed choice.',
    ],
    sections: [
      {
        heading: 'What Alt Text Generator is for',
        paragraphs: [
          'Alt text is the attribute a screen reader speaks in place of an image, and writing it well is the difference between a page that includes its reader and one that mutters \u201Cimage\u201D and moves on. This tool takes the blank-page problem off your hands: drop the picture, and instead of one description to accept or reject, three candidates arrive in different shapes, plus a longer description for contexts where a single line is not enough.',
          'You stay the editor. The candidates describe what the image shows; what the image is for on your page — a product, a chart in an argument, a link\u2019s destination — is context only you have, and a quick edit folds it in. The copy buttons exist because the output is meant to be pasted into the alt attribute, not admired.',
          'It is also a tool for volume: a documentation set, a slide deck, a shop catalog — anywhere dozens of images need real descriptions and \u201CIMG_2041\u201D has been winning by default.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The local half is genuinely local. Dropping an image reads it with a FileReader into a data URL on this device, and the preview shows it on a checkerboard with the caption that the AI has not described it yet — because nothing has been sent. An image over 8 MB is refused before any bytes go anywhere, with the message to compress or resize it first, because that is the ceiling the AI gateway accepts.',
          'The run is the one step that is not on-device. Pressing the button posts the image data URL, its type and your mode choice to the site\u2019s /api/ai/alt-text route. The gateway forwards the picture to a vision model with instructions that keep the output useful: describe only what the image shows, no invented facts, no speculation about intent, exactly three candidates each at or under 125 characters and never starting with \u201CImage of\u201D or \u201CPicture of\u201D, plus a 2-4 sentence description. The gateway parses the model\u2019s reply into strict JSON before it reaches the page, and the client accepts only well-formed answers — anything else surfaces as an honest error line.',
          'The overhead is visible rather than hidden. A meter chip shows the free daily allowance — 25 AI tasks per IP, resetting at midnight UTC — counted locally the instant a run lands; a Via line under the results names the model that answered; and the run button counts seconds honestly, Working… Ns, with a 90-second timeout so a stalled network cannot hang the page on an endless spinner.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image — PNG, JPEG, WebP or GIF, previewed locally the moment it lands. Pick the Detail mode: Concise by default, or Detailed when the image needs richer wording; the choice is remembered in this browser and it is the only thing that is.',
          'Tick the consent box, whose label says the whole data flow in one line: Send this image to the AI gateway. The picture bytes leave this tab for this one run — nothing is stored. Below it, a smaller line adds that consent is asked once per visit and never remembered. The run button stays disabled until both the image and the consent are in place — the flow cannot send anything by accident.',
          'Press Generate alt text, or use the ⌘/Ctrl+Enter shortcut the page lists beside the button. While it runs, the button counts seconds; when it lands, three candidates appear with Copy buttons, followed by the Longer description with its own Copy description button and the Via line naming the model. Clear all removes the image and the results from the tab; consent is deliberately left as you set it, since it was given for this visit.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Concise versus Detailed changes how much wording the model is welcome to use — the page\u2019s own phrasing is that detailed means richer wording is welcome, but every candidate still stays at or under 125 characters. Concise fits most web images: one speakable line. Detailed fits diagrams, charts and photographs whose content carries information a one-liner would drop.',
          'Choosing among the three candidates is a judgment the tool sets up but does not make for you. They will differ in emphasis — one leading with the subject, another with the action or the setting. Read them against what the image does on your page, paste the closest one, and edit the details only you know: names, counts, the reason the image is there.',
          'The longer description is for the cases alt text alone cannot carry: a chart whose trend is the point, a diagram with a sequence, a photograph whose context is the story. The common pattern is both — a short alt attribute plus the longer text nearby — and the two copy buttons exist in that order for exactly that pairing.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Writing alt text cold is slow because the first line is the hardest; upload-based generators solve that by sending your images to whoever runs them, often behind accounts and watermarks and unstated retention. This tool splits the difference honestly: one consented run through the site\u2019s gateway, the flow stated on the checkbox itself, a visible meter and model line, and nothing stored. Its home jobs:',
        ],
        list: [
          'Write alt attributes for a backlog of documentation or catalog images',
          'Get past the blank page when you know the image matters but cannot find the first line',
          'Produce a longer description for a chart or diagram, in the 2-4 sentence shape',
          'Generate three candidates quickly, then edit the one that fits the context',
          'Describe images on a machine or network where pasting into a random site is not allowed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The hard ceilings are few and stated. Images over 8 MB are refused before anything is sent, with the advice to compress or resize first. The daily allowance is 25 AI tasks per IP, resetting at midnight UTC — and a site-wide pool sits behind it, so when either runs out the gateway answers with the same plain message: The free daily AI quota is used up. The meter resets at midnight UTC.',
          'Network and service failures get honest lines rather than spinners: could not reach the AI service with a suggestion to check the connection; the call took too long after the 90-second timeout; the service answered something unreadable. When the gateway is not configured at all, the page shows a setup card above the tool rather than a silent failure.',
          'Two softer limits belong in the same breath. The model is instructed not to invent facts, but the check is yours — a candidate that guesses at a name or a number should be edited, not trusted. And consent is component state, not storage: after a reload the box is unchecked again and asks once more, which is the cost of the flow being honest.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The data flow is one line long and printed on the consent box: the image bytes go to the AI gateway for this one run, and nothing is stored — not the image, not the candidates, not the description. Everything before and after the run is local: the preview is read on this device, and the results live in the tab until you clear them or close it.',
          'What the browser keeps is minimal and named. The mode choice persists under sow-alttext-settings-v1, and a local usage count — a date and a number, no image data — drives the meter chip. After a reload the result is gone and the page simply carries no Via line rather than a stale one. The image never touches a disk on the site\u2019s side, and no result is ever associated with an account, because there are no accounts.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The tool\u2019s own rules double as alt-text guidance. The 125-character ceiling exists because a screen reader reads the alt attribute as one utterance, and long attributes wear the listener down before the useful part arrives — hence three candidates, each one speakable line. The ban on openings like \u201CImage of\u201D exists because the screen reader already announces the element as an image; the description is there to add what the image shows, not to restate its type.',
          'The longer description exists because some images carry more than one line can: the guidance baked into the request is a 2-4 sentence description of what the image shows, which is the standard shape for figures and charts alongside a short alt attribute. Decorative images — ones that add nothing a reader needs — are the author\u2019s call, and an empty alt attribute is the conventional answer there; the tool describes the pictures it is given, not the ones it should ignore.',
          'One workflow note closes the loop: generate, paste, then read the line back as a listener would hear it. If it names the subject, the action and the reason the image is there, in that budget of characters, it is done. If it cannot, the image probably deserves the longer description instead — and the second button is right there.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- batch-resize
  'batch-resize': {
    lede: [
      'Batch Resize takes up to 200 images and brings every one to the size you set in a single local run: fit-within scaling that never enlarges by default, or an exact canvas reached by padding, cropping or honest stretching. A live table reports every file with its real bytes before and after — a signed percent, not a guess — and a cancel stops the run between files.',
      'Every pixel is rescaled by the browser Canvas in this tab with high-quality smoothing; nothing uploads. The first result gets an original-versus-resized proof before you download anything, finished files save one by one or as a ZIP named after the target size, and the output format can stay as-is or become JPEG, PNG or WebP at a quality you pick.',
    ],
    sections: [
      {
        heading: 'What Batch Resize is for',
        paragraphs: [
          'The job is a pile of images that must come out the same size: avatar sets, marketplace photo requirements, thumbnails for a catalog, attachments an email system will accept, everything at 1280×720 for a deck. One file at a time is an editor\u2019s job; twenty is this page\u2019s.',
          'The caps are the operating envelope: 200 files and 50 MB total per run, because every file is held and re-encoded in this tab\u2019s memory. Files beyond the caps are skipped and counted, with the reason stated — not silently dropped — and the drop zone stays live afterward, so more images join the queue as queued rows whenever you find them.',
          'It is a resize, not a rename or a convert that happens to resize: the output name carries the new dimensions (stem-WxH.ext), the table carries the byte deltas, and the summary carries the whole run\u2019s arithmetic — bytes in against bytes out.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The run is one sequential pass. Each file is decoded — with EXIF orientation applied when the browser honors it, and an image-element fallback for formats the bitmap decoder refuses — checked against a 100-megapixel per-row cap, rescaled on an offscreen canvas with smoothing quality set to high, re-encoded, and patched into its table row before the loop yields back to the interface and moves to the next file.',
          'Encoding follows the format choice. Keep source re-encodes PNG, JPEG and WebP as themselves, and sends GIF and BMP out as PNG, because browsers cannot encode GIF — the footnote under the format chips says so. JPEG flattens onto white first, since the format has no alpha channel. PNG gets no quality slider because it is lossless; JPEG and WebP take the quality you set. Duplicate output names cannot collide in the ZIP: a repeated name gets -2, then -3, before the extension.',
          'Cancel is honest about its granularity: it stops the run before the next file begins, and a canvas pass already underway finishes first — stated on the page, not faked with a vanishing act. The ZIP is packed by JSZip, which rides in its own chunk loaded on the first archive touch, exactly like the site\u2019s Zip & Unzip.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop images onto the zone — the title reads Drop images to resize as a batch and the hint names the formats and the caps — or press Add 3 sample images, which draws a landscape, a portrait and a wide frame in the tab so the fit and crop math has mixed shapes to work on. Each file becomes a row: thumbnail, name, bytes, format, and a Queued chip.',
          'Set Width and Height (1 to 10000 pixels, defaulting to 1280×720) and pick a mode. Fit within W×H scales each file to fit inside the box, keeps the aspect ratio, and can come out smaller; Exact W×H makes every output exactly that canvas — and the page says plainly that smaller sources are enlarged to reach it, because that is what exact means here.',
          'In Exact mode, choose how the size is reached: Contain + pad (whole image visible, box filled with a White or Transparent background — transparent needs PNG or WebP output, since JPEG flattens the pad to white), Cover + crop (box filled, image edges cropped away, center kept), or Stretch (box filled edge to edge, aspect ratio deliberately broken). Pick the output format — Keep source, JPEG, PNG or WebP — and a quality from 5 to 100 when a lossy target is chosen.',
          'Press Resize N files. The table fills with status chips — Queued, Working, Done, Failed — and each done row gains its output dimensions, bytes and signed delta. Cancel swaps in for the run button while it works. Afterward the summary reports the totals, the first-file proof shows the first successful pair, and the downloads appear: a ZIP named resized-WxH.zip, a one-click download for small sets, and a Save button on every done row.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Fit versus Exact is the first decision, and it is about intent. Fit answers \u201Cnothing bigger than this\u201D: aspect ratio kept, smaller files left alone (the Allow upscaling switch is off by default, so files already larger than the box are never enlarged and nothing gets blurrier than its source). Exact answers \u201Ceverything precisely this\u201D: avatars, thumbnails and tiles that must tile, crop or pad to the same canvas.',
          'Inside Exact, the three fits are honesty-labeled. Contain + pad shows the whole image and fills the remainder with the background — white for photos heading to JPEG, transparent for PNG or WebP cutouts. Cover + crop fills the box and crops the edges away from the center, which changes framing and is the right answer when filling matters more than completeness. Stretch is stated as what it is — aspect ratio deliberately broken — and suits placeholders and thumbnails where shape does not matter.',
          'Format follows the destination. Keep source gives the most predictable deltas, with the GIF-and-BMP-become-PNG caveat stated. WebP and JPEG shrink photographic batches at the quality you set; PNG is for losslessness or transparency, and it can grow a batch — the table will say so, row by row, in the signed percent.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based bulk resizers want the folder sent to them — for photos that are often personal, at sizes where the whole point is volume. Per-image editors scale the effort per file. Shell scripts scale well but demand setup this page does not. The home jobs sit squarely in the middle:',
        ],
        list: [
          'Bring a product photo set to a marketplace\u2019s exact dimension requirements',
          'Make thumbnail batches for a site or catalog, one run, one ZIP',
          'Shrink a folder of photos to email-friendly sizes with honest byte deltas',
          'Pad a mixed-shape set onto one canvas with a transparent background',
          'Do the whole run on a phone or a locked-down work machine',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The caps are enforced with counts, not silence: files beyond 200 or past the 50 MB total are skipped, and the error line names both caps and the reason — every file is held and re-encoded in this tab. A row over 100 megapixels fails its own row with its size stated, and the run continues past it; failed rows carry their own reason in the table, and the summary repeats that the run went on without them.',
          'Files the browser cannot decode fail honestly with that reason, and the size boxes are validated before the run starts — an invalid width or height stops the batch with the message to set a valid width and height first. If the ZIP cannot be built, the toast says so and points at saving rows individually; for sets of twelve finished files or fewer, a one-click download-all sits beside the ZIP button anyway.',
          'Two behaviors worth knowing rather than discovering: re-running the batch resets every row to Queued and processes the whole queue again, so remove rows you did not mean to re-encode; and cancelling mid-run leaves the rest queued rather than half-done, with the summary saying exactly how many finished before the stop.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Files are read, resized and re-encoded in this tab: nothing is uploaded, and the browser\u2019s network tab will show nothing but the page itself. The sample images are drawn in the tab rather than fetched, so even a dry run touches nothing outside this device.',
          'What persists is the control set, under sow-batch-resize-settings-v1: mode, width and height, fit choice, pad background, output format, quality and the upscale toggle. The images, the rows and the results never persist — close the tab and the queue is gone, which is the correct shape for a folder of personal photos.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The aspect-ratio math is three formulas, each attached to a mode. Fit scales by the smaller of box-width-to-image-width and box-height-to-image-height, so the whole image fits inside with room to spare. Contain uses the same scale and pads the remainder. Cover uses the larger of the two ratios, filling the box and cropping the overflow. Stretch scales the axes independently. Knowing which formula a mode runs is the fastest way to predict a result before the run.',
          'The byte deltas deserve a note of their own: each row shows a signed percent — a minus for smaller, a plus for bigger, or the words same size — and the sign depends on the format pair and the quality. Resizing a JPEG down usually shrinks it; re-encoding a JPEG as PNG can grow it; PNG with transparency kept can grow too. The table says which happened, per row, which is the honest alternative to a marketing number on a landing page.',
          'Two naming facts make the output folder self-describing: every file carries its new dimensions in its name (stem-WxH.ext), and the ZIP carries the target size in its own name. And the first-file proof says exactly what it is — the pair shows only the first file that finished, with every other file\u2019s result in the table above, one row each — because a proof that overclaims is worse than no proof.',
        ],
      },
    ],
  },
}
