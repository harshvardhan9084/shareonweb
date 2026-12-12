import type { AppArticle } from '@/lib/article-types'

// Q7 long-form batch A — qr, pdf, images, json. Depth pattern: what it is,
// how it works in this tab, step-by-step, choosing settings, when it beats
// installed software, honest limits, where your content goes, details worth
// knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q7_A: Record<string, AppArticle> = {
  // --------------------------------------------------------------------- qr
  qr: {
    lede: [
      'QR Studio makes the kind of QR code you can actually deploy: seven payload types — links, plain text, Wi-Fi join codes, vCard 3.0 contact cards, UPI payment intents, pre-addressed email and phone-dial codes — plus the design controls that decide whether a code scans in the real world: error correction, quiet zone, size, a live contrast check and an optional center logo.',
      'Every code is drawn on this device with a local QR engine, and the raw encoded payload is always visible before you print. There is no account, no watermark and no per-code fee: download one code as a PNG or a vector SVG, present it at projector scale for a room to scan, render a batch into a ZIP of named PNGs, or read real-world codes back with the Scan tab.',
    ],
    sections: [
      {
        heading: 'What QR Studio is for',
        paragraphs: [
          'A QR code is text rendered as squares: the payload is encoded directly into the pattern, and any camera can decode it. What separates a code that works at a cash counter from one that fails in front of a customer is everything around the pattern — which payload type the phone recognizes, how much error correction protects it, whether the contrast survives printing, and whether what is encoded is what you meant to encode. This page exists to get all four right.',
          'The payload tabs cover the everyday jobs: a Link code opens a browser, Text carries any note, Wi-Fi joins a network without the password being read aloud, Contact card lands in a phone as a person, UPI opens a payment intent in GPay, PhonePe, Paytm or a bank app, Email opens a pre-addressed message, and Phone starts a call. The Scan tab works the other direction: point the camera at a code, or drop in an image of one, and the payload comes back as text with sensible actions.',
          'Because the payload is encoded directly, the codes are static and permanent: they answer to nobody and cannot lapse with a subscription. That is the right shape for printed signage, product labels and payment posters — and the wrong shape only when you need to change the destination after printing, which no static tool of any kind can do.',
        ],
      },
      {
        heading: 'How the code is drawn inside your browser',
        paragraphs: [
          'The flow is pure text in, squares out. The form fields are assembled into the payload string for the type you picked — the Wi-Fi string with its spec escaping, the vCard block, the upi://pay URL — and that string is handed to the qrcode library, which loads in its own chunk the first time a code is drawn. The library computes the module matrix and paints it onto a canvas at preview scale; a logo, if you add one, is drawn over the center on a white pad afterward.',
          'The preview re-renders on every keystroke, so the code you are looking at is always the code you have. If the content is too long for one QR code, the page says exactly that instead of silently producing an unscannably dense pattern — and the download buttons stay disabled until the problem is fixed.',
          'Vector export works differently, and honestly: the SVG is built from the raw matrix itself, one rectangle per dark module, with your chosen quiet zone and colors, so it prints crisply at any size. The one trade-off is stated on the page: the logo is layered over the raster canvas, so SVG export draws the plain code — logos are PNG-only.',
        ],
      },
      {
        heading: 'Step by step: from payload to file',
        paragraphs: [
          'Pick a tab and fill in the details — the code renders as you type, with no button to press. Below the form sit the design controls: colors, error correction, size, quiet zone, logo. Under the preview, the encoded payload is shown in full with a copy button, and that is where you check the Wi-Fi password, the payee ID or the amount exactly as a phone will read them.',
          'When the code looks right, download it: PNG at the size you set, or SVG for print work. Present mode fills the screen with one giant code on plain white for a room to scan, and Esc exits. Clear all empties every content field at once.',
          'For runs of codes, the batch box takes over — it is described in full further down. The single-code loop is deliberately short: fill, verify the payload, download. Nothing asks for an email address in between.',
        ],
      },
      {
        heading: 'Choosing the settings that decide whether it scans',
        paragraphs: [
          'Error correction is the setting people skip and then need. L tolerates 7% damage, M 15% (the default), Q 25% and H 30% — higher levels add redundancy so a scuffed, creased or partly covered code still decodes. A center logo covers modules by design, so pairing one with L or M triggers a warning on the page and a one-click switch to H. Higher correction costs capacity — the same content needs more modules at H than at L — so for long payloads with no logo, M is the sensible middle.',
          'The quiet zone is the blank border scanners use to find the code\u2019s edge; this tool lets you set it from 0 to 4 modules and defaults to 2, the safe choice. Download size runs from 128 to 2048 pixels — bigger matters for print, not for screens. The foreground swatches start at black because black on white is the scanner-safest combination there is, and the contrast checker runs continuously: below 3:1 you get a warning telling you to darken the foreground or lighten the background before this reaches a printer. A transparent background is supported for overlays, and the check then assumes paper white, which is what a transparent PNG actually prints onto.',
          'The logo slider scales the image between 12% and 30% of the code width, drawn on a small white pad so it stays legible over the modules. The range has a ceiling on purpose: the bigger the logo, the more error correction the code needs, and the guidance on the page keeps that pairing honest.',
        ],
      },
      {
        heading: 'The structured payloads, field by field',
        paragraphs: [
          'Wi-Fi mode builds the standard network string the way the spec requires: the security type (WPA, WEP or Open), the network name, the password, and a flag for hidden networks. Special characters in the name or password — semicolons, commas, colons, quotes, backslashes — are escaped exactly as the Wi-Fi QR spec demands, which is the step naive generators skip and picky phone cameras punish. A network with a password and an empty password field is flagged before you download anything.',
          'Contact card emits vCard 3.0 with eight fields — name, organization, job title, phone, email, website, address and a note — so a scan lands in contacts as a person, not a paragraph of mangled text. UPI mode emits the standard upi://pay intent: the payee ID (the @ is required and checked), the payee name shown in the app, an optional fixed amount in INR — leave it blank and the payer enters one — and a note that lands on the payment. It works in GPay, PhonePe, Paytm and bank apps on Android and iOS. Because payments go where the code says, verify the ID twice before printing a thousand of them.',
          'Email builds a mailto: code with an optional subject — nothing is sent until the scanner writes the message. Phone builds a tel: code; spaces are stripped, and a leading + with the country code makes it work abroad. Link mode adds https:// for you when you leave the scheme out, because bare domains scan into some camera apps as plain text instead of opening a browser.',
        ],
      },
      {
        heading: 'Batch, Present and Scan: codes beyond the single sticker',
        paragraphs: [
          'Table tents, locker labels, order links: usually the job is a hundred codes, not one. Batch mode takes one payload per line — links or text, up to 200 — and renders every line at your chosen size and design settings into a ZIP of sequentially named PNGs, assembled locally with JSZip. Structured payloads (Wi-Fi, contact card, UPI, email, phone) are deliberately one-of-a-kind: each contains unique details worth checking individually.',
          'Present mode is for the moment a room full of people needs to scan the same code — a workshop slide, a payment counter, a restaurant table. One click fills the screen with the code at projector scale on plain white, quiet zone generous, re-fitting live if the window resizes or the device rotates. Esc exits, and so does leaving full screen by any other route.',
          'The Scan tab closes the loop: decode with the camera, or from an image file on disk. Decoding prefers the browser\u2019s native BarcodeDetector and falls back to jsQR where the browser does not have one. Parsed payloads get honest actions — URLs open, Wi-Fi payloads reveal the SSID and password, vCards extract their fields — which makes the Scan tab a verification bench: print one copy, scan it, confirm, then order the stickers.',
        ],
      },
      {
        heading: 'Limits, print reality and troubleshooting',
        paragraphs: [
          'A QR code has a fixed capacity, and content past it simply refuses: the page tells you the content is too long for one code and to shorten it. Higher error correction adds redundancy, which costs capacity, so the ceiling arrives sooner at H than at L — trim the URL or drop a level if the code carries no logo.',
          'The contrast warning is not decoration: light-on-light codes look fine in the preview and fail on paper. Aim for 3:1 or better and prefer dark foregrounds. For print, the page\u2019s own tip holds: keep the quiet zone, print at least 2×2 cm, and choose matte surfaces — glossy laminate eats contrast. Test-scan one copy with the Scan tab before committing to a print run.',
          'Two format facts worth knowing before you design: SVG export draws the plain matrix without the center logo, and batch renders PNG only. Both are stated where the buttons are, so nothing about the output is a surprise after the download.',
        ],
      },
      {
        heading: 'What happens to your payloads',
        paragraphs: [
          'Codes are drawn on this device with a local renderer: payloads, logos and batch exports never touch a server. You can confirm it in the browser\u2019s network tab, which will show nothing but the page itself. Wi-Fi passwords, UPI IDs and contact details are exactly the secrets that should never be pasted into an upload-based generator; here they are not even transmitted.',
          'What little the page remembers stays in this browser: your style settings — size, colors, error correction, logo scale — persist so the next code matches the last, while every content field (links, Wi-Fi passwords, contact details, batch lists) lives only in the tab and disappears when you close it.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------------- pdf
  pdf: {
    lede: [
      'PDF Toolkit does the page surgery people usually hand to an upload site: merge several PDFs in the order you choose, organize one PDF page by page with real thumbnails — reorder, rotate, delete, restore — extract exact page ranges into a fresh file, or cut a document every N pages and take the parts as individual PDFs or one ZIP.',
      'All of it happens on this device. pdf-lib, a PDF assembly engine that runs in the browser, does the copying; pdf.js draws the thumbnails and the before-download proof. Nothing is uploaded, which is the point: contracts, invoices and medical letters are exactly the files that should not be sent to a stranger to be rearranged.',
    ],
    sections: [
      {
        heading: 'What the toolkit does',
        paragraphs: [
          'Three jobs, one page. Merge takes any number of PDFs and appends them, page for page, in an order you control with arrows. Organize opens a single document as a grid of live thumbnails where each page can be rotated, moved earlier or later, deleted or restored. Split takes one document apart: extract pages by range into a fresh PDF, or divide it every N pages into sequentially named parts.',
          'The split between the modes follows the files. Drop one PDF and the workspace opens with two tabs, Organize pages and Split & extract. Drop two or more and they queue up as a merge list instead — and every later drop appends to it, so a merge can be assembled from files found one at a time.',
          'Everything the toolkit produces is a copy: the merged, rebuilt and extracted files are new PDFs downloaded to your disk, and the originals are never modified.',
        ],
      },
      {
        heading: 'How the surgery works inside the tab',
        paragraphs: [
          'The pages themselves are never re-drawn. pdf-lib copies page objects from the source documents into a new document in whatever order and rotation you set, which is why the output keeps what the input had: text stays selectable and searchable, vectors stay sharp, and the result does not balloon into a pile of screenshots.',
          'pdf.js does the seeing. It renders each page to a small thumbnail so the organize grid shows real pages rather than numbered boxes, and it renders page one of every finished result so you see the proof of a merge, rebuild or extract before the download click.',
          'The memory model explains the one hard limit: the toolkit holds every page\u2019s bytes in this tab at once, which is why a single PDF is capped at 100 MB. A file over the cap is named and refused with the reason, not silently accepted and choked on. For bigger documents, split them with a desktop tool first and bring the halves here.',
        ],
      },
      {
        heading: 'Step by step: drop to download',
        paragraphs: [
          'Drop one PDF onto the zone. Thumbnails render as you watch — the first 60 pages, with a Load all pages button for longer documents — and the header counts what you have: pages, size, how many are kept. In the Organize tab, each thumbnail carries four controls: rotate (each click adds 90°, stacked on the page\u2019s own rotation), move earlier, move later, and delete, which dims the page and can be undone with restore.',
          'The Split & extract tab offers two modes. Extract pages takes ranges typed like 1-3, 7, 12- — open ends run to the last page — and a live counter tells you how many pages the range selects before you run it; mistakes like a backwards range are flagged inline, in plain words. Split every N pages cuts the document into parts of that size, and 1 means every page becomes its own PDF.',
          'Rebuild PDF produces the organized file; Extract selected pages and Split into parts produce theirs. Results appear as cards with a rendered first page and a download button, and split parts download one by one or all together as a ZIP. Start over clears everything, with a confirmation step so a stray click cannot lose an hour of arranging.',
        ],
      },
      {
        heading: 'Choosing the right operation',
        paragraphs: [
          'Reorder, rotate or delete — that is the Organize tab, and it fits the jobs where the pages are wrong: a scanned file with sideways pages, a report with a duplicated sheet, a contract whose signature page migrated. Rotation is permanent in the output and text-preserving, so a corrected scan stays a real PDF.',
          'Extract fits \u201CI need pages 4-6 of this forty-page thing\u201D: applications, ID documents, chapters, the three pages a form actually asked for. Extraction takes pages in document order regardless of how the organize grid is arranged, which keeps the result predictable.',
          'Split every N pages fits bulk work: an invoice run cut per client, a slide deck divided per session, a long scan chunked into email-sized pieces. The parts are named with their page span, so a folder full of them reads itself. And when the job is simply \u201Cput these together\u201D, the merge list — arrow ordering, an editable output name, more files appended whenever you find them — is the whole interface.',
        ],
      },
      {
        heading: 'Proof before every download',
        paragraphs: [
          'Every finished result renders its first page before you download it, from the actual output bytes: the merged file, the rebuilt file, the extracted range, the first split part. It is a small thing that changes the experience — you are not downloading, opening and hoping; you are looking at the result first.',
          'The organize grid stays live after a rebuild, and the result card knows it: change the grid after building and the card marks the download stale, saying the grid has changed since this rebuild, so an outdated file cannot sneak out. Keep editing and rebuild again; the document stays loaded either way.',
          'The toolkit also remembers, in this browser only, the organize choices for the document you worked on — page order, rotations, deletions. Reopen the same file (same name and page count) and the grid comes back as you left it; a different file always opens fresh.',
        ],
      },
      {
        heading: 'When it beats installed software and upload sites',
        paragraphs: [
          'Desktop PDF suites are heavy, paid and licensed per machine; upload-based sites are free until the file is confidential, which is exactly when it matters. This toolkit fits the space between, and these are its home jobs:',
        ],
        list: [
          'Merge scanned pages into one document before sending it',
          'Delete a signature page, a blank sheet or an accidental scan before printing',
          'Extract the pages an application actually asked for from a long PDF',
          'Rotate sideways scans upright, permanently and without re-rendering',
          'Cut an invoice run into per-client parts, delivered as one ZIP',
          'Do all of it on a locked-down work machine or a phone, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 100 MB per-file cap is the honest cost of holding everything in memory; over-cap files are refused by name with the reason. Password-protected files are detected and explained: the single-document workspace refuses them — unlock the file first, then organize or split it — while a merge warns that protected inputs may produce unreadable pages. Corrupted files get the same candor: not a readable PDF, it may be corrupted.',
          'Non-PDF files are skipped with a count, not smuggled in and half-processed. And if thumbnails fail to render but the document reads, split and merge still work — rendering is the display layer, not the surgery.',
          'One structural limit is worth naming plainly: the toolkit moves and rotates whole pages; it does not edit their content. Rotating a page turns it; it does not straighten a tilted scan inside the page — that is an image job. And if every page is marked for deletion, nothing would remain, so the toolkit says so instead of producing an empty file.',
          'After a result is built, the next steps are one click away on the same privacy terms: compress this PDF, extract its text, convert it to images.',
        ],
      },
      {
        heading: 'What happens to your document',
        paragraphs: [
          'The PDF is read into this tab, its pages are copied and arranged in memory, and the result is written out as a download. No network request carries any part of the document, which you can verify in the browser\u2019s network tab: the page has nothing to send it to. Confidentiality here is a property of the architecture, not a promise in a policy.',
          'Close the tab and the work disappears from memory. The original on your disk was never touched, and no copy sits on a server waiting to be deleted, retained or breached — because none was ever made. The only thing remembered between visits is the small settings file in this browser: your output name, split mode and, for the same document, the organize grid.',
        ],
      },
    ],
  },

  // The registry id is `image` (page slug /image) — the article key matches it.
  image: {
    lede: [
      'Image Toolkit is one workbench for the jobs images always need, in nine modes: compress to a quality level or an exact target size, convert between PNG, JPEG and WebP, resize by pixels or percentage, crop with a draggable box, rotate, flip, pixelate, turn black & white, and adjust brightness, contrast, saturation, warmth and sharpness — across one image or a whole batch.',
      'Every pixel is processed on this device with the browser\u2019s own Canvas engine and encoder. There is no upload step, so there is no upload risk: your photos — the camera-roll kind, the ID-document kind, the screenshots-with-passwords kind — never leave the tab, and the work still finishes in seconds.',
    ],
    sections: [
      {
        heading: 'What the workbench does',
        paragraphs: [
          'The nine mode chips are the table of contents. Compress shrinks files with a quality slider, or aims at an exact target size and finds the quality that fits. Convert moves images between PNG, JPEG and WebP, with a one-line honest note beside each format\u2019s trade. Resize works by pixel dimensions or percentage with the aspect ratio locked, plus fit-within presets that land an image inside a frame without distorting it.',
          'The fix-up modes handle shape and tone: crop draws a box on the live preview with ratio locks and a rule-of-thirds grid; rotate does exact quarter turns and fine-angle straightening; flip mirrors horizontally or vertically; pixelate blocks a whole image or just a selected region; black & white is either a grayscale conversion or a hard threshold with an automatic setting; adjust stacks brightness, contrast, saturation, warmth and sharpening into one pass.',
          'Batch is not a separate tool: drop fifty images and every mode applies to all of them, with per-file results you download individually or as one ZIP.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Images are decoded into bitmaps by the browser, transformed on an offscreen canvas, and re-encoded with the encoder your browser ships — the same one that saves images anywhere else on this device. No conversion library, no server-side encoder: output quality matches what your own machine produces, and the whole batch runs at local CPU speed.',
          'The live preview runs the exact code path the output will: the first image re-renders with your current settings on every tweak, so the result you see is the file you save. There is no separate \u201Capply\u201D layer between the preview and the download.',
          'The one engineering limit is memory, and the tool states it rather than hiding it: anything above 100 megapixels is refused outright — decoding it is the memory spike — and anything above 25 megapixels is downscaled to fit before the canvas work, so a batch of huge photos cannot freeze the tab.',
        ],
      },
      {
        heading: 'Step by step: drop to download',
        paragraphs: [
          'Drop one image or fifty — PNG, JPEG, WebP, GIF and BMP are accepted. New to the tool? Try a sample photo: one is generated in this tab, drawn locally, so every mode can be rehearsed before a real photo is touched.',
          'Pick a mode and set the options; the preview updates as you go. Process now runs the batch, and each result shows the real numbers — dimensions, size before, size after, the saving as a percentage — alongside the original. The compare view slides the original and the result over each other with a draggable divider, so the quality call is made with your own eyes rather than a brand\u2019s promise.',
          'Download results one by one or all at once as images.zip. When the job continues elsewhere, the handoff row points at the natural next steps — the Upscaler for 2-4× enlargement, the Background Remover, Watermark Studio and OCR Studio — each starting from the file you saved, not from tab memory.',
        ],
      },
      {
        heading: 'Compress, convert and resize: the settings that matter',
        paragraphs: [
          'Compress has two shapes. The quality slider is the honest dial: drag it, watch the preview, stop where the file looks right. Target size is the dial for forms with hard limits: type the size in KB and a binary search re-encodes the image, halving the quality range seven times until it settles on the largest quality that lands at or under your target. Target-size works on JPEG and WebP, and compress exports WebP — usually the smallest re-encode the browser can produce.',
          'Convert is three choices with their trade-offs printed next to them: PNG keeps transparency and exact pixels at a bigger size, JPEG suits photos at a quality cost, WebP usually beats both for the web. Converting to JPEG fills transparency with white rather than letting it turn black — one of those small honesty details that only matters once, and then permanently.',
          'Resize takes exact pixels with an aspect lock, a percentage from 5 to 400, or the fit-within presets: Instagram square, Story/Reel, HD, Full HD, 4K and avatar. Presets land the image inside the frame without distorting it. Enlarging past the original size is allowed, with a warning worth reading: the extra pixels are interpolation, not recovered detail.',
        ],
      },
      {
        heading: 'Crop, rotate, flip and the rest of the fix-ups',
        paragraphs: [
          'Crop is drawn, not typed blind: a draggable box with corner and edge handles sits on the live preview, ten ratio presets — free, original, 1:1, 4:3, 16:9, 3:2, 5:4, Golden, A4 and Story — lock the shape, a rule-of-thirds grid helps composition, and Shift breaks the ratio mid-drag (in Free mode it locks to the image\u2019s own proportions instead). Arrow keys move the box, Shift+Arrow moves it faster, Alt+Arrow resizes it from the bottom-right corner, and the box stays in two-way sync with the exact left/top/width/height fields. In a batch, the box set on the first image is applied to every file, clamped to each image\u2019s own bounds — stated as clamped, not silently failing.',
          'Rotate separates the exact from the approximate. Quarter turns — 90°, 180°, 270° — move pixels without resampling them: no blur, no softening, with 90° and 270° swapping width and height. Any fine angle from −180° to +180° straightens a crooked shot, and the page says plainly that fine angles resample and can soften detail slightly, with an enlarge-background option that pads the canvas so the corners survive. Flip mirrors horizontally, vertically or both.',
          'Pixelate collapses blocks of 2 to 100 pixels to one color, over the whole image or a drawn selection — the screenshot-before-sharing job. Black & white runs grayscale or a 0-255 threshold, with Auto (Otsu) reading the first image\u2019s brightness histogram to pick the split for you. Adjust is the tone pass: brightness, contrast and saturation around a 100 neutral, warmth from −100 to +100, sharpening from 0 to 100 — all previewed live and applied in one pass.',
        ],
      },
      {
        heading: 'When it beats installed software and upload sites',
        paragraphs: [
          'Photo sites want accounts and watermark the free tier; desktop editors take longer to open than the job deserves. This workbench fits the middle, where most image work actually lives:',
        ],
        list: [
          'Shrink photos to the exact size a form, portal or visa application demands',
          'Convert a batch of PNGs to WebP to make a site faster',
          'Resize for a marketplace listing or a profile picture without distorting it',
          'Crop a screenshot to the region that matters, or pixelate the part that must not be shared',
          'Straighten a scan, flip a mirrored shot, wash a photo to black & white for print',
          'Reduce a camera roll before sending it over a metered connection',
        ],
      },
      {
        heading: 'Limits, formats and troubleshooting',
        paragraphs: [
          'The caps are stated in the drop zone, not discovered by failure: images over 100 megapixels are refused, and anything over 25 is downscaled before work to protect the tab\u2019s memory. Both numbers exist because decoding is the expensive step; a refusal is the tool being honest about what it can hold, not the file being wrong.',
          'Format behavior is explicit: PNG keeps transparency, JPEG flattens it onto white, WebP supports it. GIF and BMP are accepted as inputs; output comes out as PNG, JPEG or WebP, the three formats the browser encodes.',
          'When a result looks wrong, the compare divider answers why in one slide: if the original looks sharp and the result looks soft, the quality went too low or the image was enlarged past its real detail — both of which the preview showed before the download. Processing never modifies the originals on disk; results are fresh files, so a bad run costs nothing but a re-run.',
        ],
      },
      {
        heading: 'What happens to your photos',
        paragraphs: [
          'Images are decoded, transformed and re-encoded inside this tab, and nothing leaves the device: no request carries your pixels, so no server can log, retain or train on them. The network tab will show nothing but the page — there is no upload code to point at.',
          'Close the tab and it is all gone from memory; the originals on disk were never touched. The settings that persist in this browser are the control defaults only — mode, quality, resize and crop choices — never a single image.',
          'Two details round out the picture: the saving percentage on each result is computed from the real bytes, not a promised ratio, and the generated sample photo means every claim on this page can be checked in ten seconds without handing over a file first.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------------- json
  json: {
    lede: [
      'JSON Formatter formats, validates and minifies JSON, and when the JSON is broken it does not just say \u201Cinvalid\u201D: it points at the exact line and column and shows the parser\u2019s own message, so a stray comma takes seconds to find instead of a scroll-and-stare session. A Text/Tree toggle adds a collapsible tree of the parsed value, with a filter for finding a key in a large payload.',
      'The engine is the one your browser already ships: its own JSON parser and stringifier, running in this tab. Nothing is sent anywhere — which matters because the JSON people paste into formatters is often the JSON they should not paste anywhere: API responses with real user data, config with credentials, tokens.',
    ],
    sections: [
      {
        heading: 'What the formatter does',
        paragraphs: [
          'Four buttons do the work. Format pretty-prints with two or four space indent — the two styles every codebase argues about, both here. Minify strips every byte that is not data, for payloads going into a request or a config. Sort keys rewrites every object with its keys alphabetized, recursively.',
          'Validation is not a separate mode; it is the gate every action passes through. Paste JSON and a live stats line appears when it parses — array or object, key count, depth, size in bytes, and the word valid. When it does not parse, the error panel shows the line, the column and the parser\u2019s message instead.',
          'The tree view is the reading side: the parsed value rendered as a collapsible structure you can open level by level, filter by key or value, and expand or collapse wholesale. Together the two views cover both jobs — fixing broken JSON and understanding working JSON.',
          'JSON comes from everywhere — REST APIs, config files, webhooks, log lines — and it is always the same standard, so one strict formatter covers all of it. What this page does not do is equally worth knowing: it does not check a payload against a schema, diff two documents or convert between formats; the site keeps schema checks and path-level diffs as their own tools, each under the same local-only rule.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'There is no formatter library behind this page. The parse is JSON.parse and the output is JSON.stringify — the same primitives your browser\u2019s console and every web app on your machine use, with the same strictness. That is why the error messages are real: they are the parser\u2019s own, translated into a line and column.',
          'The translation is the piece worth describing. A JSON.parse error arrives with a character position; the formatter converts that position into the exact line and column in your text and prints both with the message. If a parser ever reports no position, the panel says line 1, column 1 with the raw message rather than inventing a spot.',
          'Everything is computed as you type or click, in memory, in this tab. The paste button reads your clipboard; the copy button writes the result back. No stage involves the network.',
        ],
      },
      {
        heading: 'Step by step: paste to copy',
        paragraphs: [
          'Paste JSON into the left box — the paste button reads the clipboard in one click — and the stats line confirms it parses. Pick an action: Format at your saved indent, Minify, or Sort keys. The result lands on the right, and a success line confirms it: valid JSON, transformed, nothing left this device.',
          'Switch the result to Tree to walk the structure: objects and arrays collapse and expand, leaves are colored by type — strings, numbers, booleans, null — and collapsed containers show their size, so a forty-key object reads at a glance. The filter box finds a key or string value by substring, case-insensitively, reports the match count, highlights matches and pins their ancestors open; clearing it restores exactly the expansion you had.',
          'Copy the result when it is right. \u2318/Ctrl+Enter runs your default action without reaching for the mouse.',
        ],
      },
      {
        heading: 'Choosing the defaults',
        paragraphs: [
          'The defaults row remembers three choices in this browser — the JSON itself is never stored. Indent width: two or four spaces; pick the one your project uses and every future format matches it. Sort keys when formatting: switch it on and every beautify run also alphabetizes keys, the combination that makes two large configs comparable by eye. Shortcut action: whether \u2318/Ctrl+Enter runs Format or Minify.',
          'When to sort: sorting is for comparing and diffing, not for shipping. APIs generally do not care about key order, but a sorted config makes a diff show real changes instead of reorder noise — and if a downstream system asserts an order, leave it unsorted.',
          'Key sorting is deep — nested objects sort too, arrays keep their order. That depth is what makes the comparison structural rather than cosmetic: two payloads that differ only in a nested key\u2019s position come out identical, and two that differ in value come out visibly different.',
        ],
      },
      {
        heading: 'When JSON breaks: the exact error position',
        paragraphs: [
          'Broken JSON is always character-level: a trailing comma, an unquoted key, a smart quote pasted from a document, a bracket closed one line early. The error panel answers all of it with three facts: the line, the column, the parser\u2019s message. Scroll to the spot, fix the character, run again.',
          'Strictness is a policy, and it is stated: the formatter accepts exactly the JSON standard and will not silently repair loose syntax — no comment stripping, no unquoted keys forgiven, no single quotes tolerated. A formatter that quietly fixes broken JSON teaches broken JSON; the error position exists to make the correct fix fast instead.',
          'The tree view refuses the same way: with invalid input it shows the same line-and-column error rather than a partial tree, so the two views never disagree about whether the payload is valid.',
        ],
      },
      {
        heading: 'Reading big payloads: the tree and its guard',
        paragraphs: [
          'The tree opens two levels by default — the root and its direct children — which is the depth most payloads need to be understood. Past 3,000 nodes the default drops to one level, with containers summarized as their key counts, because fully painting thousands of rows is what makes web-based trees jank on ordinary phones; Expand all is there for whoever truly wants the whole thing.',
          'The filter is built for the real question — where is this key in a 900-line API response. Type a fragment and only the matching branches render: matches are highlighted, their ancestors pin open, a matching container shows its whole subtree, and the match count sits beside the box. Clearing the query puts the tree back exactly as you had expanded it.',
          'Indentation is capped at depth so a pathologically nested payload cannot push the panel sideways on a small screen, and long values wrap rather than scroll their row away.',
        ],
      },
      {
        heading: 'When this beats the usual options',
        paragraphs: [
          'The alternatives each fail a different way: devtools prettify inside a debugger built for code, editor plugins need an editor, and the popular online formatters take your paste to a server — fine for a public sample, reckless for a response containing tokens or customer rows. This page fits the private and the quick alike:',
        ],
        list: [
          'Pretty-print an API response so its structure is readable in seconds',
          'Find the exact character that broke a config file before a deploy',
          'Minify a payload before sending or storing it',
          'Sort two configs\u2019 keys and compare them honestly',
          'Inspect data with credentials in it without pasting it to a public site',
        ],
      },
      {
        heading: 'What happens to your JSON',
        paragraphs: [
          'Parsing and formatting happen in this tab with the browser\u2019s own engine. No request carries any part of the text, so payloads with real user data, secrets or tokens never leave the machine that already has them. The network tab shows nothing but the page.',
          'Close the tab and the text is gone from memory; nothing was stored, logged or learned. The defaults that persist are the three choices — indent, sort-on-format, shortcut action — kept in this browser, never the JSON itself.',
          'One detail worth knowing about the stats: the size shown is the byte length of the text as pasted, the key count includes nested objects, and depth counts how many levels of nesting the deepest value sits at — the three numbers that tell you whether a payload is big, wide or deep without opening it.',
        ],
      },
    ],
  },
}
