import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch J — duotone, posterize, vignette, film-grain, auto-crop.
// Depth pattern: what it is, how it works in this tab, step-by-step, choosing
// settings, when it beats the alternatives, honest limits, where your content
// goes, details worth knowing. Every fact traces to the registry entry or the
// component code.

export const ARTICLES_Q8_J: Record<string, AppArticle> = {
  // ---------------------------------------------------------------- duotone
  duotone: {
    lede: [
      'Duotone maps a photo onto two colors: every dark pixel drifts toward the shadow color, every bright pixel toward the highlight color, and everything between takes a blend of the two. A strength dial decides how far the map is applied — from a faint tint over the original to the full two-color poster look. Two color pickers set the tones, four presets (Noir, Sepia, Cyan, Forest) set both in one click, and a live before/after proof re-renders the moment anything changes. The result is the mood of a color grade without the fiddling: brightness carries the picture, the two colors carry the feeling.',
      'The whole map runs on this device: the browser Canvas engine rewrites every pixel in this tab, nothing is uploaded, and the download is the exact file the live proof rendered — same pixels, same bytes. The proof shows the original and the duotone side by side while you dial it in. Export is PNG, JPEG or WebP, your settings persist in this browser, and there is no account, no watermark and no fee. One image at a time, one short loop: drop, tune, download. A sample image can be generated in the tab if there is nothing at hand.',
    ],
    sections: [
      {
        heading: 'What Duotone is for',
        paragraphs: [
          'Duotone is a design move, not a correction. Where color grading adjusts a photo\u2019s own colors, duotone replaces them with a two-color scheme and lets brightness do the rest of the work. That makes it the right tool when a picture must feel like part of a design — a poster, a banner, an album cover, a section background — rather than look like a photograph of a place.',
          'It also earns its keep on ordinary photos. A busy, colorful background pulls attention away from a subject; mapping it to two restrained tones quiets it down. A set of images from different cameras can be pulled toward one palette so a page of mixed sources reads as one piece. And black-and-white with a warm shadow instead of pure gray has more character than a plain desaturate, because the shadows keep a temperature.',
          'What it is not: regional or subtle grading. A real editor can apply a gradient map behind a mask, keep skin tones natural and grade the rest of the frame — that is beyond two colors and one dial, here as anywhere. This page applies one map, the same map over the whole frame, and does it instantly.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The image is decoded with its EXIF orientation applied where the browser honors it, drawn onto an offscreen canvas and read back as raw pixels. For every pixel the tool computes luminance with the standard luminance weights — 0.2126 red, 0.7152 green, 0.0722 blue — the same coefficients behind ordinary grayscale conversion.',
          'The luminance indexes a 256-entry map built once per render: entry i holds the color at brightness i out of 255, a straight line in RGB from your shadow color to your highlight color. Pure black lands exactly on the shadow color, pure white exactly on the highlight color, and a mid-gray on the midpoint between them. The mapped color then blends with the pixel\u2019s original color by the strength value, so the dial works after the map, not instead of it.',
          'The live proof re-renders 250 ms after the last change to the image or any control, and it encodes through the same path the download uses — what the pair shows is byte-for-byte what gets saved. Alpha is never written, so a cutout PNG keeps its transparency through the map. At strength 0 the pass is skipped entirely and the original comes through untouched.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image onto the zone — PNG, JPEG, WebP, GIF or BMP — or press Try a sample image, which draws a small scene in the tab rather than fetching anything. Dropping several files earns a plain warning: this tool works on one image at a time, and only the first was used.',
          'Set the Shadow color and Highlight color with the two pickers, or click a preset chip to set both at once. Drag Strength and watch the live proof — the original on one side, the duotone on the other — re-render as it moves. That is the entire creative loop.',
          'Pick the export format from the PNG, JPEG and WEBP chips and, for the lossy two, set a Quality slider. Download saves the file the proof rendered, named after your image with -duotone appended; Copy as data URI puts the same bytes on the clipboard as text. Start over clears the image and its proof behind a confirmation step.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The two colors are the whole look. Keep the shadow color genuinely dark and the highlight genuinely light and the picture keeps its depth; pick two colors close together in brightness and the image flattens toward one tone, whatever their hue. The defaults — a deep ink for shadows, warm paper white for highlights — are a safe starting pair.',
          'The presets are four deliberate moods: Noir runs near-black to near-white, a colorless duotone with full contrast; Sepia runs dark brown to cream; Cyan runs deep teal-blue to pale cyan; Forest runs near-black green to pale green. A chip stays lit while its exact pair is in the pickers; move either picker and the chip goes out, which keeps the presets honest rather than decorative.',
          'Strength 0% keeps the original image untouched, 100% is the full two-color map, and in between the mapped color blends with the untouched original — which is how a hint of duotone is dialed over a photo that must still read as a photo. Quality applies to JPEG and WebP only, from 5 to 100; PNG is lossless and the page says so instead of showing a slider that does nothing.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A desktop editor does duotone with more machinery: gradient-map layers with many stops, masks, blend modes and raw pipelines. If the duotone is one step inside a larger edit, use that. Mobile editors ship duotone as fixed filters — their colors, not yours. Upload-based sites run the same math on their servers, after the image has left the device. Where this page fits:',
        ],
        list: [
          'Two colors you actually choose, with presets as shortcuts rather than a menu of looks',
          'A live proof that encodes the real file, not a scaled-down preview of it',
          'Alpha preserved for cutouts, with JPEG flattening stated up front',
          'No account, no install, no upload — it runs on a locked-down work machine or a phone',
          'Settings that persist in this browser, so a series of images can share one look',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The hard limits are about memory, and the page states them where they bite. Above 100 megapixels a file is refused, by name, with the reason — decoding and canvas work happen in this tab\u2019s memory. Above 25 megapixels the image is downscaled once at intake, and the header says so, so the output\u2019s dimensions are never a surprise.',
          'JPEG output has no alpha channel, so the tool flattens transparency onto white first — a cutout does not come back with black holes, but it does come back on white. A file the browser cannot decode is refused honestly. If the live proof cannot render — a very large image on a small device — an error line reports it instead of leaving a stale image in place.',
          'Two settings explain most surprises. A result that looks flat means the two colors sit too close in brightness — darken the shadow tone. An effect that looks absent means strength is at 0%. Copy as data URI can fail for very large results, and the message says to save the file instead.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every step happens in this tab. The image is decoded, mapped and re-encoded by the browser\u2019s own Canvas engine, and nothing is transmitted — the network tab will show nothing but the page itself, which is the whole proof.',
          'What persists is settings, not images: shadow color, highlight color, strength, format and quality are remembered under sow-duotone-settings-v1 so the next visit starts where the last ended. Images, previews and proofs live only in the tab and disappear when it closes. Start over is a two-step clear so a stray click cannot throw away work.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Duotone printing is a press technique: two ink plates, usually black plus a second tone, printed over each other to stretch the range a single ink can cover. The screen-era version — and what this tool computes — is a gradient map: luminance in, a two-color ramp out.',
          'The ramp here is a straight line between the two colors in RGB, and the luminance weights are the standard ones. A practical consequence: the midtones take on the mix of both colors, so an unusual pair shifts the middle of the picture more than its ends. If the middle looks wrong, adjust the two anchors rather than the strength dial.',
          'Because the map is driven by brightness alone, two different photos with the same tonal structure come out with the same color structure — which is exactly why duotone unifies mixed sources under one palette. It is also why a duotone cannot recover detail that contrast lost: the colors ride on whatever luminance the image already has.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- posterize
  posterize: {
    lede: [
      'Posterize snaps every color channel to a fixed number of evenly spaced values, and smooth gradients collapse into flat tonal bands: the classic poster and screenprint look. One slider sets the levels per channel, from 2 — two values per channel, harsh black-and-white — to 16, which is nearly continuous. A live before/after pair re-renders with every move of the slider, and the download matches the proof exactly. At moderate levels the effect is also a way to flatten busy color into calmer fields. No presets, no filters — one number, seen before it is saved.',
      'The reduction is plain per-pixel arithmetic on the browser Canvas, in this tab, on this device: nothing uploads, nothing is queued, and no account stands between you and the file. Alpha is never touched, so cutouts keep their transparency. Export is PNG, JPEG or WebP with a quality slider for the lossy two, settings persist in this browser between visits, and a sample image drawn in the tab lets you try the slider before committing your own file. The whole loop is drop, slide, download. Levels default to 6 — unmistakably posterized, still recognizable.',
    ],
    sections: [
      {
        heading: 'What Posterize is for',
        paragraphs: [
          'Posterize is the banding effect, worn on purpose. Print posters and screenprints are made from a limited number of inks, so their shadows and skies fall into visible steps; running a photo through the same reduction borrows that look. At two or three levels per channel the image turns graphic, almost a stencil; at eight to sixteen it reads as a stylized, slightly printed photograph.',
          'It has quieter uses too. Flattening near-continuous color into a few steps can calm a noisy background, preview how a design will survive limited-color printing, or make small thumbnails read better by removing the gradients that turn to mush at small sizes. Where an image\u2019s palette is already limited, low levels make that explicit instead of accidental.',
          'What it is not: a palette tool. Posterize does not choose a set of colors, dither between values or optimize for file size — each channel is snapped to evenly spaced steps, independently. If the goal is a specific palette or a smaller GIF, a palette quantizer is the honest tool for that job, and it works differently.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The image is decoded — EXIF orientation applied where the browser honors it — drawn to an offscreen canvas and read back as raw pixels. The levels value is clamped to 2 through 16 and sets a step size: 255 divided by one less than the levels. At the default of 6, that step is 51, so each channel may take exactly the values 0, 51, 102, 153, 204 and 255.',
          'Those values are built once into a 256-entry lookup table — entry i holds the nearest allowed value for i — so the per-pixel pass is a table lookup rather than a division on every channel of every pixel. Each red, green and blue value in the frame is snapped through that table; alpha is never written, so transparency survives untouched.',
          'The live proof re-renders 250 ms after the last change to the image or any control and encodes through the exact download path, so the pair on screen is byte-for-byte the file you get. Sixteen levels leaves a step of 17 between adjacent values — close enough to continuous that most photos barely shift, which is a fair reading of where the range should stop.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image — PNG, JPEG, WebP, GIF or BMP — or press Try a sample image, a small scene drawn in the tab whose tonal circles make banding easy to see. Multiple files are refused with an explanation: one image at a time, and only the first was used.',
          'Drag the Levels per channel slider and watch the proof re-render on every move. The label shows the current value, and the line beneath it explains what each channel receives. That is the whole control surface besides export.',
          'Choose the export format from the PNG, JPEG and WEBP chips and set a Quality slider from 5 to 100 for the lossy two. Download saves the proofed file with -posterized appended to the name; Copy as data URI copies the same bytes as text. Start over clears the image and its proof behind a confirmation.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Levels is the only effect control. At 2, each channel gets two values — black and white per channel, up to eight colors in all — the harshest, most stencil-like end. Between 3 and 6, skies and skin fall into unmistakable bands and the poster look arrives. Around 8 to 12 the image reads stylized but photographic, and from 14 to 16 the change is subtle: bands sit where gradients used to be, and most viewers see only a slightly flatter photo.',
          'The default of 6 is the middle of that story. The right value depends on the destination: a flyer or zine cover wants 3 or 4, a stylized hero image 6 to 8, a gentle flattening for print testing 12 or more. Because the levels are per channel, the visible effect depends mostly on luminance — the eye reads brightness far more finely than hue.',
          'Format matters more here than in most tools. PNG is lossless and keeps band edges crisp; JPEG recompresses those edges and can leave ringing along them, the opposite of the clean look the effect promises. WebP usually sits between the two at the same quality number. Quality runs 5 to 100; PNG shows no quality slider because there is nothing for it to do, and the page says so.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A desktop editor offers posterize with extras — dithering, adjustment layers, blend-if tricks — and a palette quantizer offers the other kind of color reduction. Mobile apps ship posterize as one fixed filter with no level control, and upload-based sites run the same arithmetic on their servers after receiving your file. This page does the plain math, with the level you choose, before your eyes, on your device:',
        ],
        list: [
          'The one control that matters — levels per channel, 2 to 16 — exposed as a slider rather than buried in a filter menu',
          'A live proof that re-encodes through the download path, so the preview is the file',
          'Alpha untouched: posterize a cutout and the transparency survives',
          'Nothing uploaded and no account — it works from a work machine, a phone or a borrowed laptop',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Memory is the limit, stated on the page: images over 100 megapixels are refused by name, because decoding and canvas work happen in this tab; anything over 25 megapixels is downscaled once at intake and the header says so. One image at a time — no batch queue, no folder processing.',
          'An already-posterized source barely moves. If the image\u2019s channels already take only a few values, snapping them to a similar or coarser grid changes little — the bands are already there, and higher levels will not remove them. A compressed source shows its history instead: JPEG noise sits between the bands, so low levels make that noise read as texture along the band edges.',
          'If the result looks like the original, the levels are high and the image was already flat — drag toward 2 to see the effect arrive. If band edges look dirty, the export was JPEG; switch to PNG. If the proof cannot render on a very large image, an error line reports it rather than leaving a stale frame in place.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The reduction runs in this tab on the browser\u2019s Canvas engine: pixels in, pixels out, nothing transmitted. The network tab shows only the page. No account is created, no watermark is added, and the downloaded file carries nothing but the image itself.',
          'Settings persist, images do not: levels, format and quality are remembered under sow-posterize-settings-v1 so the next visit starts where the last ended. The image, its preview and its proof exist only in the tab and vanish when it closes; Start over clears them behind a two-step confirmation.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Posterize and quantize are used interchangeably, and they should not be. This tool quantizes uniformly: each channel is snapped to evenly spaced steps, with no palette and no dithering. Palette quantization chooses a set of colors to minimize error and usually dithers to fake the missing shades — a different algorithm with a different look, and not what happens here.',
          'Levels are per channel, so the color count multiplies: 2 levels per channel is up to eight colors, and 3 is up to 27. The visible effect on a photo is mostly luminance banding, because the eye reads brightness far more finely than hue — which is also why a posterized photo still reads as a photo where the same reduction applied to luminance alone would shout.',
          'The screenprint connection is real rather than decorative: a print made from a handful of inks cannot produce more tones than its screens allow, and halftone dots simulate the in-between shades. This tool draws no halftone and no dots — it is the flat, banded version of the same constraint, which is why its output wants clean edges and a lossless format.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- vignette
  vignette: {
    lede: [
      'Vignette eases the edges of a frame into shadow or into a tint of your choosing. An inner radius keeps the center untouched, a softness span eases the falloff in and out so no hard ring forms, and a strength cap decides how far the effect goes at the farthest corner. Black darkens the edges; any other color tints them — warm browns give the faded-print look, deep blues something moodier. A live before/after proof re-renders on every change. Four sliders, one picker, one proof — the whole surface. Nothing here needs an account or an upload.',
      'The falloff is computed per pixel on the browser Canvas, in this tab, as plain arithmetic rather than canvas filters — which is why the preview and the download read identically in every browser. Export is PNG, JPEG or WebP with a quality slider for the lossy two, the download is the exact file the proof rendered, and your settings persist in this browser between visits. No account stands anywhere in the loop. Alpha is never written, so a transparent cutout keeps its holes; drop an image, set four controls, download. A sample image can be generated in the tab as well.',
    ],
    sections: [
      {
        heading: 'What Vignette is for',
        paragraphs: [
          'A vignette is an attention device. Darkened edges push the eye toward the center of the frame, which is why portraits, product shots and slide images so often carry one: the subject sits in the light and the corners quietly step back. The effect here is smooth and center-weighted, tuned with sliders rather than painted in by hand.',
          'It is also a texture device. Edges faded into warm brown suggest an old print; edges sunk into black suggest a stage. A gentle vignette also rescues a photo whose corners are bright, busy or empty — the falloff dims whatever is there instead of cropping it away, which keeps the composition intact.',
          'What it is not: optical correction. A real lens vignette comes from the glass, and Lightroom-class tools can remove or simulate it with lens profiles. This tool does not model a lens; it draws a deliberate falloff. When the goal is realism about how a specific lens behaved, the lens-profile tool in a real editor is the honest one.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The image is decoded — EXIF orientation applied where the browser honors it — and drawn to an offscreen canvas; every re-render works on the same decoded frame. The geometry is computed once per render: the center of the frame, and a normalization factor that puts the farthest corner at exactly distance 1, so the effect is expressed in fractions of the frame rather than raw pixels.',
          'For every pixel, the distance from the center is scaled by that factor. Below the inner radius nothing happens at all. Past it, a position between 0 and 1 is worked out across the softness span and eased with the standard smoothstep curve — t squared times three minus two t — which starts and ends gently and moves fastest in the middle. The eased value, multiplied by strength, is how far the pixel blends toward the vignette color.',
          'The blend is written straight back into the frame as plain per-pixel math, so every browser renders the same result and the proof encodes through the exact download path. The live proof re-renders 250 ms after the last change; alpha is never written, so transparency survives.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image — PNG, JPEG, WebP, GIF or BMP — or press Try a sample image for a scene drawn in the tab. The tool works on one image at a time; extra files are warned about, not silently ignored.',
          'Four controls: Strength, defaulting to 45%; Vignette color, a color picker defaulting to black; Inner radius, defaulting to 55%; Softness, defaulting to 60%. The live proof shows the original beside the result and re-renders as each slider moves.',
          'Pick the export format from the PNG, JPEG and WEBP chips, with a Quality slider from 5 to 100 for the lossy formats. The status line above the proof reports the result\u2019s dimensions and file size, so the cost of the current settings is visible before the download. Download saves the proofed file with -vignette appended; Copy as data URI copies the same bytes as text. Start over clears the image and its proof behind a confirmation.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Strength sets the ceiling. The blend reaches full strength only at the farthest corner, so 45% leaves the corners at a 45% blend toward the color. Small values read as a gentle darkening; near 100 the corners go almost fully to the vignette color.',
          'Inner radius is where the falloff starts, as a fraction of the distance to the farthest corner — inside it, pixels are untouched. At 20% the shadow begins near the center; at 90% only the outer rim is touched. Softness is how far past the inner radius the falloff spreads, eased with a smooth curve: small values make a tight, more abrupt transition, large values a long, gentle ease. The tool keeps a floor under the span, so a zero-softness hard ring cannot be built by accident.',
          'Color changes the meaning of the effect. Black is the classic darkening vignette. A warm brown fades the frame like aged paper. Any color tints the edges toward itself — a deep blue cools the frame, a pale cream bleaches it. Format and quality follow the shared rules: PNG lossless with no quality slider, JPEG and WebP with quality 5 to 100 and transparency flattened onto white for JPEG.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Lightroom-class editors do vignettes with lens profiles, post-crop geometry and highlight protection — better when the vignette must behave like glass rather than paint. Mobile apps offer the effect as presets behind a single intensity dial. Upload-based sites run their version on their servers after receiving the file. This page\u2019s version is plain math you can reason about:',
        ],
        list: [
          'Any vignette color, not just black — faded-print browns and cold tints included',
          'Three independent sliders: how strong, where it starts, how long the ease runs',
          'A live proof encoded through the download path — the preview is the file',
          'Nothing uploaded, no account, no install — it runs wherever the browser runs',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Memory limits match the sibling tools and are stated on the page: over 100 megapixels refused, over 25 downscaled once at intake with a note in the header. One image at a time; a file the browser cannot decode is refused honestly.',
          'Two settings combine destructively. Strength near 100 with a small inner radius pushes the outer frame almost completely to the vignette color, and detail there is gone — the blend at the corner is the cap, not a middle ground. If the corners look crushed, lower strength or raise the inner radius. If a visible ring appears at the falloff\u2019s edge, softness is low; raise it for a longer ease.',
          'JPEG output flattens transparency onto white, so a cutout exported as JPEG loses its holes by design — export PNG to keep them. If the proof fails on a very large image, an error line reports it rather than leaving a stale render. And because the falloff always measures from the frame\u2019s center, an off-center subject sits off-center in the falloff too; crop first if the composition needs the center of attention in the center.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The falloff is computed in this tab by the browser\u2019s Canvas engine, and nothing leaves the device: pixels are read, eased and rewritten in one pass over the frame, with no upload, no processing queue and no account. The network tab shows nothing but the page itself.',
          'Settings persist under sow-vignette-settings-v1 — strength, radius, softness, color, format and quality — so the next image starts from the last look. Images, previews and proofs exist only in the tab and disappear when it closes. Start over is a two-step clear, so a stray click cannot lose the frame you were working on.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The name comes from photography: vignetting is the falloff real lenses show toward the frame\u2019s edge — brightness dropping with distance from the optical axis. Photographers spent decades paying to remove it; modern editors spend their time adding it back on purpose. What this tool draws is the deliberate kind, computed from geometry rather than optics.',
          'The easing is the standard smoothstep curve, the same ease graphics programmers reach for when a transition must start and end gently. Its practical meaning here: no hard ring at the edge of the falloff, and a gradient that is shallowest exactly where it begins.',
          'Distances are normalized to the farthest corner, so strength 100 always means fully blended at that corner, whatever the aspect ratio — a panoramic frame and a square one both reach their cap at the corners. The trade-off of a circular falloff on a rectangular frame is that the midpoints of the edges receive less than the corners do, which is the behavior real vignettes have too.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- film-grain
  'film-grain': {
    lede: [
      'Film grain adds noise around every pixel the way emulsion speckles a negative — and it does it reproducibly: the speckle pattern is computed from a seed, so the same seed re-renders the exact same grain. Intensity sets how loud the noise is, grain size sets how coarse it reads, and a switch chooses monochrome speckle or per-channel color noise. A live before/after proof re-renders on every change, and the download is the exact file the proof rendered — same pixels, same bytes, same seed.',
      'The noise is plain additive math on the browser Canvas in this tab: nothing uploads, nothing is queued, and no account stands anywhere in the loop. Export is PNG, JPEG or WebP with a quality slider for the lossy two, settings persist in this browser between visits, and a sample image drawn in the tab lets you try the controls before committing your own file. Alpha is never touched, so cutouts keep their transparency through the grain. One honest consequence of the seed: a look you save is a look you can reproduce.',
    ],
    sections: [
      {
        heading: 'What Film Grain is for',
        paragraphs: [
          'Clean digital images can look sterile — smooth gradients, denoised skin, synthetic-sharp edges — and grain is the classic antidote. A little noise breaks up flatness, hides the plastic look of heavy processing and pushes a frame toward the mood of a film still. Posters, zines, album art and moody photography all lean on it.',
          'The seed is what turns this from a filter into a tool. Because the pattern is computed rather than drawn fresh at random, a look dialed in today re-renders identically tomorrow: useful when a series must share one texture, when a print must match a proof, or when you simply found the grain you like and do not want to lose it to a re-render.',
          'What it is not: film-stock emulation. It does not model ISO, exposure or sensor physics, and it adds no halation or color response — it adds a chosen amount of seeded noise, mono or color, at a chosen coarseness. For matched emulation with curves and halation, a dedicated editor does more; for honest, repeatable grain, this is the shape of the job.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The image is decoded — EXIF orientation applied where the browser honors it — drawn to an offscreen canvas and read back as raw pixels. The noise field is generated before any pixel is touched: a grid of blocks, one noise value per block, sized by the grain-size setting. At 1 px the grid is the image itself; at 3 px each value covers a three-by-three block of pixels, which reads as coarser emulsion.',
          'Each value comes from mulberry32, a small seeded pseudo-random generator: the same seed yields the same stream of numbers, so the same seed yields the same grain. The value is centered on zero and scaled by intensity, up to half the full 0–255 range at maximum, so grain both brightens and darkens. With Monochrome grain on, one value drives all three color channels and the speckle stays neutral; with it off, each channel draws its own value and the grain picks up color.',
          'The noise is added per pixel, and the typed array clamps the result on write, so nothing wraps around at the ends of the range. The live proof re-renders 250 ms after the last change and encodes through the exact download path; alpha is never written, so transparency survives.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image — PNG, JPEG, WebP, GIF or BMP — or press Try a sample image for a scene drawn in the tab. Extra files are warned about: one image at a time, and only the first was used.',
          'Set Intensity — 35% by default — choose a Grain size chip of 1, 2 or 3 px, and leave Monochrome grain on unless you want colored speckle. The Noise seed field holds a number, 1234 by default: change it and the whole pattern changes; keep it and every re-render matches.',
          'Choose the export format from the PNG, JPEG and WEBP chips and set a Quality slider from 5 to 100 for the lossy two. Download saves the proofed file with -grain appended; Copy as data URI copies the same bytes as text. Start over clears the image and its proof behind a confirmation.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Intensity is the loudness dial. The tool scales it to an amplitude of up to half the full 0–255 range: at 100% a pixel can be pushed roughly 127 levels brighter or darker, which crushes fine detail. The quiet film-look zone sits far below that, while half and beyond reads as distressed texture. Because the noise is additive and clamped, high intensity also clips: bright pixels pushed past white become white, dark ones past black become black.',
          'Grain size is the emulsion gauge. 1 px reads as fine dust on a large image and as visible speckle on a small one; 2 px and 3 px read coarser, like faster film printed larger. Match the block to the viewing size, not just to taste: grain that looks right at full resolution can vanish when the image is scaled down for a thumbnail.',
          'Monochrome on is the neutral, silver-halide look; off gives per-channel noise, which reads more like electronic noise or degraded video. The seed is any number — there is no meaningful range, only different patterns. PNG keeps the grain exactly; JPEG and WebP recompress it, and at low quality the encoder can smooth fine 1 px grain into mush, so raise quality when the grain must survive.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A desktop editor\u2019s grain effect offers more machinery — size curves, highlight and shadow balance, blend modes over layers — and is the better tool when grain is one step inside a graded pipeline. Mobile apps ship grain as fixed presets, and upload-based overlay sites process the file on their servers with noise that is whatever their generator produces. This page\u2019s angle is the seed:',
        ],
        list: [
          'The same seed re-renders the exact same grain — a saved look is reproducible, not approximate',
          'Mono or color noise, coarse or fine, from one slider and three chips',
          'A live proof encoded through the download path — the preview is the file',
          'Nothing uploaded and no account — it runs on a work machine or a phone',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Memory limits are the shared ones, stated on the page: over 100 megapixels refused, over 25 downscaled once at intake with a note in the header. One image at a time; a file the browser cannot decode is refused honestly.',
          'The grain is deterministic, which surprises people twice. Change the seed and every speckle moves at once — there is no partial re-roll. Keep it and every re-render matches, on this device or any other. If the result must differ between images, give each its own seed deliberately rather than hoping randomness will cooperate; the tool does not keep a secret counter.',
          'At high intensity the clamping shows: highlight and shadow regions flatten into pure white and pure black speckle, because the noise pushes values past the ends of the range and the write clamps them there. At low quality, JPEG can smear 1 px grain — check the proof, raise quality or switch to PNG. If the proof fails on a very large image, an error line reports it rather than leaving a stale frame.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The noise is computed and applied in this tab by the browser\u2019s Canvas engine: pixels in, noise added, pixels out — nothing transmitted. The network tab shows nothing but the page. No account, no watermark, and no upload step anywhere in the loop.',
          'Settings persist under sow-filmgrain-settings-v1 — intensity, grain size, the mono switch, seed, format and quality — so the next image starts from the last look, seed included. Images, previews and proofs live only in the tab and disappear when it closes. Start over is a two-step clear.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Film grain and sensor noise are different phenomena that look similar at a glance. Grain comes from silver halide: discrete crystals whose development is statistical, which is why the texture reads as neutral speckle — and why monochrome mode here, one noise value driving all three channels, is the honest \u201Csilver halide\u201D look. Sensor noise is electronic and photon-limited, and it is usually colored; per-channel noise is closer to that look than to film.',
          'The generator behind the pattern, mulberry32, is a small deterministic pseudo-random function — not cryptographic, not truly random, and that is the point. Determinism is the feature: a seed is a compact, shareable description of an entire noise field, and the page says the same in its own words: the grain is computed from this seed, not drawn at random.',
          'Grain is also the classic partial fix for banding: noise across a banded gradient makes the steps harder for the eye to group. That makes a light grain pass a sensible companion to aggressive posterization — but the two tools work one image at a time each, so layering them is a two-pass job: posterize, download, drop the result into Film Grain.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- auto-crop
  'auto-crop': {
    lede: [
      'Auto Crop detects a uniform border and trims it. It samples the four corners of the image for a reference color, walks rows and columns inward while every pixel stays within tolerance of that color, and shows the remaining rectangle on the preview — dimmed outside, outlined inside. A tolerance slider absorbs noise, an optional picker lets you match the border color yourself, and when no border matches it says so plainly instead of trimming something arbitrary. The detected rectangle is always visible before anything is saved. The scan is honest by design: no border, no crop.',
      'The scan and the crop both run on the browser Canvas in this tab: nothing uploads, and the download is the exact file the live proof rendered — a cropped-versus-original pair, not a promise. The X/Y/W/H fields are always editable, and editing one honestly switches the tool to manual until Re-detect border is pressed. Export is PNG, JPEG or WebP, with a quality slider for the lossy two, and your settings persist in this browser between visits. For screenshots, scans and product shots on flat backgrounds, it turns a hand-trimming job into one click.',
    ],
    sections: [
      {
        heading: 'What Auto Crop is for',
        paragraphs: [
          'Uniform borders are everywhere and never wanted: a screenshot with margins, a scan the scanner added white around, a product photo on a flat sweep, a slide with letterboxing, a diagram pasted onto a canvas of blank color. Cropping them by hand means guessing where the content starts; this tool measures instead.',
          'It is a trim, not a composition. The detected rectangle is the bounding box of whatever differs from the border — nothing decides rule-of-thirds placement, centers a subject or keeps a margin for you. What it delivers is the tight box plus the freedom to adjust every coordinate by hand when the automatic answer needs a nudge.',
          'The honesty is part of the design. When no uniform border can be found, the tool reports it and keeps the full frame rather than inventing a crop. When you edit the rectangle yourself, it stops calling itself automatic until you press Re-detect. The state you see is the state that exists.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Detection starts at the corners. The average color — including alpha — of four 5-by-5 corner patches, a hundred pixels in all, becomes the reference the border is expected to match. With Match a chosen color instead of the corners switched on, your picked color becomes the reference instead, which rescues cases where the corners themselves are contaminated by content.',
          'The walk is row- and column-wise. From the top, every pixel of a row is checked against the reference — a pixel counts as border when all four channels, alpha included, sit within the tolerance of it — and the walk stops at the first row that fails. The same walk runs from the bottom, the left and the right. The walks stop at the half-way lines, so a fully uniform image cannot collapse the rectangle to nothing; that case is reported as no border found, and the rectangle stays the full frame.',
          'What remains is the crop rectangle: overlaid on the preview, dimmed outside and outlined inside, and written into the X/Y/W/H fields, with a status note stating exactly how many pixels were trimmed on each side and at what tolerance, and which reference was used. The crop itself is a region copy from the decoded image — not a resample — so the kept pixels are the original pixels. The live proof re-encodes through the exact download path, 250 ms after the last change.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one image — PNG, JPEG, WebP, GIF or BMP — or press Try a sample image, which comes with a flat border precisely so detection has something to find. The scan runs automatically; while it works the status line says the border is being scanned, and the note replaces it when the walk finishes.',
          'Read the note: it reports the pixels trimmed on each side and the tolerance used, or says plainly that no uniform border was found and the rectangle stays the full frame. The overlay shows the same story on the image itself. Raise or lower Tolerance — 0 to 60, defaulting to 20 — if the border is noisy or the trim too eager; switch on Match a chosen color instead of the corners when the corners are untrustworthy, and pick the border color.',
          'Fine-tune with the Left X (px), Top Y (px), Width (px) and Height (px) fields if the rectangle needs a nudge — editing any of them switches the tool to manual until Re-detect border is pressed. Choose the export format and quality, then Download the proofed file with -cropped appended to the name, or Copy as data URI. Start over clears everything behind a confirmation.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Tolerance is the sensitivity dial. At 0, a border pixel must match the reference exactly on every channel — right for synthetic screenshots, hopeless for scans. Around the default of 20, ordinary JPEG and scan noise is absorbed. Higher values absorb shading too, but they also start counting genuine content pixels that happen to sit near the border color, so the failure mode flips from under-trim to over-trim.',
          'Color match is the rescue switch. When the border color is known — a brand white, a letterbox black, a canvas fill — matching it directly beats trusting the corners, which is what the switch offers: off, the reference is the average of the four corner patches; on, the walk matches your color. The status note always names the reference in use, so there is never a question of which one produced the rectangle.',
          'The rectangle fields make the result exact. Editing Left X, Top Y, Width or Height moves the overlay and the proof immediately; the tool leaves auto mode until Re-detect border is pressed, and the line above the fields says so in those words. Format and quality follow the shared rules: PNG lossless with no quality slider, JPEG and WebP with quality 5 to 100, and transparency flattened onto white for JPEG.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Scanner software trims and straightens together — better when the scan is tilted, because a tilted scan\u2019s borders are not uniform rows and this tool does not straighten. A photo editor crops with guides, aspect locks and masks — better for compositional decisions. Upload-based trimmers do the same detection after the file has been sent to their servers. This page keeps the job local and the detection visible:',
        ],
        list: [
          'The detected rectangle is shown on the image before anything is saved — dimmed outside, outlined inside',
          'A status note reports the exact trim, side by side, at the tolerance used',
          'Manual X/Y/W/H fields with an honest manual state — editing a field is never silently called automatic',
          'Nothing uploaded and no account — it runs wherever the browser runs',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Detection fails honestly, and the failure is information. No uniform border found, rectangle stays the full frame — the common causes are a border that is not uniform, such as a gradient or a shadow along one edge, or tolerance too low for a noisy border. Raise tolerance for noise; for a border that fades or shades, no tolerance is honest, and the X/Y/W/H fields are the way to crop it by hand.',
          'The walk is strict by construction: a single dark pixel inside an otherwise clean border stops that row\u2019s walk and leaves a sliver untrimmed. That is the cost of never guessing. Specks and watermarks near the edge call for higher tolerance or a matched color; a sliver that survives is a job for the fields. Memory limits match the sibling tools: over 100 megapixels refused, over 25 downscaled once at intake with a note in the header.',
          'JPEG borders are rarely perfectly uniform — compression leaves ringing around the edge — so screenshots and PNGs trim cleaner at low tolerances than JPEGs do. Transparent borders are handled correctly, because alpha counts in the match: a PNG with a transparent margin trims like a white one. And if the whole image is one flat color, the half-way guard keeps the rectangle at the full frame rather than trimming to nothing.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The scan and the crop run in this tab on the browser\u2019s Canvas engine: pixels read, rows walked, rectangle copied, file encoded — nothing transmitted. The network tab shows nothing but the page itself. No account is involved and no watermark is added.',
          'Settings persist under sow-autocrop-settings-v1 — tolerance, the color-match state, the rectangle fields, format and quality — while the image and its proofs live only in the tab and vanish when it closes. Start over is a two-step clear, so a stray click cannot throw away a tuned rectangle.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Trim and crop are different verbs. Trim means removing border down to the content\u2019s bounding box — what the automatic scan does here. Crop means choosing a region for compositional reasons — what the X/Y/W/H fields do. A tool that does both should keep the two states honest, which is exactly why editing the rectangle switches the tool to manual.',
          'The half-way guard explains the failure you are most likely to see: the walks stop at the image\u2019s midlines, so a fully uniform image cannot be trimmed to nothing, and that exact case is reported as no border found. The tool would rather hand back the whole frame than guess.',
          'Alpha participates in the match on purpose. A border can be uniform transparency — a cutout pasted on a transparent canvas — and counting alpha lets the tool trim those correctly, where a color-only check would walk straight through the holes. The same inclusion explains the reverse case: a semi-transparent watermark sitting in the border area can block the walk, because it differs in alpha too.',
        ],
      },
    ],
  },
}
