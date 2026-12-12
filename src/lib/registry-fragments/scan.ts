import type { AppDef } from '@/lib/registry'

// Q3 camera-first scanner tools — three tools that start from a lens, not a
// file picker. Each one discloses its whole data flow in the tool page: the
// camera feed and every capture stay in the tab, the document-scanner PDF is
// assembled locally by pdf-lib, the business-card tool downloads its OCR
// language model once (~10–15 MB, then cached, disclosed before the first
// run) and reads the card locally, and the whiteboard cleaner is plain canvas
// math. No server is involved anywhere in this fragment.

export const SCAN_APPS: AppDef[] = [
  {
    id: 'document-scanner',
    name: 'Document Scanner',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    tagline: 'Capture pages with the camera or a photo, straighten the corners and build a PDF — all in this tab.',
    description:
      'Point the camera at a page (or drop a photo you already took) and this scanner proposes the page corners with a lightweight on-device detector — and says honestly when it is not confident, leaving the corners for you to drag. The quad is straightened with a real 4-point homography, contrast comes from a percentile auto-levels stretch you can dial, and scanned pages collect into a reorderable multi-page list that pdf-lib turns into a PDF at each page\u2019s own size. The camera feed, every page and the PDF never leave this tab.',
    icon: 'file-scan',
    intents: [
      'scan documents with camera online',
      'photo of document to pdf',
      'scan paper to pdf free',
      'straighten scanned page corners',
      'document scanner no upload',
      'multi page scan to pdf',
      'perspective correct document photo',
    ],
    features: [
      'Live camera capture or photo drop — the camera releases the moment a frame is grabbed',
      'Honest corner detection: a 160px Sobel scan with a confidence score, misses disclosed, never faked',
      'Draggable corner overlay before every page is used',
      '4-point perspective warp plus a 0–100 auto-levels contrast slider (100 = full stretch)',
      'Multi-page list with reorder and delete, then one page per scan in the PDF',
      'The output line states the page count and file size before you download',
      'Runs on this device — the PDF is assembled in your browser, nothing uploads',
    ],
    howItWorks: [
      'Start the camera or drop a photo, and capture the page',
      'Check (or drag) the four corners, set the contrast, and use the page',
      'Build the multi-page PDF the page list showed you and download it',
    ],
    deviceNote:
      'Camera access needs the browser\u2019s permission; a refusal is reported with the photo-file fallback offered inline. Low-contrast shots on busy backgrounds may defeat the detector — the corners stay editable either way.',
  },
  {
    id: 'business-card',
    name: 'Business Card Scanner',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    tagline: 'Photograph a card, read it on this device and hand the parse to an editable form — vCard 3.0 out.',
    description:
      'Capture or pick a card, crop it with a draggable rectangle, and the card\u2019s text is read with the same tesseract.js loader OCR Studio uses — the language model (~10–15 MB, once, then cached) is disclosed before the first run. Honest regex heuristics pick out email, phone, website, a name guess and an organization guess, with everything else landing in an address/notes bucket. Every field lands editable in a form that builds the same RFC 2426-escaped vCard 3.0 the vcard tool writes. Card layouts vary — the tool says so and asks you to check every field.',
    icon: 'contact',
    intents: [
      'business card scanner online',
      'business card to contacts',
      'ocr business card to vcard',
      'extract contact from card photo',
      'card reader to vcf file',
      'scan business card no upload',
      'convert visiting card to digital',
    ],
    features: [
      'Camera capture or photo drop, then a draggable crop rectangle with X/Y/W/H fields',
      'OCR runs on this device — the language model download (~10–15 MB, once) is disclosed before it happens',
      'Seven OCR languages; the choice is remembered for next time',
      'Parsed fields land editable — name, org, email, phone, website, address, note',
      'vCard 3.0 download (.vcf) and copy-text, escaped like the vcard tool',
      'Raw OCR text stays visible so you can check the parse against the source',
      'Runs on this device — the card never uploads',
    ],
    howItWorks: [
      'Capture the card or drop a photo, then crop to the card',
      'Pick the language, see the model-download line, and read the card',
      'Check every parsed field and download the .vcf or copy the text',
    ],
    deviceNote:
      'Parsing is regex heuristics, not understanding — layouts, mixed lines and stylized fonts all produce wrong guesses, which is why every field is editable and every guess is shown next to the raw text.',
  },
  {
    id: 'whiteboard-capture',
    name: 'Whiteboard Capture',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    tagline: 'Turn a gray board photo into a clean white one — a flat-field white balance and an optional ink boost.',
    description:
      'Photograph the board (or drop a photo) and the cleaner runs one honest pipeline: a flat-field white balance — the board\u2019s own brightness map becomes the white point, so shading and glare cannot hold the board gray — then a light auto-levels pass pins the ink black, and an optional ink-boost curve (off by default) lifts faint markers. A before/after proof shows the exact image the PNG download saves. The photo and the cleaned version never leave this tab.',
    icon: 'presentation',
    intents: [
      'whiteboard photo cleaner',
      'make whiteboard white photo',
      'clean whiteboard image online',
      'whiteboard to white background',
      'enhance whiteboard photo',
      'board photo contrast fix',
      'whiteboard capture app online',
    ],
    features: [
      'Camera capture or photo drop, cleaned on this device',
      'Flat-field white balance: the board\u2019s own brightness map sets the white point, so gray boards go white across shading',
      'Optional ink-boost contrast curve, off by default — for faint markers',
      'Before/after proof with dimensions and file size before download',
      'PNG export through the same encoder the proof showed',
      'Runs on this device with the Canvas API — no uploads',
    ],
    howItWorks: [
      'Capture the board or drop a photo of it',
      'Check the proof, and raise the ink boost only if markers read faint',
      'Download the cleaned PNG the proof rendered',
    ],
    deviceNote:
      'Glare and shadows stay in the photo if the stretch cannot lift them — frame the board squarely and avoid reflections for the cleanest result.',
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const SCAN_SEO_TITLES: Record<string, string> = {
  'document-scanner': 'Document Scanner — Photos To PDF In Your Browser',
  'business-card': 'Business Card Scanner — OCR To vCard On Your Device',
  'whiteboard-capture': 'Whiteboard Capture — Clean Board Photos In-Browser',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const SCAN_SEO_DESCRIPTIONS: Record<string, string> = {
  'document-scanner':
    'Capture pages with your camera or a photo, straighten the corners and build a multi-page PDF with an honest live proof — runs entirely on your device.',
  'business-card':
    'Photograph a card and read it on this device — parsed fields land editable and export as vCard 3.0. The OCR model downloads once and runs locally.',
  'whiteboard-capture':
    'Turn a gray board photo into a clean white one with a flat-field white balance and an optional ink-boost curve, then download the PNG — on your device.',
}
