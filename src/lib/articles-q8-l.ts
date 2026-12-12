import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch L — batch-convert, document-scanner, business-card,
// whiteboard-capture, barcode-reader. Depth pattern: what it is, how it works
// in this tab, step-by-step, choosing settings, when it beats installed
// software, honest limits, where your content goes, details worth knowing.
// Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_L: Record<string, AppArticle> = {
  // ---------------------------------------------------------- batch-convert
  'batch-convert': {
    lede: [
      'Batch Convert takes a pile of images and re-encodes the lot into one format you pick — PNG, JPEG or WebP — in a single pass on this device. Every dropped file is decoded, drawn to a canvas and written back out in the target format, and the table underneath counts the cost honestly: one row per file with a thumbnail, its status from Queued to Done or Failed, the bytes in, the bytes out, and a signed delta that says whether the conversion saved space or spent it. Most format work is volume work — a folder of screenshots for a website, a stack of cutouts for a print shop — and the tool is built to apply one good decision to all of it at once.',
      'The caps are stated where you drop the files: up to 200 images or 50 MB per run, because every file is held and re-encoded in this tab\u2019s memory. A file that fails to decode fails its own row with its reason while the run continues past it, the first result gets an original-versus-converted proof before you download anything, and a Cancel that stops before the next file means a wrong setting costs seconds, not the batch. The finished set leaves as individual saves or a ZIP named after the target format — and nothing is uploaded at any point, because every pixel is re-encoded by this tab\u2019s own canvas engine.',
    ],
    sections: [
      {
        heading: 'What Batch Convert is for',
        paragraphs: [
          'Most format jobs are not about one image. A folder of screenshots needs to become WebP before it goes near a website; a stack of transparent cutouts needs to become JPEG for software that ignores transparency; a mixed bag of GIF, BMP and WebP files needs to become one predictable format before it is sent anywhere. Batch Convert is built for exactly that shape of work: many files, one decision, applied evenly.',
          'It is a format pass, and it says so plainly. The output keeps each input\u2019s pixel dimensions — nothing is resized, cropped or retouched here, and no filter is applied. What changes is the encoding: which compression the file uses, how much quality the lossy formats keep, and what happens to transparency.',
          'The per-file byte delta is the point of the table, not decoration. Converting is not automatically saving: WebP usually shrinks a JPEG at the same quality, and PNG from a JPEG usually grows, because PNG is lossless. The table tells you which of those happened to each file, so a batch that made things bigger is visible before you keep any of it.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Each file takes the same path. First it is decoded — the tool tries an ImageBitmap with the camera orientation flag honored first, so a phone photo that shoots sideways comes out upright, then a plain ImageBitmap, and finally an <img> element for the odd BMP and GIF variants the first two routes refuse. Only after a decode succeeds does the file join the queue as a row.',
          'When the run starts, every row is processed in order. The decoded pixels are drawn onto an offscreen canvas at the image\u2019s own size and re-encoded into the target format by the browser\u2019s own encoder, with the quality setting applied to the lossy pair and no quality knob for PNG, which is lossless by definition. If the target is JPEG, the canvas is filled with your chosen background color first, because JPEG has no alpha channel and transparent areas would otherwise come back with black holes.',
          'The loop yields to the interface between files, which is why the table visibly fills in row by row instead of freezing, and why Cancel can stop cleanly before the next file starts. Failures are contained to their row: a file the browser cannot decode, or one over the 100 MP per-row cap, is marked Failed with its own reason while everything after it carries on. Nothing aborts the batch because one file was odd.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop images onto the zone — the hint names the formats and the caps: .png, .jpg, .jpeg, .webp, .gif and .bmp, up to 200 files and 50 MB per run. If you would rather see the mechanics before trusting it with real files, the Add 3 sample images button draws two JPEG scenes and one transparent PNG right in the tab — the transparent one exists precisely to demo the JPEG flatten choice. Files that are not readable images are counted and ignored, with the count stated.',
          'The queue header counts what you have, and each row shows a thumbnail, the file name, its size and its current state: Queued, Working…, Done or Failed. Above the table sit the controls — target format chips, the quality slider for the lossy pair, and the JPEG background choice when JPEG is the target. Press Convert N files and watch the rows flip to Done with their new size and delta; press Cancel mid-run to stop before the next file.',
          'When the run ends, the summary line says what happened — all files converted, some failed, or cancelled with the count finished before the stop — plus the total bytes in and out. From there: Save button on each Done row, Download ZIP (named after the target format, like converted-webp.zip) for the whole set, a one-click download for small sets, and the first-file proof showing the earliest success against its original. Clear all removes every queued file, with a confirmation step so a stray click cannot lose a staged batch.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The target format is the only decision that really matters, and each chip carries its own honest footnote on the page. PNG is lossless and keeps transparency — expect JPEG sources to come out larger. WebP keeps transparency and usually shrinks JPEG sources at the same quality. JPEG has no transparency, so transparent areas flatten to the background you choose. The tool starts on WebP because that is the pair most people actually want, but the choice is one click either way.',
          'The quality slider appears for JPEG and WebP and runs from 5 to 100, defaulting to 85 — the sensible middle where most photographs look unchanged and the bytes visibly drop. Lower values shrink files harder and start smearing fine text and edges; the slider is the lever to pull when a batch of screenshots comes out heavier than you expected. PNG hides the slider entirely, because encoding PNG losslessly offers no quality trade to make.',
          'The JPEG background choice only matters when the target is JPEG and your sources have transparency: white is the honest default, black is one click away, and a custom color picker covers brand backgrounds. The choice — format, quality, background — is remembered in this browser for the next batch, so a recurring job becomes a one-press routine.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based converters get you with the files that matter least and keep you anxious about the ones that matter most — a hundred screenshots are fine to hand a stranger, a folder of client work is not. Desktop batch tools are powerful, paid and installed, and often locked to one machine. This page fits the everyday middle, and these are its home jobs:',
        ],
        list: [
          'Shrink a folder of JPEGs into WebP before it goes on a site',
          'Flatten transparent cutouts onto white, black or a brand color for platforms that ignore alpha',
          'Turn a mixed bag of GIF, BMP and WebP files into one predictable format',
          'Hand a print shop PNGs when it refuses anything else',
          'Do it on a locked-down work machine or a phone, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The caps exist because everything is held in this tab\u2019s memory: 200 files and 50 MB total per run, with files over either cap skipped and counted in a message that names the caps rather than quietly vanishing. A single row over 100 MP is refused with its own reason. For bigger jobs, split the batch — the tool would rather refuse a slice than choke on the whole folder.',
          'GIF and BMP decode to their first frame, so an animated GIF converts as a still. GIF cannot be re-encoded as GIF, because browsers cannot encode it — a GIF re-encodes as PNG or WebP. If a row lands Failed, the reason rides on the row: usually the browser could not decode the file, or the image is over the per-row pixel cap. The run continued past it either way, and the failed rows are counted in the summary.',
          'The delta surprises are honest and worth expecting: PNG from a JPEG usually grows, and re-encoding an already-compressed JPEG as JPEG at high quality can grow too — lossy formats carry their compression history, and re-encoding adds another generation. If the summary line shows more bytes out than in, the table is where you find which files did it. Cancel stops before the next file, so rows already finished stay finished.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Files are read, decoded and re-encoded in this tab — nothing is uploaded, and the browser\u2019s network tab will show nothing but the page itself. The proof pair, the ZIP and every per-row save are assembled locally; JSZip, the archive library, loads in its own chunk the first time a download needs it.',
          'What little persists stays in this browser: the format, quality and JPEG background choice are remembered under a settings key so the next batch starts where the last one ended. Your images never persist — close the tab and the queue, the results and the proof are gone.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Output names keep their input stems: photo.jpg converted to WebP comes out photo.webp, and a file with no readable extension falls back to a generic name rather than a mangled one. Inside the ZIP, repeated names get -2, -3 and so on before the extension, so a folder of same-named files from different directories cannot overwrite each other.',
          'The delta label rounds to whole percents and has three shapes: a signed percent like −34% or +12%, or the words same size when the rounding lands on zero. The first-file proof shows only the earliest success, stated under the widget itself — every other file\u2019s evidence is its own table row, not the proof.',
          'Camera orientation is applied at decode, which matters for phone libraries: a batch of photos taken in portrait comes out upright without a separate rotate pass. And the samples are worth one run — the transparent PNG exists to show exactly what the JPEG background choice does before you point the tool at real assets.',
        ],
      },
    ],
  },

  // -------------------------------------------------------- document-scanner
  'document-scanner': {
    lede: [
      'Document Scanner turns a camera into a page scanner that never leaves the browser: start the camera or drop a photo you already took, check the four proposed page corners, straighten the page with a real perspective warp, dial in a contrast pass, and collect the scans into a reorderable list that becomes a multi-page PDF. Signed forms, receipts, letters and handouts go in as photos and come out as one file that reads like a scan — the tilt corrected, the paper white, the ink dark, the pages in an order you set.',
      'The corner detection is honest by design: a lightweight on-device detector proposes edges and scores its confidence, and when it is not confident it says so in plain words and leaves the corners for you to drag — with arrow-key nudging for the last few pixels — instead of faking them. Every page and the finished PDF are assembled in this tab by canvas math and pdf-lib; the camera feed, the scans and the file never touch a server, and the camera itself is released the moment a frame is captured.',
    ],
    sections: [
      {
        heading: 'What Document Scanner is for',
        paragraphs: [
          'The recurring paper jobs: a signed form that must be returned as one PDF, receipts for an expense claim, a letter that needs sending tonight, class handouts worth keeping. A phone camera already photographs all of them — what it does not do is turn tilted, gray, margin-heavy photos into pages that read like scans, in order, as one file.',
          'That is the gap this tool fills. Each capture gets a corner overlay you can trust or correct, a perspective warp that makes the page rectangular again, and a contrast pass that pushes paper toward white and ink toward black without repainting colors. Pages collect into a list where the order is the PDF\u2019s order, and wrong pages are deleted before they cost anyone\u2019s time.',
          'It is deliberately not an all-purpose scanner suite. There is no text recognition here, no automatic filing, no cloud sync — the tool does one job from photons to PDF and stops.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Detection runs small on purpose. The frame is downscaled to a 160-pixel working copy, a Sobel edge scan accumulates row and column edges, and a quad proposal comes back with a confidence score. Proposals scoring at least 55% confidence are offered as the corners — with a note telling you to still check each one. Weaker proposals are disclosed in plain words: the corners start at a safe 8% inset and you drag them onto the page. A miss is never dressed up as a hit.',
          'The straightening is real geometry, not a crop-and-stretch shortcut: a 4-point homography warps the quad you confirmed into a flat rectangle, at up to the tool\u2019s 2400-pixel long-edge working size. On top of the warp sits a percentile auto-levels pass — one luminance curve that pulls the darkest percentile toward ink-black and the brightest toward paper-white, with no color cast — blended by the contrast slider you set.',
          'The PDF is assembled locally by pdf-lib, the same in-browser PDF engine other tools on this site use: one page per scan, embedded at the page\u2019s own pixel size, so nothing is letterboxed or rescaled to fit a paper standard you did not ask for. The finished file\u2019s line states the page count and size before you download.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Pick a source: Camera or Photo file. Start camera asks for the browser\u2019s permission — a refusal is reported with a Use a photo instead link inline, and a device with no camera gets the same fallback. Frame the page so all four corners are visible and press Capture page. The camera releases the moment the frame is grabbed, so nothing keeps filming while you work; start it again for the next page.',
          'The capture opens with its corner overlay and a status line that says what the detector saw. Drag each corner onto the page — or nudge the focused corner with the arrow keys, 1% of the frame per press and 5% with Shift, which is steadier than dragging for the last pixel. Detect edges again re-runs the detector if the first proposal was weak. The contrast slider and the before-and-after proof update as you adjust; Use this page moves the straightened page into the list.',
          'The page list shows each scan with Move up, Move down and Delete controls, and Remove all behind a confirmation. Build PDF assembles the file — the button reads Assembling… while it works — and the result line states the page count and size, with Download PDF next to it. A photo that arrives from your operating system\u2019s share sheet opens on the same path, announced with its own note.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Contrast boost runs from 0 to 100 and defaults to 100, which applies the full auto-levels stretch: paper goes white, ink goes black, and midtones keep their shape because the curve works on luminance only. Lower values blend the stretch back toward the untouched warp — useful for pages where the stretch is too eager, such as photographs printed on the page or pale pencil work. There is no reason to fear 100 for ordinary text pages; that is what the default is tuned for.',
          'Detect edges on capture is on by default, and the honest failure modes are worth knowing: low-contrast shots on busy backgrounds may defeat the detector, and the tool discloses the miss rather than guessing. Turning it off starts every capture at the safe inset for people who prefer to place corners themselves every time.',
          'The settings — contrast and auto-detect — persist in this browser, so a tuned scan session carries into the next one. The pages and the PDF never do; they live in the tab and disappear when it closes.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Scanner apps of the CamScanner variety do this job too — after an install, usually an account, and often a watermark or a subscription gate. Upload-based scan sites want the pages sent to a server before any of the work happens, which is exactly wrong for contracts and medical letters. Desktop flatbed scanners produce cleaner pixels but live on a desk and take a minute a page.',
        ],
        list: [
          'Scan a signed form page by page and send one PDF instead of five photos',
          'Turn receipts into one ordered file for an expense claim',
          'Straighten a photo taken at an angle and keep it as a real PDF, not a screenshot of one',
          'Combine paperwork from two days in the order a clerk expects',
          'Do it on a borrowed machine or a phone, with nothing installed and nothing uploaded',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The detector is lightweight, and its weaknesses are stated rather than hidden: poor lighting, glare and busy backgrounds behind the page can leave it unconfident, in which case the corners start at the safe inset and you drag them — the tool works either way, it just will not pretend an edge it did not find. If the warp itself fails in a given browser, the page says so and asks you to drag the corners and try again.',
          'Camera failures get specific messages: a refused permission points at the browser\u2019s address-bar menu and offers the photo path inline, a missing camera says so, and a busy camera — another app holding it — says to close the other app. From the file side, only one page is read at a time: dropping several photos uses the first and says so, because a batch of tilted photos deserves individual corner work, not silent stacking.',
          'Two structural facts belong here. Captures and picked photos are downscaled once at intake to a 2400-pixel long edge, which is plenty for text pages and keeps canvas work inside this tab\u2019s memory — it is not a flatbed replacement for photographic prints. And the PDF carries pages as images: there is no text layer, so the result is not searchable. For searchable output, the text needs a different tool.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The camera feed, every capture, every straightened page and the PDF stay in this tab. Detection, warp and contrast are plain canvas math; the PDF is assembled in the browser by pdf-lib. Nothing uploads, and the network tab confirms it — the only bytes that move are the page itself loading.',
          'The one deliberate exception is in your hands: the first scanned page is staged as the file offered to the Continue on your phone handoff, and it only travels through that Drop room if you tap it. Leave the handoff alone and nothing leaves the tab.',
          'What persists in this browser is small and named: the contrast and auto-detect settings, under a settings key, so the next session starts as tuned as the last. Pages, captures and PDFs never persist.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Pages keep their own pixel size in the PDF rather than being forced onto A4 or Letter, which is why a receipt page and an A4 page can live in one document at their true proportions. The result line under Build PDF states the page count and the file size before the download click, so the output is never a surprise.',
          'Scanning beats photographing mostly at the corners and the contrast: the warp fixes the tilt and the auto-levels pass fixes the gray, but neither recovers a blurred shot, so hold still and let the focus settle before Capture page. Even, indirect light beats a lamp over your shoulder — glare is the one thing the contrast pass cannot remove.',
          'The confidence percentage in the status line is the detector scoring itself, and the guidance follows from it: a high score still earns the reminder to check each corner, because a confident guess on a busy desk is still a guess. The arrow-key nudge — 1% per press, 5% with Shift — is the precise way to finish a corner after a drag gets it close.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- business-card
  'business-card': {
    lede: [
      'Business Card Scanner reads a card so you do not have to type it: photograph the card or drop a photo, crop to the card with a rectangle you can drag or type, and the text is read on this device by a local OCR engine whose language model download is disclosed before the first run. The parse hands its guesses to an editable form — name, organization, email, phone, website, address, note — every field correctable before anything is saved. It reads one card at a time, on purpose: each card gets its own crop, its own language and its own check.',
      'The parsing is regex heuristics, not understanding, and the tool says so: card layouts vary, stylized fonts and mixed lines produce wrong guesses, and every field lands editable next to the raw OCR text so you can check the parse against the source before trusting it. What leaves the tab is a vCard 3.0 file you approved — escaped the way the spec requires and named after the person — while the card photo itself never does. An empty parse is shown as an empty parse, not papered over with guesses.',
    ],
    sections: [
      {
        heading: 'What Business Card Scanner is for',
        paragraphs: [
          'The pocketful of cards after a conference, the one card taped inside a notebook, the visitor\u2019s card you are about to lose — the job is always the same: get the details into a phone\u2019s contacts without retyping them and without sending the card to somebody else\u2019s cloud to do it.',
          'This tool reads one card at a time, on purpose. A card deserves its own crop, its own language choice and its own field check; a bulk pipeline that reads fifty cards unattended is also a pipeline that silently files fifty wrong phone numbers. Here, every parse is shown, every field is editable, and the download is the last step, not the first.',
          'The output is the standard it claims to be: vCard 3.0, the format a phone\u2019s contacts app imports directly, escaped the way the spec requires.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The crop stage exists because everything outside the rectangle is discarded before the read — desk background, fingers, the next card peeking into frame. The rectangle starts at a 6% inset, drags and resizes with a pointer, and can be typed in directly with X, Y, Width and Height fields for the fussy cases.',
          'The read is OCR running on this device. The engine and its per-language model are fetched the first time you use a language — roughly 2 MB of engine and 10–15 MB of model — and the page discloses that download before the first run happens, not after. Afterward the browser caches both, so the second card in the same language starts reading immediately. Progress and status stream into the page while it works, and the finished read reports an engine confidence percentage.',
          'Parsing is honest pattern-matching: regular expressions pick out the email address, phone number and web address, guess at the name and organization, and sweep everything else into an address and note bucket. The raw OCR text stays visible below the parse, and a Re-parse from the raw text button rebuilds the fields from the source. The vCard is assembled locally with the RFC 2426 escaping — commas, semicolons and newlines in values — the same builder the site\u2019s dedicated vCard tool uses.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Choose Camera or Photo file. The camera uses the rear lens first and releases it the moment a frame is captured; a refused permission or an absent camera is reported with a Pick a photo instead link inline. Frame the card, hold it steady, Capture card.',
          'Crop the card — drag the rectangle, or type the fields, as the stage\u2019s own heading puts it. The dimmed area outside the rectangle is what the OCR will never see. Crop this card moves to the read stage; Start over returns to the source.',
          'In the read stage, pick the Card language — English, Spanish, French, German, Italian, Portuguese or Dutch, a choice remembered for next time — and read the model-download line above the button. Press Read the card and watch the progress; the button becomes Read again for a re-run. When it finishes, the confidence line appears, the parsed fields fill on the right, and the Raw OCR text panel holds the unfiltered source.',
          'Check every field against the card — the page asks for this in the same breath as the parse, because the parse is heuristics. Fix what is wrong, then Download .vcf or Copy text. The download needs a name to be worth saving: without one, the button stays disabled, and with one the file is named after the person, like maria-garcia.vcf.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The language choice is the only setting, and it matters more than it looks: OCR accuracy depends on the model matching the card\u2019s language, and each language\u2019s model downloads once and caches, so picking the right one is a one-time cost per language. The choice persists in this browser; a card in a second language is one dropdown away.',
          'Crop tighter than feels natural. OCR reads clean text best, and the card\u2019s edges, a wooden table or a glossy brochure behind the card are all noise the rectangle can remove before the engine ever sees them. The X, Y, Width and Height fields are there for the last few pixels — the difference between a phone number reading cleanly and reading with a stray digit.',
          'When the parse looks wrong, work from the raw text rather than re-reading blindly: open the Raw OCR panel, see what the engine actually extracted, fix the fields by hand, or press Re-parse from the raw text after editing context. A second read rarely beats a first read of the same pixels; a checked field always beats a guessed one.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Dedicated card-scanner apps are good at volume and syncing: photograph fifty cards and they land in a CRM, deduplicated and searchable — for a sales team, that is worth their subscription and their cloud access to your contacts. Upload-based OCR sites read cards too, after the card image is sent to their server, which is the part a client\u2019s business card does not need.',
        ],
        list: [
          'Type nothing after a event: read each card, check the fields, keep the .vcf',
          'Keep a contact off a cloud CRM you do not otherwise use',
          'Recover a contact when the paper card is all you have',
          'Do it on a work machine or a phone where installing an app is not an option',
          'Verify what the OCR actually read, field by field, before anything is saved',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The parse guesses, and the failure modes are predictable: stylized display fonts, mixed name-and-company lines, phone numbers written with dots instead of dashes, and cards where the email and the website share a line all produce wrong or missing fields. This is why every field is editable and every guess is shown next to the raw text — the tool is built around being checked, not around being trusted.',
          'The confidence percentage is the honest signal: a high number still deserves a field check, but a low one means check everything twice. If the engine returns nothing at all, the raw text panel says so and the parse stays empty — usually the crop was too loose, the photo too small, or the type too faint for the read to find characters at all.',
          'The first run in a language needs a connection, because the engine and model come from a CDN; a dropped connection stops the read with an error that says nothing was uploaded and to try again when the connection is back. Photos below roughly card-resolution read poorly — the tool downscales oversized shots to a 2400-pixel long edge, but it cannot add detail a small photo never had.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The card never leaves this tab: capture, crop, OCR, parsing and the vCard build all run on this device. The one network event is inbound — the OCR engine and the language model, downloaded from a CDN on first use, disclosed on the page before it happens, and cached by the browser afterward. The card photo is not part of that traffic.',
          'What persists in this browser is the language choice alone, under a settings key. The photo, the crop and the parsed fields never persist — close the tab and they are gone.',
          'The cropped card is staged as the file offered to the Continue on your phone handoff, and it only travels through that Drop room if you tap the handoff. Leave it alone and the card stays where it started.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'vCard 3.0 is the exchange format contacts apps agree on: import the .vcf and the card lands as a person, not a note. The escaping is per the spec — commas, semicolons and newlines inside a value cannot break the file, which is the detail that separates a working contact from a mangled import.',
          'The crop is not cosmetic: everything outside the rectangle is discarded before the read, so a tight crop is the cheapest accuracy upgrade available. Photographing the card flat, under even light, with the type filling the frame does more than any setting after the fact.',
          'Two quiet behaviors worth knowing: the capture releases the camera immediately — a frame is all the tool needs — and the download button requires a name because a contact file with no name is a file nobody can find later. Both exist so the tool\u2019s defaults match what the output is for.',
        ],
      },
    ],
  },

  // ------------------------------------------------------- whiteboard-capture
  'whiteboard-capture': {
    lede: [
      'Whiteboard Capture turns the gray, dim photograph of a meeting board into a clean white image with dark ink: a flat-field white balance makes the board\u2019s own brightness map the white point, so shading and glare cannot hold the board gray, and a light auto-levels pass pins the ink black. The photograph every meeting produces — gray board, washed-out markers, a window glaring one corner — goes in, and the image worth sending to the team comes out as a plain PNG on your disk. No install, no sign-in — the browser is the app.',
      'There is one optional control — an ink-boost curve for faint markers, off by default — and a before-and-after proof that shows the exact image the PNG download saves, dimensions and file size included. The whole pipeline is canvas math on this device: the photo and the cleaned version never leave this tab, the output is a plain PNG on your disk, and the run takes seconds because there are no panels, masks or accounts in the way. The proof renders from the same canvas the download uses, so nothing about the file is a surprise after saving.',
    ],
    sections: [
      {
        heading: 'What Whiteboard Capture is for',
        paragraphs: [
          'Every meeting that ends with someone photographing the board. The photo is always disappointing: a whiteboard is never white in a photograph — room lighting shades it gray, a window glares one corner, and markers that looked bold on the wall come out faint. The notes are worth keeping; the photo is not worth sending.',
          'This tool exists for that handoff moment. Capture the board or drop the photo you already took, and the cleaner normalizes it: the board goes white across its shading, the ink darkens, and the output is a PNG ready for a chat, a doc or an archive folder. It is one job, done with one pipeline, and deliberately free of the options that make photo editors a meeting of their own.',
          'It does not straighten or crop — that is a geometry job, and the site\u2019s Document Scanner is the tool for tilted pages. This one fixes tone only, which keeps it fast enough to run on a phone between meetings.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The pipeline is three steps, in the open. First, a flat-field white balance: the image\u2019s own brightness map becomes the white point, pulled toward a near-white target, so a board that is darker on one side goes white across the whole surface instead of staying gray wherever the room light fell. This is the step that separates the tool from a global brightness slider, which would shift everything equally and leave the shading intact.',
          'Second, a light auto-levels pass pins the ends: the darkest two percent of pixels become ink-black and the brightest one percent become paper-white, at full strength. Markers land on the dark end; the board lands on the white end. Third, the optional ink-boost curve — off by default — pushes light grays further toward white and darkens what remains, for the faint dry-erase lines that survived the first two steps barely legible.',
          'The cleaned image encodes as PNG through the same canvas the proof rendered, so what you saw is exactly what downloads. The proof pair shows the original beside the normalized result with dimensions and file size, and the result line states what was applied — the white balance and the current ink-boost value — before you save.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Start camera and fill the frame with the board — the on-screen hint says the two things that matter: fill the frame, avoid glare. Press Capture board; the camera releases immediately, because a frame is all the tool needs. A refused camera permission or an absent camera is reported inline, and the drop zone below accepts a photo of the board instead.',
          'The proof appears: Original versus Normalized, with pixel dimensions and the PNG\u2019s size. For most boards this is already the result. If faint markers are hard to read, raise the Ink boost slider — the proof rebuilds as it moves — and watch the light grays clear while the ink darkens.',
          'Download PNG saves the cleaned image, named whiteboard.png. Start over clears the board and returns to the camera; a photo shared from the operating system\u2019s share sheet opens on the same path as a dropped file. One board at a time — dropping several photos uses the first and says so.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Ink boost is the only control, and its default is off for a reason: the white balance and auto-levels steps already handle most boards, and the boost is for the specific case of markers that read faint after normalization. The page\u2019s own guidance draws the trade-off plainly — higher values push light grays toward white and darken the ink, and can flatten subtle shading in return.',
          'Practically: raise it in small steps and watch the proof. Black, blue and dark markers usually need nothing; the pale colors that photograph faintly are what the curve is for. If a board has colored shading you care about — sticky notes, drawn diagrams with gray fills — keep the boost low or at zero, because the curve that whitens faint ink whitens faint shading too.',
          'The ink-boost default persists in this browser under a settings key, so a value that suits your office\u2019s notoriously under-inked markers is remembered for the next meeting. The photo and the PNG never persist.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A photo editor can produce the same result — after a white-point picker, a levels panel and a mask for the glare, on software that assumes you know those words. A phone\u2019s built-in document mode often gets close, on the models that include one, as part of an app that wants the file in its own cloud afterward. This page does the one pipeline with the proof visible and the output a plain PNG on your disk.',
        ],
        list: [
          'Send meeting notes as a clean PNG instead of a gray photo',
          'Normalize a photo a colleague already took, from any machine with a browser',
          'Keep a board image on your own disk rather than a notes app\u2019s cloud',
          'Do it in the thirty seconds before the next meeting starts',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Glare and hard shadows are the honest limits: the flat-field white balance lifts broad, gradual shading, but a specular highlight — the window reflected in the board — is gone from the pixels, and the stretch cannot bring it back. The page says so before you shoot: frame the board squarely and avoid reflections for the cleanest result. Moving one step sideways is usually enough to move the glare off the writing.',
          'The pipeline is tonal only — white balance, levels, optional boost, nothing else. It does not sharpen, so a blurry photo stays blurry; it does not straighten, so a badly tilted board should go through the Document Scanner instead, which shares this tool\u2019s device-first rules and adds the perspective warp; and it does not crop, so frame the board in the camera or crop the photo beforehand.',
          'One board per photo, one image per drop — extra files are counted and ignored with a message. A file that is not an image is refused with the formats named, and a photo this browser cannot decode is reported as such rather than half-processed.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The photo and the cleaned version never leave this tab — the stretch and the curve are plain canvas math, and the PNG is encoded by the same canvas the proof rendered. Nothing uploads; the network tab shows nothing but the page.',
          'The ink-boost default is the only thing that persists, under a settings key in this browser. The photo, the normalized result and the downloaded file\u2019s source blob all live in the tab and disappear when it closes.',
          'The cleaned PNG is staged as the file offered to the Continue on your phone handoff, and it only moves through that Drop room if you tap the handoff yourself.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The flat-field idea is worth understanding once: instead of assuming the board is white and brightening everything, the tool reads the image\u2019s own brightness landscape and uses it as the map of what should be white. That is why a board shaded by a window comes out evenly white while a global brightness slider would leave the shading in place.',
          'The output is PNG rather than JPEG, which suits the content: boards are flat color and hard edges, exactly where JPEG compression smudges, and the proof\u2019s file-size line shows what the choice costs in bytes. The intake downscales captures and photos to a 2400-pixel long edge, plenty for a wall of handwriting and gentle on this tab\u2019s memory.',
          'Shooting technique still matters, because the pipeline cannot invent what the sensor missed: even light beats a ceiling spotlight, straight-on beats an angle, and in focus beats almost in focus. The proof pair makes the quality of the source obvious in one glance — that is its job.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- barcode-reader
  'barcode-reader': {
    lede: [
      'Barcode Reader decodes barcodes from images, entirely in this tab: drop up to 20 pictures — screenshots of tickets, photos of posters, product labels — and every finding comes back labeled with its symbology in words, the engine that read it, and the raw payload as text you can copy or inspect before trusting it. Pasted images and a QR drawn in the tab work the same way, and decoded codes land one row per image as each file finishes decoding. Nothing is summarized away — the table is the evidence.',
      'QR always decodes, through a bundled jsQR engine that runs in every browser. When the browser ships the native BarcodeDetector, it joins in and adds EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Data Matrix, Aztec and PDF417 — and when it is absent, the page says plainly that QR is the only symbology it can read here, no pretending. Links, Wi-Fi joins and contact payloads are shown as text and never opened, dialed or joined automatically; nothing uploads. A payload that looked harmless as a pattern can read differently as text — that gap is this page\u2019s reason to exist.',
    ],
    sections: [
      {
        heading: 'What Barcode Reader is for',
        paragraphs: [
          'The code is already a picture: a screenshot of a ticket, a photo of a parcel label, a QR poster saved from a feed, a product shot with the barcode in frame. A phone camera reads such codes live, but only by pointing at the world — it is the wrong tool for a file, and its habit of acting on what it reads is the wrong behavior for a code you do not trust yet.',
          'This page is the file-shaped, cautious counterpart. It decodes the image, names what it found, and hands you the payload as text — a URL stays text, a Wi-Fi join stays text, a vCard stays text — so you can read what a code actually says before any camera or app acts on it. That makes it a verification bench as much as a decoder: check the sticker before printing a hundred of them, check the poster before scanning it with a phone that opens links.',
          'It is also a small batch reader: twenty images per run, decoded one at a time, one row per image with every code it contained.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Two engines, stated honestly on the page. Engine one is jsQR, a pure-JavaScript QR decoder bundled with the page and loaded lazily on first decode — it runs in every browser and reads only QR. Each image is drawn to a canvas with its long edge capped at 1600 pixels, the pixels are handed over with both normal and inverted polarity tried, and when nothing is found the image is drawn once more at twice that capped size to rescue small or soft codes.',
          'Engine two is the browser\u2019s own BarcodeDetector, detected after the page mounts. When it exists, it is constructed with the tool\u2019s symbology list — QR, EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Data Matrix, Aztec and PDF417 — and browsers that reject the format option fall back to constructing it bare, all inside error handling so a half-implementation degrades to QR instead of breaking. When the API is absent entirely, the availability card says QR is the only symbology that decodes here. No pretending.',
          'When both engines run, both read every image and the findings merge per file: the same payload found twice collapses to one row, with the native detector\u2019s reading kept because it names the symbology, where jsQR only ever speaks QR. Findings that fail — a detector error on one pass, for instance — surface as notes on the file\u2019s row rather than disappearing.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'The availability card at the top says what this browser can decode before you drop anything — Native BarcodeDetector present, with the full symbology list, or the plain statement that QR decodes in every browser here while the rest cannot be read on this page. Below it sits the drop zone: png, jpg, webp and bmp, up to 20 images per run.',
          'Three ways in: drag files or pick them, paste with the Paste images button or plain Ctrl+V, or press Try a sample QR — the sample is drawn in this tab by the installed QR library and fed through the exact same decode path as a dropped file, so it lands in the results like any other image. Files that are not images are refused up front with the accepted formats named.',
          'Results fill one row per image as each decodes: the file name and size, a count chip, and for every code found a labeled block — the symbology in words, via the engine that read it, the payload as monospace text, a Copy button, and for QR a smart-parse line that names what the payload looks like: a URL, a Wi-Fi join with the password inside it, a vCard, an email, a phone number, a location, or plain text. The footer repeats the rule: links and phone numbers are shown as text only — nothing is opened, dialed or joined automatically.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Two switches live under the Decoding heading, and both are on by default. Use the native BarcodeDetector when present adds the retail and industrial symbologies in browsers that ship the API; switch it off when you only care about QR, or when a particular browser\u2019s detector produces findings you would rather cross-check with jsQR alone — the availability card notes when the detector is present but switched off.',
          'Retry once at 2x when nothing is found redraws the image at twice the capped size for a second pass, which rescues codes that are small in the frame or softened by compression. The cost is time and memory on the retry pass, so for a batch of clean, large codes, switching it off speeds the run; for screenshots of dense codes, leave it on.',
          'Flipping either toggle re-decodes everything already in the table, on purpose: the previous verdicts were produced under the old settings and are stale by definition. The toggles persist in this browser, so a tuned setup carries into the next session.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A phone camera is faster for the physical world — point it at a shelf and the code is read before you have unlocked anything else. Where this page wins is files and caution: the image already exists, the payload arrives as text, and nothing acts on it without you.',
        ],
        list: [
          'Read what a QR poster actually encodes before a phone that opens links scans it',
          'Decode a barcode from a screenshot, where no camera can help',
          'Check a Wi-Fi join code\u2019s payload — including the password — before joining',
          'Verify one printed sample before committing a run of labels',
          'Read twenty images in one pass without sending any of them to a decoding site',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The symbology ceiling is the first limit: without the native BarcodeDetector, EAN, UPC, Code 128, Code 39, Data Matrix, Aztec and PDF417 cannot be decoded on this page at all — the availability card says so before you drop anything, and a failed row\u2019s note repeats it. QR never hits this ceiling; the bundled engine reads it everywhere.',
          'A row marked not decoded carries its reason: No code found in this image, with a note stating the exact sizes tried — the capped base and the 2x retry — and which engines ran. Usual causes: the code is blurred, glared, cut off at the image edge, or smaller than the retry can sharpen into contrast. A corrupt file reports itself — an image claiming zero pixels is told as it is.',
          'The input ceiling is 20 images per run, and the accepted formats are png, jpg, webp and bmp — GIF is not accepted here, unlike the site\u2019s image converters, because a still frame of an animation is rarely where a useful code lives. Clipboard reading is a browser permission: a blocked paste is reported with the advice to press Ctrl+V instead, and a clipboard with no image in it says so.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Images are decoded in this tab — the Canvas API draws them, the bundled jsQR engine and your browser\u2019s own BarcodeDetector read the pixels, and nothing is uploaded anywhere. The sample QR is drawn locally too. The network tab shows nothing but the page.',
          'What persists is the pair of engine toggles, under a settings key in this browser. The images and their decoded text never touch storage — close the tab and every payload read here is gone.',
          'The one deliberate touchpoint is yours: Copy places a payload on your clipboard when you press it, and a failed copy is reported with the advice to select the text manually. Nothing else leaves the page, and nothing on it follows a payload\u2019s instructions.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The symbology list splits into two families, and the split explains most real-world reads. EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and Code 39 are one-dimensional barcodes — the striped kind on retail packaging and logistics labels, carrying short numeric or alphanumeric strings. QR, Data Matrix, Aztec and PDF417 are two-dimensional — square or stacked patterns carrying far more: URLs, contact cards, ticket payloads.',
          'The 1600-pixel cap is a deliberate memory trade: a worst-case canvas at twice that edge is an RGBA buffer of roughly 40 MB, which keeps a 20-image run predictable. The cap rarely hurts — codes are small relative to photos — and the 2x retry exists precisely for the borderline cases.',
          'The smart-parse line is prefix-based and honest about being a guess: it names what a payload looks like and never follows it. That is also why a Wi-Fi join code is worth decoding here first — the network name and password sit inside the text in plain sight, and a payload that looked like a link in a camera app turns out, in the text, to be something else entirely.',
        ],
      },
    ],
  },
}
