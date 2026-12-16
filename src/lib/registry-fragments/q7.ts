import type { AppDef } from '@/lib/registry'

// Q7 — the thin shelves get their next six. Two PDF jobs the toolkit never
// covered (stamp page numbers, rewrite the document-info dictionary), two
// converters people type as questions (Roman numerals, transfer time), one
// design tool that answers an accessibility question about your own image,
// and one everyday page that answers "what is my screen resolution" with
// everything the browser will honestly say. Five of the six keep no
// localStorage key at all; only Page Numbers remembers its control panel.
// Nothing here fetches: the samples are drawn in-tab and every input is
// parsed, computed and handed back inside the tab it arrived in.

export const Q7_APPS: AppDef[] = [
  {
    id: 'pdf-page-numbers',
    name: 'Page Numbers',
    category: 'pdf',
    status: 'live',
    kind: 'instant',
    tagline:
      'Stamp page numbers onto a PDF — position, format and start chosen on a live preview of your own first page.',
    description:
      'Page Numbers stamps numbering onto every page of a PDF with pdf-lib, entirely in this tab. The preview renders your own first page through pdf.js and overlays the exact spot the stamp will land, so every choice is checkable before export: top or bottom, left, center or right, the margin and text size in points, where the count starts, four formats (1, – 1 –, Page 1 of N, 1/N), an option to skip the cover page, and a cap that stamps only the first N pages. The stamped file saves as a fresh download and the original file is never modified or sent anywhere.',
    icon: 'stamp',
    intents: [
      'add page numbers to pdf',
      'pdf page numbers',
      'number pdf pages',
      'page numbering tool',
      'stamp pdf pages',
      'pdf page counter',
    ],
    features: [
      'Four formats: plain 1, – 1 –, Page 1 of N and 1/N',
      'Six positions: top or bottom, left, center or right',
      'Margin and text size set in real PDF points',
      'Start count, skip-the-cover and first-N-pages cap',
      'The preview is your own first page with the stamp position overlaid live',
      'Stamped output is a fresh download; the original file is untouched',
    ],
    howItWorks: [
      'Drop a PDF — the page count reads immediately and the preview renders page 1',
      'Set position, format, size and the start number; the overlay follows every change',
      'Stamp and download — pdf-lib writes the text into a fresh file in this tab',
    ],
    deviceNote:
      'Runs entirely on this device: pdf.js renders the preview and pdf-lib writes the stamp, both inside this tab. There is no upload code on the page. The control panel remembers your last choices in this browser only (sow-pdf-page-numbers-settings-v1); the PDF itself is never stored.',
    accepts: ['.pdf'],
  },
  {
    id: 'pdf-metadata',
    name: 'PDF Metadata',
    category: 'pdf',
    status: 'live',
    kind: 'instant',
    tagline:
      'Read and rewrite what your PDF says about itself — title, author, subject, dates — or blank it all with one switch.',
    description:
      'PDF Metadata opens a PDF and shows the document-info dictionary the honest way: title, author, subject, keywords, creator, producer, and the creation and modification dates, read with pdf-lib in this tab, beside the page count. Every field is editable; Save writes a fresh PDF carrying your values, with dates stored as real PDF date strings (D:YYYYMMDDHHmmSS) whether you type a plain date or a full timestamp. A Blank-all switch empties every field at once for a clean copy — the tool that answers "why does this PDF still name its old author", and the fastest way to remove it.',
    icon: 'fingerprint',
    intents: [
      'pdf metadata editor',
      'change pdf author',
      'edit pdf title',
      'remove pdf metadata',
      'view pdf properties',
      'pdf document info',
    ],
    features: [
      'All eight info fields read and shown: title, author, subject, keywords, creator, producer, created, modified',
      'Page count beside the fields, so you know the file opened whole',
      'Per-field clear buttons plus one Blank-all switch',
      'Dates written as real PDF date strings from a plain date or a full timestamp',
      'Save produces a fresh download; the original file is untouched',
    ],
    howItWorks: [
      'Drop a PDF — the info dictionary reads into the panel immediately',
      'Edit any field, or hit Blank-all for a clean copy',
      'Save and download — the fresh PDF is written with pdf-lib in this tab',
    ],
    deviceNote:
      'Runs entirely on this device: the dictionary is read and rewritten with pdf-lib inside this tab, and there is no upload code on the page. Nothing is remembered — metadata values belong to one file at a time, so this tool keeps no localStorage key and reload resets the panel.',
    accepts: ['.pdf'],
  },
  {
    id: 'roman-numerals',
    name: 'Roman Numerals',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'Numbers to Roman and back, live as you type — with the subtractive rules shown beside every conversion.',
    description:
      'Roman Numerals converts both directions over the range the notation actually covers (1–3999, and the limit is stated, not hidden). Number-to-Roman runs the standard subtractive algorithm; Roman-to-number parses strictly — a repeated V, L or D, a run of four identical letters, or letters after a larger value that subtract nothing are refused with the reason named, so MMMCMXCIX converts but VX explains itself. A batch mode converts a pasted list line by line, in either direction, with per-line errors that name the offending line. The seven letters and the six subtractive pairs sit beside the result so every conversion can be checked by eye.',
    icon: 'sigma',
    intents: [
      'roman numeral converter',
      'roman to number',
      'number to roman',
      'roman numerals chart',
      'XLVIII in numbers',
      'roman numeral date converter',
    ],
    features: [
      'Both directions live as you type, over the honest 1–3999 range',
      'Strict Roman parsing: VX, IVI, VV and four-of-a-kind runs are refused with the reason named',
      'Batch mode: paste a list, convert line by line, per-line errors',
      'The seven letters and six subtractive pairs shown beside the result',
      'Copy buttons on every result row',
    ],
    howItWorks: [
      'Type a number or a Roman numeral — the other side fills live',
      'For lists, switch to batch and paste one value per line',
      'Check the conversion against the rules table beside it, then copy',
    ],
    deviceNote:
      'Runs entirely on this device — the algorithm is hand-written with no library. Nothing is stored or sent: conversions are transient, reload clears the page, and there is no localStorage key.',
  },
  {
    id: 'transfer-time',
    name: 'Transfer Time',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'How long a download or upload really takes — with the MB-versus-Mb trap named and the overhead caveat stated.',
    description:
      'Transfer Time answers the question every download dialog hides: file size in, connection speed in, time out. The units are honest about the classic trap — MB (megabytes) and Mb (megabits) differ by a factor of eight, and both sides of that switch are labeled everywhere. Sizes run from bytes to terabytes with the decimal convention (1 GB = 1000³ bytes, the storage-industry convention, stated on the page); speeds run from bit/s to Gbit/s. The result is a precise clock (1 h 23 m 45 s) plus a plain-sentence version, a reference table of common file sizes at your speed, and an overhead note that says plainly real transfers lose some throughput to protocol chatter — the number is the best case, not a promise.',
    icon: 'transfer',
    intents: [
      'download time calculator',
      'how long to download',
      'file transfer time',
      'upload time calculator',
      'bandwidth time calculator',
      'how long will 50 GB take',
    ],
    features: [
      'Size and speed in honest units — the ×8 MB/Mb difference is labeled on both sides',
      'Bytes to terabytes (decimal, stated) and bit/s to Gbit/s',
      'A precise clock plus the same answer in plain words',
      'A reference table of common sizes at your current speed',
      'The overhead caveat stated: best case, not a promise',
    ],
    howItWorks: [
      'Enter the file size and pick its unit',
      'Enter the connection speed and pick its unit — watch the MB/Mb switch',
      'Read the clock, the plain sentence and the reference table',
    ],
    deviceNote:
      'Runs entirely on this device — the math is division and unit conversion, computed in this tab as you type. Nothing is stored or sent: there is no localStorage key, and reload resets the fields.',
  },
  {
    id: 'screen-info',
    name: 'Screen Info',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'What your screen and browser really are — resolution, viewport, DPR and more, read live and stored nowhere.',
    description:
      'Screen Info answers "what is my screen resolution" with everything the browser will honestly say: the screen in CSS pixels, the window viewport, the device pixel ratio, the physical pixel size behind them (the wallpaper-size hint), color depth, orientation, and the environment details — platform, language, timezone, online state, CPU core count and device memory where the browser exposes them. Every value updates live as you resize or rotate, and the whole report copies to the clipboard with one button. The read happens after mount so what you see always describes your real device, never a server-rendered guess.',
    icon: 'monitor',
    intents: [
      'what is my screen resolution',
      'screen size checker',
      'what is my resolution',
      'my screen size',
      'display info online',
      'device pixel ratio checker',
    ],
    features: [
      'Screen, viewport, DPR and the physical-pixel wallpaper hint',
      'Color depth, orientation, touch support and online state',
      'Platform, language, timezone, CPU cores and device memory where exposed',
      'Live updates as you resize, rotate or zoom',
      'One button copies the whole report',
    ],
    howItWorks: [
      'Open the page — every value reads from your device after mount',
      'Resize the window or rotate the phone and watch the numbers follow',
      'Copy the report if you need it for support or a bug ticket',
    ],
    deviceNote:
      'Runs entirely on this device: the page reads your screen and browser facts and shows them. Nothing is stored, nothing is sent — there is no localStorage key, no network call, and closing the tab erases the visit completely.',
  },
  {
    id: 'color-blind',
    name: 'Color Blind Simulator',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Run your own image through the three common cone conditions — side by side, computed here, nothing uploaded.',
    description:
      'Color Blind Simulator shows how an image reads under protanopia, deuteranopia and tritanopia, plus a grayscale panel for the full-loss case, each beside the untouched original. The simulation applies published cone-response matrices per pixel on the browser Canvas in this tab, and every panel downloads as its own PNG at full size. It is an approximation of the common red-, green- and blue-cone conditions — a design-checking tool, not a medical test, and the page says so in the same words. A sample is drawn in-tab so you can try it before dropping your own file, and samples are drawn, never fetched.',
    icon: 'images',
    intents: [
      'color blind simulator',
      'color blindness test image',
      'check design accessibility',
      'deuteranopia simulator',
      'protanopia simulator',
      'how do colorblind people see my image',
    ],
    features: [
      'Four panels: protanopia, deuteranopia, tritanopia and grayscale, beside the original',
      'Per-pixel matrix math on the Canvas, computed in this tab',
      'Every panel downloads as a full-size PNG',
      'A sample image drawn in-tab, so the tool works before any upload',
      'The approximation caveat stated in plain words, every time',
    ],
    howItWorks: [
      'Drop an image or load the drawn sample',
      'Read the four simulated panels against the original',
      'Download any panel as a PNG, or swap images and compare again',
    ],
    deviceNote:
      'Runs entirely on this device: pixels are read and rewritten on the Canvas inside this tab, and there is no upload code on the page. The image is never stored — no localStorage key, no draft; reload clears everything.',
    accepts: ['.jpg', '.jpeg', '.png', '.webp'],
  },
]
