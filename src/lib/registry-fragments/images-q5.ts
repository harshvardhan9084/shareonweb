import type { AppDef } from '@/lib/registry'

// Q5 image-category growth — three batch/metadata tools. The two batch tools
// take many images in and run one sequential pass with per-file byte deltas;
// EXIF Studio takes one image and lays its metadata bare before exporting a
// clean copy. All three process pixels and bytes entirely in the tab: canvas
// re-encodes, hand-written parsers, no uploads, and control settings kept in
// this browser only.

export const IMAGE_Q5_APPS: AppDef[] = [
  {
    id: 'batch-resize',
    name: 'Batch Resize',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Bring a whole pile of photos to one size in one local pass — fit, pad, crop or stretch, with honest byte deltas.',
    description:
      'Batch Resize takes up to 200 images and rescales every one to the size you set, in a single run, entirely in this tab. Fit-within never enlarges unless you switch upscaling on; exact sizes come as contain-pad (white or transparent), a centered cover-crop, or a plain stretch — each option says what it does to the aspect ratio. A live table shows every file with its real bytes before and after, the first result gets an original-versus-resized proof, and a cancel stops the run between files. Pixels are rescaled by the browser Canvas on this device; nothing is uploaded.',
    icon: 'image',
    intents: [
      'batch resize images',
      'resize multiple photos at once',
      'bulk image resizer',
      'resize photos to 1280x720',
      'make thumbnails from many photos',
      'resize a folder of images online',
      'shrink a batch of pictures',
      'batch image size changer',
    ],
    features: [
      'Fit-within or exact-size modes, with an allow-upscale toggle that defaults to off',
      'Exact sizes: contain-pad (white or transparent), centered cover-crop, or honest stretch',
      'Keep source format or export JPEG, PNG or WebP with a quality slider',
      'Per-file table with thumbnails and the real bytes in and out, minus or plus percent',
      'The first result gets an original-versus-resized proof before you download anything',
      'Up to 200 files or 50 MB per run, with a cancel that stops before the next file',
      'ZIP named after the target size, plus a one-click download for small sets',
    ],
    howItWorks: [
      'Drop up to 200 images, or add the samples drawn in the tab',
      'Pick a mode and size, format and quality, then run the batch',
      'Check the per-file bytes and the first-file proof, then download',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Rows over 100 MP are refused and the batch input is capped at 200 files or 50 MB total, because every file is held and re-encoded in this tab\u2019s memory.',
    accepts: ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
  },
  {
    id: 'batch-convert',
    name: 'Batch Convert',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Convert a pile of images to PNG, JPEG or WebP in one local pass — per-file byte deltas included.',
    description:
      'Batch Convert decodes every dropped image, draws it to a canvas and re-encodes it in your target format — PNG, JPEG or WebP — one row per file with honest before-and-after bytes. JPEG has no transparency, so transparent areas flatten to white by default, with black or a custom color one toggle away. The delta depends on the pair: WebP usually shrinks a JPEG and PNG from a JPEG usually grows, and the table says which happened. A file that fails to decode fails its own row with its reason and the run continues. Everything runs on this device; nothing is uploaded.',
    icon: 'image',
    intents: [
      'batch convert images',
      'convert png to webp batch',
      'bulk image converter',
      'convert webp to jpg batch',
      'change image format in bulk',
      'convert photos to png online',
      'bulk jpeg to webp converter',
      'batch image format changer',
    ],
    features: [
      'PNG, JPEG or WebP target with a quality slider for the lossy pair',
      'JPEG background choice: white by default, black or a custom color for transparency',
      'Per-file table with thumbnails, statuses and honest byte deltas',
      'Failed rows show their own reason and never stop the run',
      'The first result gets an original-versus-converted proof before you download',
      'ZIP named after the target format, plus a one-click download for small sets',
    ],
    howItWorks: [
      'Drop up to 200 images, or add the samples drawn in the tab',
      'Pick the target format, quality and JPEG background, then run the batch',
      'Check the per-file bytes and the first-file proof, then download',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Rows over 100 MP are refused and the batch input is capped at 200 files or 50 MB total. GIF and BMP decode to their first frame; GIF re-encodes as PNG or WebP because browsers cannot encode GIF.',
    accepts: ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
  },
  {
    id: 'exif-studio',
    name: 'EXIF Studio',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline: 'Read the metadata inside a photo — camera, exposure, GPS — then export a clean copy.',
    description:
      'EXIF Studio opens one photo and lays out what travels inside it. A hand-written EXIF reader decodes the JPEG APP1 block byte by byte — camera make and model, software, orientation, artist, copyright, shutter speed, f-number, ISO, focal length, white balance, flash and dates — and turns the GPS block into plain decimal coordinates, marked with a warning tint because GPS records where the photo was taken. PNGs show their text chunks instead, and formats this page cannot read say so honestly. One button re-encodes a clean copy that drops every metadata block; the original can always be saved untouched. Parsed entirely in this tab; nothing is uploaded.',
    icon: 'file-scan',
    intents: [
      'view exif data online',
      'photo metadata viewer',
      'remove exif from photo',
      'check photo gps location',
      'see what camera took a photo',
      'image metadata inspector',
      'strip metadata clean copy',
      'exif reader in browser',
    ],
    features: [
      'Hand-written JPEG EXIF reader — no library, the bytes are parsed in this tab',
      'IFD0 fields: make, model, software, orientation, artist, copyright, file date',
      'Exposure sub-IFD: shutter speed, f-number, ISO, focal length, white balance, flash decoded to words',
      'GPS decoded to decimal coordinates, shown with an explicit privacy warning',
      'PNG text chunks (tEXt, zTXt, iTXt) read and shown; formats without EXIF say so',
      'A clean copy is one canvas re-encode away — it drops every metadata block',
      'Original-versus-clean proof; the two should look identical',
    ],
    howItWorks: [
      'Drop one photo — the metadata table fills in immediately, no run click',
      'Read the rows, mind the GPS warning, decide what should not travel',
      'Download the clean re-encode, or keep the original untouched',
    ],
    deviceNote:
      'Runs entirely on this device. The reader is defensive: malformed metadata still shows what could be read and says which parts failed. Files are capped at 100 MB because parsing and re-encoding happen in this tab\u2019s memory.',
    accepts: ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const IMAGE_Q5_SEO_TITLES: Record<string, string> = {
  'batch-resize': 'Batch Resize Images — One Size For Many Photos',
  'batch-convert': 'Batch Convert Images — PNG, JPEG, WebP In-Browser',
  'exif-studio': 'EXIF Studio — Read Photo Metadata, Get A Clean Copy',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const IMAGE_Q5_SEO_DESCRIPTIONS: Record<string, string> = {
  'batch-resize':
    'Resize many photos to one size in one local pass — fit or exact, pad, crop or stretch. Per-file byte deltas, ZIP download — runs entirely on your device.',
  'batch-convert':
    'Convert a batch of images to PNG, JPEG or WebP with per-file byte deltas and a first-file proof. Nothing uploads — runs entirely on your device.',
  'exif-studio':
    'Read a photo\u2019s EXIF — camera, exposure, GPS — in a plain table, then export a clean re-encode that drops every metadata block. Runs on your device.',
}
