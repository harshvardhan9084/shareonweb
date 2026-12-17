import type { AppDef } from '@/lib/registry'

// Q10 — the thin shelves again, found by counting the live catalog rather
// than by feeling: converters (8) had text encoders and unit converters but
// no number-base arithmetic (the binary tool encodes text; nothing converts
// 255 to ff), no reverse direction for Markdown Studio's HTML export, and
// documents (8) had splitters and scanners but nothing that answers "what
// is this file" when the extension lies or is missing. All three are
// instant, all three are pure reading or arithmetic in the tab, and none of
// them uploads anything or keeps a setting.

export const Q10_APPS: AppDef[] = [
  {
    id: 'base-converter',
    name: 'Base Converter',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'Number base arithmetic that stays exact: any base 2-36, BigInt integers, fractional parts that admit when they repeat, and an opt-in two\u2019s complement view.',
    description:
      'The binary/hex tools here encode text into bytes; this is the missing half of that story, the arithmetic one. Type a value in any base from 2 to 36 and the everyday targets (binary, octal, decimal, hex) fall out live, plus a custom target base when the everyday four are not the assignment. Integers convert through BigInt, so values far past the safe-integer line stay exact instead of quietly rounding. Fractional parts convert under an exact numerator-over-denominator scheme, and when a fraction does not terminate within the 32-digit budget the output ends with an ellipsis instead of a rounding a converter hides, because 0.1 has no finite binary form and pretending otherwise is how off-by-one bugs are born. Invalid digits are named exactly ("g" is not a digit in base 16) rather than answered with invalid input. The two\u2019s complement view is opt-in: pick 8, 16, 32 or 64 bits and a negative value is shown the way hardware stores it, with the too-wide case stated instead of wrapping silently. Prefixes 0x, 0b and 0o are read when the base matches, digit grouping keeps long outputs readable, and there is no localStorage key: close the tab and the conversion never happened.',
    icon: 'binary',
    intents: [
      'base converter',
      'decimal to binary converter',
      'binary to decimal',
      'convert 255 to hex',
      'hex to decimal converter',
      'binary to hex converter',
      'two\u2019s complement calculator',
      'number base converter base 36',
    ],
    features: [
      'Any base from 2 to 36 in, binary / octal / decimal / hex out live, plus a custom target base',
      'BigInt integer conversion, so values past Number.MAX_SAFE_INTEGER stay exact',
      'Fractions convert digit by digit under an exact scheme; non-terminating outputs end with \u2026 and a stated reason',
      'Invalid digits are named exactly instead of a generic invalid-input message',
      'Opt-in two\u2019s complement view at 8, 16, 32 or 64 bits, with the too-wide case stated',
      'Digit grouping on binary and hex, prefix reading (0x, 0b, 0o), and zero storage',
    ],
    howItWorks: [
      'Type a value and pick the base it is in, or tap a preset for binary, octal, decimal or hex',
      'Read the four everyday outputs, or set a custom target base for the assignment at hand',
      'Switch on the two\u2019s complement view when the question is how a negative value is stored',
    ],
    deviceNote:
      'Runs entirely on this device \u2014 it is arithmetic on the value you type. Nothing is stored, nothing is sent, and there is no localStorage key.',
  },
  {
    id: 'html-to-markdown',
    name: 'HTML to Markdown',
    category: 'converters',
    status: 'live',
    kind: 'instant',
    tagline:
      'The reverse direction of the Markdown exporter: paste or drop HTML, get Markdown live \u2014 headings, lists, tables, fenced code and links \u2014 parsed by the browser\u2019s own DOM parser.',
    description:
      'Markdown Studio here exports Markdown to clean HTML; this is the direction everything else was missing. Paste markup or drop an .html file and the Markdown comes back live: headings keep their level, bold, italic and strikethrough survive with your choice of asterisk or underscore emphasis, links carry their hrefs, task-list checkboxes become [x] and [ ], nested lists indent correctly, blockquotes nest with > prefixes, code blocks become fences with the language picked out of class="language-x", and tables become GFM pipe rows with the pipes escaped. The parsing runs on the browser\u2019s own DOMParser, so the markup is walked as nodes, never injected: script, style, svg and their friends are dropped outright, and the everyday container tags unwrap to their content instead of mangling the text. The honest edges are on the card: an exotic inline tag unwraps to its text, a table outside the first 4 KB still converts but a table inside 40 nested divs comes out flattened, and forms render as whatever readable text they hold. Bullets can be dashes, stars or pluses, images can be kept or dropped, and the output copies, downloads as .md, and counts itself. Nothing is stored and nothing is sent.',
    icon: 'file-code',
    intents: [
      'html to markdown converter',
      'convert html to md',
      'html to markdown online',
      'paste html get markdown',
      'html table to markdown',
      'strip html to markdown',
    ],
    features: [
      'Headings, emphasis, links, images, inline and fenced code, hr and hard breaks',
      'Nested ordered, unordered and task lists, with checkboxes mapped to [x] and [ ]',
      'GFM pipe tables with escaped pipes, and fenced code with language hints from class="language-x"',
      'Bullet style (dash, star, plus), underscore emphasis, and an keep-images switch',
      'Dropped tags (script, style, svg, iframe) and unwrapped containers stated on the page',
      'Copy, download as .md, and live char / word / line counts',
    ],
    howItWorks: [
      'Paste HTML into the box or drop an .html file up to 2 MB',
      'Read the Markdown out; it re-renders on every keystroke and option change',
      'Copy it or download it as converted.md',
    ],
    deviceNote:
      'Runs entirely on this device: the browser\u2019s own DOM parser reads the markup in this tab and the output is plain text. Nothing is stored, nothing is sent.',
  },
  {
    id: 'file-type',
    name: 'File Type Identifier',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    tagline:
      'What is this file, really? Drop it and the magic bytes answer: 40-plus signatures, ZIP-container sub-identification, an all-text heuristic, and a verdict on whether the extension agrees.',
    description:
      'Every extension checker fails the same three ways: the file has no extension, the extension is wrong, or the extension is a ZIP container wearing a costume. This tool reads the bytes instead of the name: a window from the head and a window from the tail go through the signature table \u2014 JPEG, PNG, GIF, WebP, BMP, ICO, TIFF, PDF, the whole ZIP family (with DOCX, XLSX, PPTX, EPUB, JAR, APK and ODF named by the parts found inside), GZIP, 7z, RAR, TAR, MP3 with and without an ID3 tag, FLAC, OGG, WAV, AVI, MP4 by its ftyp brand, WebM and MKV by their EBML DocType, WASM, SQLite, ELF, Windows PE (with the real e_lfanew check), Java class, four font formats and PSD \u2014 and anything with no signature at all falls through to the all-text heuristic, which distinguishes JSON, XML, HTML and plain text and says exactly how far the check went. The verdict line compares what the bytes say against what the filename claims: agreement, mismatch, or the no-extension case this tool exists for. The first 64 bytes are shown as a hex dump with an ASCII gutter, the whole report copies for a ticket, and the sample button loads an extension-less PNG so the page demonstrates itself. Only the two 64 KB windows are read; the file itself never fully loads.',
    icon: 'file-search',
    intents: [
      'what file type is this',
      'file has no extension',
      'check file by magic bytes',
      'file signature checker',
      'identify file type online',
      'is this file really a jpg',
      'docx is actually a zip',
    ],
    features: [
      '40-plus signatures read from a head window, most ZIP containers sub-identified from head and tail windows',
      'The ZIP family answers by its parts: DOCX, XLSX, PPTX, EPUB, JAR, APK and ODF named when the window shows them',
      'No-signature files fall through to an all-text heuristic that separates JSON, XML, HTML and plain text',
      'The verdict line compares the bytes against the filename\u2019s extension, including the no-extension case',
      'A hex dump of the first 64 bytes with an ASCII gutter, and a copyable report for tickets',
      'Only two 64 KB windows are read; the sample button demonstrates on an extension-less PNG',
    ],
    howItWorks: [
      'Drop any file, or load the sample to see an extension-less file identified from its bytes alone',
      'Read the identification and the verdict line about the extension',
      'Copy the report with the hex dump when a ticket or a colleague needs the evidence',
    ],
    deviceNote:
      'Runs entirely on this device: two 64 KB windows are read into the tab for signature matching, nothing uploads, and there is no localStorage key.',
  },
]
