import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch V — steganography, gtin-check, datamatrix, aztec,
// font-view. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_V: Record<string, AppArticle> = {
  // --------------------------------------------------------- steganography
  steganography: {
    lede: [
      'Steganography hides a text message in the least significant bits of a PNG and reads it back, entirely on this device. The layout is fixed and printed on the page — four magic bytes, a 4-byte length, then your UTF-8 message, one bit per red, green and blue channel walking the pixels in scanline order — so a payload written here can be decoded by any reader that follows the same recipe. A capacity verdict lands before anything is written, with the exact shortfall in bits when a message will not fit, and the proof surface shows the original and the stego image side by side, byte sizes included.',
      'The honest framing first: this is hiding, not encryption. The message sits in the lowest bit of each color value, changing that value by at most 1/256 — invisible to the eye, readable by anyone who inspects the pixels, and there is no password anywhere in the scheme. What the page does promise is precision: PNG in, PNG out, no silent truncation, no pretend secrecy, and a reveal mode that names exactly where the damage is when an image has been re-encoded since the bits were written. Nothing is uploaded, and nothing persists — not even preferences; a reload wipes everything.',
    ],
    sections: [
      {
        heading: 'What Steganography is for',
        paragraphs: [
          'The job is carrying a short text inside an ordinary-looking picture. The image downloads as a normal PNG — it opens and previews normally — while the message rides in the least significant bit of its color values, where a change of one part in 256 per channel cannot be seen. That fits notes that should not be the first thing a viewer reads: a message folded into a photo before it is shared, or a working demonstration of how least-bit embedding is done.',
          'It serves the other direction just as well. Reveal mode reads a PNG back, naming the exact byte offset when the restored bytes stop being valid UTF-8 — which makes the page a verification bench for images that claim to carry a payload, from here or from another least-bit writer following the same layout.',
          'And it has stated boundaries. This is not encryption: there is no password in the scheme, the layout is printed on the page, and anyone who inspects the pixels can read what is there. It hides a message from a glance, not from analysis. If the threat is a determined reader, encrypt the message first and hide the resulting text — the page carries whatever UTF-8 bytes you give it.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Everything is Canvas arithmetic on this device. The dropped PNG is decoded to pixels, and the payload is assembled as a fixed byte stream: the four ASCII magic bytes S, G, W, 1, then the message byte-length as a 4-byte little-endian integer, then the UTF-8 message bytes. The header always costs 8 bytes, so a message of L bytes needs 8 × (L + 8) bits of room.',
          'The bits go into the pixels one at a time, most-significant bit first, one bit per color channel in R, G, B order — the alpha channel is never touched — walking the image in scanline order from the top-left, row by row. Each bit replaces the least significant bit of one channel value, which is why no channel moves by more than 1/256. Capacity is therefore width × height × 3 bits, and the verdict is computed before a single bit is written: available bits, needed bits, and the exact shortfall when the message does not fit.',
          'The finished pixel array is re-encoded as a real PNG stream. That rebuild is why the stego file\u2019s byte size differs from the original even though the visible pixels match — and why the proof surface shows both sizes. Reveal runs the same loop in reverse: read the bits back, check the magic by name, sanity-check the declared length against the image\u2019s capacity, then decode with strict UTF-8 validation that names the first damaged byte instead of printing replacement characters as if they were content.',
        ],
      },
      {
        heading: 'Step by step: hide, verify, download',
        paragraphs: [
          'Pick Hide a message or Reveal a message at the top — one drop zone serves both, PNG only; the zone says why: JPEG is lossy and its least significant bits do not survive. Drop a PNG and it is named with its dimensions and byte size; a JPEG is refused at the door with the reason. In hide mode, a card titled Capacity check — before anything is written shows the arithmetic live: Available: width × height × 3 = N bits, Needed: 8 × (message bytes + 8 header bytes) = N bits, then a verdict — Fits, with the percentage of the pixel room the payload would use, or Does not fit — short by exactly N bits (M bytes). Nothing is written.',
          'Type the message into the field labeled Message to hide (UTF-8) and press Write it into the pixels. The proof panel appears under the caption Proof — the two should look identical: the original and the stego image side by side, each with its byte size, plus a line stating how many bytes are riding in the least significant bits. Download the stego PNG saves the file as hidden-message.png.',
          'If no image is at hand, Draw the sample image and hide a message paints a small 320×200 scene in-tab, loads it through the normal pipeline, prefills a short demo message and runs the whole hide in one click. In reveal mode, dropping a PNG reads it automatically; Read the bits re-runs the check, and a hit prints Found — N bytes decoded as strict UTF-8 with the message underneath.',
        ],
      },
      {
        heading: 'Choosing the image and the message',
        paragraphs: [
          'The tool has almost no settings, and that is the design: the two real choices are the carrier and the text. The carrier decides capacity. The formula is width × height × 3 bits, so the 320×200 sample image offers 192,000 bits — 24,000 bytes, minus the 8-byte header — while a 4000×3000 photo offers 36,000,000 bits, or 4.5 MB. A carrier nobody has a reason to re-encode is worth as much as a large one, because capacity only matters if the bytes survive the journey.',
          'The message decides the cost: every byte of UTF-8 costs 8 bits plus the shared 8-byte header, and non-Latin scripts cost more bytes per character than they appear to on screen. The capacity card updates as you type, so type first and watch the verdict rather than guess. There is no error-correction option, no encryption toggle and no strength slider — the scheme is fixed on purpose, because a documented layout is the only kind another machine\u2019s reader can be trusted to parse.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based steganography sites ask for exactly the wrong material: the carrier image and the secret text, together, sent to somebody else\u2019s server. Desktop stego suites tend to ship undocumented formats, where a payload written by one application is unreadable by everything else. This page takes the opposite position on both counts, and these are the jobs it fits:',
        ],
        list: [
          'Pass a short note inside a photo without making the note the visible content',
          'Read a PNG back to check whether it still carries an LSB payload, and what it says',
          'Learn least-bit embedding on a layout that is printed on the page, not reverse-engineered',
          'Encrypt a message elsewhere first, then hide the ciphertext instead of the plaintext',
          'Do all of it on a machine or phone where nothing is installed and nothing is uploaded',
        ],
      },
      {
        heading: 'Limits and troubleshooting: fragility, stated plainly',
        paragraphs: [
          'JPEG is refused by name, and the refusal is the honest core of the tool: JPEG is lossy — it throws away the least significant bits on every re-encode, so a payload hidden in them does not survive. Hide into, and reveal from, the exact PNG bytes. Images over 100 megapixels are refused too, with their size named, because the pixel array is held and walked in this tab\u2019s memory.',
          'The payload is fragile by nature, and the reveal errors say so in plain words. If the first pixels do not carry the SGW1 signature, the page reports that the image was not written by this tool, or was re-encoded, resized, screenshotted or converted since it was — all of which destroy the payload. If the declared length is implausible for the image, the header itself is scrambled. If the magic and length survive but the bytes fail UTF-8 partway through, the damage starts inside the message and the page names the byte offset. An \u201cobviously same-looking\u201d image that refuses to reveal is not a bug; it is the fragility working as described.',
          'Two limits to carry with the file. Any service that re-encodes images on upload — most chat and social platforms do — strips the payload, so the stego PNG has to travel by routes that preserve bytes. And LSB embedding is detectable: the layout is public and statistical analysis can flag an image carrying least-bit data. The calm conclusion: this hides a message from a glance, not from an examiner.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing is uploaded — the encode and the reveal are plain canvas math on this device, and the browser\u2019s network tab will show nothing but the page itself. The image and the message live in this tab\u2019s memory; the object URLs the proof panel creates are revoked when a new run starts and when the tool closes.',
          'What the page remembers is nothing at all: this tool writes nothing to storage, not even preferences — a deliberate exception on this site. A reload wipes the image, the message and the proof pair. The only artifact that leaves the tab is the file you download.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Why LSB dies in JPEG, precisely: lossy formats do not store pixels — they store frequency coefficients, and decoding recomputes every pixel from them, so the one-bit deltas this page writes are simply gone on the other side. Techniques that hide data inside JPEG\u2019s coefficients exist to survive that pipeline, but they are a different branch of steganography; this page does the simple, inspectable thing and refuses lossy carriers instead of pretending.',
          'The layout is a compatibility contract: channel order R, G, B; alpha untouched; most-significant bit first; scanline order from the top-left; a four-byte magic, then a little-endian length. A reader on any platform that follows those rules can decode a file this page wrote — which is why the constants are stated on the page rather than buried.',
          'Small mechanics worth knowing: the visible pixels of original and stego differ by at most 1/256 per channel — below what the eye catches, exactly what byte comparison catches. Strict UTF-8 validation exists because replacement characters would disguise damage as content. And the capacity readout shows what percentage of the pixel room a payload would use, so a nearly-full image is visible as such before you commit.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ gtin-check
  'gtin-check': {
    lede: [
      'GTIN Check validates the check digit on the four retail and logistics families — GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13, with the ISBN-13 bookland note when it starts 978 or 979) and GTIN-14 (ITF-14) — and it shows its work: a step table with every digit, weight, product and running sum of the GS1 mod-10 rule, ending at (10 − sum mod 10) mod 10. An invalid number does not merely fail; it states the exact digit the position needed, so a typo can be fixed rather than re-guessed.',
      'A second hand-written parser decodes GS1 element strings the way a scanner hands them over: each application identifier named in words, dates decoded with the 51-year window rule, implied decimal points inserted, and embedded GTIN and SSCC check digits re-verified by the same engine. Both parsers run entirely in this tab — no registry lookup happens anywhere — and a bulk mode sweeps up to 500 numbers, one per line, with family, verdict and prefix country for each.',
    ],
    sections: [
      {
        heading: 'What GTIN Check is for',
        paragraphs: [
          'Three everyday jobs. First, checking a number before it costs money: a supplier\u2019s GTIN goes onto printed labels, listing forms and invoices, and a single wrong digit survives every copy-paste until a scanner refuses it at the till. Second, decoding a string that came off a scanner or a GS1 label — (01)...(10)...(17)... — into named fields a human can read. Third, sweeping a whole column of numbers at once for fat-fingered check digits.',
          'It is also a teaching surface. The mod-10 rule is short enough to check by hand, and the step table shows the actual arithmetic for the number you typed — digits, weights, products, running sum — instead of asserting a verdict. When a number fails, the failure states which position needed which digit.',
          'One boundary to know before trusting a green light: this is arithmetic validation, not registration. A valid check digit proves the number is well-formed; it does not prove the number is assigned to you or to anyone. The prefix hint comes from an abridged table of published GS1 ranges, and the page says so rather than implying a live registry.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The check-digit engine is the GS1 mod-10 rule, written out in this file. Payload digits are multiplied from the right with weights alternating 3 and 1, the products accumulate, and the check digit is (10 − sum mod 10) mod 10. The step table renders one row per payload digit — position, digit, weight, product, running sum — and closes with the final formula so the arithmetic is auditable, not asserted.',
          'The GS1 string parser walks an element string with a cursor. It matches an application identifier — two to four digits — at the cursor, with the rule that four-digit decimal families like 310n-399n win over the three-digit 400-403 range, which wins over two-digit AIs. Fixed-length values are cut at their documented size; variable-length values run until a separator — a real GS character (ASCII 29) or the typeable | — or, absent any separator, until the standard AI-lookahead heuristic finds the next known AI. That heuristic is how offline decoders behave without separators, and this page flags every field it decided that way instead of passing the guess off as fact.',
          'Dates decode with the GS1 51-year window rule; decimal-point AIs get their implied decimal inserted; and AI 00 (SSCC), 01 and 02 (GTINs) have their embedded check digits re-verified with the same mod-10 engine. The prefix lookup maps the first three digits of the 13-digit part against published ranges carried in the file.',
        ],
      },
      {
        heading: 'Step by step: three modes, live verdicts',
        paragraphs: [
          'A mode row offers Check digits, GS1 string and Bulk list, with Try a sample beside it. In Check digits, type into the field labeled GTIN — 8, 12, 13 or 14 digits: spaces and dashes are stripped, and any other non-digit is named at its position rather than silently dropped. The verdict arrives live as a VALID or INVALID badge with the family beside it — EAN-8 / GTIN-8, UPC-A / GTIN-12, EAN-13 / GTIN-13 or GTIN-14 / ITF-14 (logistic) — and an invalid number carries the exact message: position 13 must be 7.',
          'Two toggles shape the view. Show mod-10 steps opens the arithmetic table — Position, Digit, Weight, Product, Running sum — ending in the sum and the (10 − sum mod 10) mod 10 finish. Show GS1 prefix info adds a prefix line under the verdict and the abridged table of published ranges below it, with the standing caveat that a prefix says where a number was registered, never where the item was made.',
          'GS1 string mode takes the element string in a textarea — 0109506001357538|10ABC123|17261231 or the parenthesized (01)09506001357538(10)ABC123(17)261231 form — and fills a card per field: the AI in a chip, its name in words, the decoded value, and a note on any field the heuristic split. Bulk list takes one GTIN per line, up to 500, and renders a table of Line, GTIN, Family, Verdict and Prefix; lines past the cap are counted and reported, not silently dropped.',
        ],
      },
      {
        heading: 'Choosing the mode and the separators',
        paragraphs: [
          'Pick Check digits for one number and its arithmetic, GS1 string when the input came off a scanner or a GS1 label and carries several fields, and Bulk list for a column pasted from a spreadsheet. The modes are independent: each keeps its own content, so you can check a number, decode a string, and paste a list without clearing anything by hand.',
          'Separators are the one decision that changes decoding accuracy. Variable-length fields are exact when separated by | or a real GS character, and the parenthesized form is decoded exactly. Without either, the AI-lookahead heuristic decides where a value ends — fine for clean strings, risky when a value itself contains a digit run that looks like an AI, such as a lot number that happens to start with a valid identifier. When the heuristic fires, each affected field carries a note saying so and telling you the fix: type | after it to be exact.',
          'The toggles are presentation, not behavior: the verdict, the families and the bulk table compute the same way with them off. The step table is only meaningful when the input is a full-length, digit-clean GTIN, and the page fills it accordingly.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Online checkers tend to assert valid or invalid with no visible working, which is exactly wrong for a number you are about to print ten thousand of. Registry lookups cost money, take days, and hand your product numbers to another party before they are yours to hand over. Spreadsheet formulas re-derive the math but fail silently on a mis-pasted column. This page keeps the arithmetic on the table, and these are its home jobs:',
        ],
        list: [
          'Confirm a supplier number before paying for printed labels',
          'Decode the element string a scanner or GS1 label hands you, field by field',
          'Sweep a product list for fat-fingered check digits, 500 lines at a time',
          'Teach or audit the mod-10 rule with the actual step table, not a bare answer',
          'Validate numbers without sending them to any registry or service',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Input errors are named, not swallowed: a non-digit is reported at its position, and a wrong length is reported as what it is — 11 digits, not 8, 12, 13 or 14. An invalid number states the digit the position needed, which turns most verdicts into a one-key fix.',
          'The prefix table is an abridged aid, and its gaps are stated: EAN-8 prefixes live in a separate registry and are not listed here; the restricted ranges — 020-029, 040-049 and in-store uses — are omitted; anything outside the table reads \u201cnot in the abridged table\u201d instead of a guessed country. A prefix names where a number was registered, never where the item was made — a point the page keeps repeating because outsourced manufacturing makes the distinction real.',
          'Two failure modes to expect rather than fight. The AI-lookahead heuristic can split a variable field early when the value itself looks like an identifier — the page flags every field it decided that way. And the bulk list stops at 500 lines: lines past the cap are counted and reported in the line counter, so nothing is checked that the table does not show.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing is sent anywhere. The mod-10 arithmetic and the GS1 parser are hand-written JavaScript on this page, and the prefix table is carried in the file — there is no registry lookup anywhere in the flow, so the numbers you type stay in the tab.',
          'What persists is small and local: the mode and the two toggles live in sow-gtin-check-settings-v1, and the typed GTINs and strings autosave as a draft in sow-gtin-check-draft-v1 — product numbers, not secrets, though on a shared browser it is worth knowing the draft is there. Clear the fields and the draft goes with them.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The double mod in (10 − sum mod 10) mod 10 is not decoration: it maps a sum that ends in zero to check digit 0 instead of 10, which is the one case the naive formula gets wrong. The weights alternate 3 and 1 starting from the rightmost payload digit, which is why the same engine serves all four family lengths without special cases.',
          'The families interleave. UPC-A rides inside the 13-digit space with a leading 0, which is why its prefix reads from the same table as EAN-13; GTIN-14 carries an indicator digit in front of the 13-digit part, which is why logistics cartons carry one more digit than the case inside them; GTIN-8 speaks its own prefix registry, which this abridged table deliberately does not carry. An EAN-13 starting 978 or 979 is an ISBN — the bookland note — and the prefix line says so instead of a country.',
          'The element-string side has its own vocabulary: AI 00 is the SSCC, the 18-digit logistics identifier; 01 and 02 carry GTINs; 17 is the expiry or use-by date; 10 the lot; 21 the serial; the 310n-399n families are measures with implied decimal points; 400-403 and 7003 round out the variable-length set the parser knows. And the sample is honest by construction — the demo string\u2019s check digit is computed in code, never hard-coded, so the example is genuinely valid.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ datamatrix
  datamatrix: {
    lede: [
      'DataMatrix Studio draws Data Matrix symbols in this tab with the bwip-js engine: type or paste content, and the symbol renders live onto a canvas as you work. The controls are the ones small industrial labels actually need — module scale from 2 to 10 px, foreground and background colors, a rectangular-shape preset for long thin carriers, and ^FNC1 parsing for GS1-style strings — with a WCAG-style contrast check warning below 3:1, stated in words rather than color alone.',
      'Exports are honest: a PNG at 1x-8x for screens, and a true vector SVG produced by bwip-js\u2019 own toSVG for print. When the data is too big for the symbology, the engine\u2019s own error message is surfaced verbatim rather than softened, and a line under the controls names exactly what was passed to the engine — bcid, scale, padding, parsefnc, format — so the file you download is never a mystery. Nothing uploads; the symbol is drawn entirely on this device.',
    ],
    sections: [
      {
        heading: 'What DataMatrix Studio is for',
        paragraphs: [
          'Data Matrix is the symbology of small physical things: serial numbers etched on parts, asset tags on equipment, GS1 element strings on labels where a QR code would waste area. Where QR optimizes for phone cameras and marketing surfaces, Data Matrix optimizes for compact marks read at close range by fixed scanners — which is why it dominates electronics marking, laboratory labeling and serial-plate work.',
          'This page covers that job end to end: draft the content, shape the symbol, export it at production quality. The content box takes anything — a plain serial, a URL, a GS1 element string with FNC1 separators — and the presets seed the common shapes so you are editing rather than typing from scratch.',
          'It is not a batch tool and not a GS1 validator: one symbol at a time, rendered live, with the engine\u2019s own rules deciding what fits. For checking the structure of a GS1 string before encoding it, the GTIN Check page on this site decodes element strings field by field.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The encoder is bwip-js, the browser build of the BWIPP engine, lazy-imported inside the render effect so its chunk loads only when a symbol is about to be drawn — never during server rendering, never as a service call. The content renders through a 150 ms debounce onto a canvas: type, pause a beat, and the current symbol is on screen.',
          'One options builder feeds the preview and both exports, which is the quiet guarantee that what you see is what downloads: the export re-renders from the same bcid, scale, padding, colors, parsefnc and format values you tuned. The quiet zone is a fixed 4 modules — padding = scale × 4 — because a Data Matrix without its margin does not scan reliably, so the option is deliberately not offered at 0.',
          'The applied-options line under the controls names exactly what was passed — bwip-js: bcid datamatrix · scale 4 · padding 16, plus format rectangle and parsefnc when they are on. Contrast is computed the WCAG way from the two colors\u2019 relative luminance, and the warning below 3:1 carries words — dark modules on a light background is the safe pair — not a colored dot you have to interpret.',
        ],
      },
      {
        heading: 'Step by step: content to exported symbol',
        paragraphs: [
          'Type into the textarea labeled Content to encode, or start from a preset — Plain text, URL, Wi-Fi with proper escaping, or a vCard snippet — and Try a sample fills a serial-plate line, SN-2026-00482-REV-C · Line 3 · Bay 12, to start from. Clear empties the box; the preview panel reports its state in words: Data Matrix · rendered in this tab, Render error, or No content.',
          'Tune in the style card: the Module scale — N px slider (2 to 10), the Module color and Background color pickers, and the PNG / SVG export size select, whose entries read Nx — N px per module. The two switches do the structural work: Parse ^FNC1 (GS1-style strings) turns ^FNC1 escapes in the text into real FNC1 separators, and Rectangular symbol (bwip format rectangle) asks the engine for an elongated shape. The option line beneath updates with every change.',
          'Export when the preview reads: PNG (Nx) renders the symbol fresh at the chosen multiplier and saves datamatrix-Nx.png, and SVG produces datamatrix-Nx.svg from bwip-js\u2019 own toSVG — real vector output, not a canvas screenshot. Both buttons stay disabled until a symbol has actually rendered, so a failed encode cannot export a blank file.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Scale is the print-density decision: 2 px per module suits dense on-screen use, while etched or printed marks want 4 or more so each module survives its medium. The export multiplier is separate on purpose — a 4 px preview can export at 8 px for the label stock without touching the design.',
          'The rectangular preset exists for exactly the carriers squares do not fit: pipes, boards, edge-printed parts. It passes bwip\u2019s format rectangle, and the engine constrains the symbol to the rectangular variants itself — the page does not fake the shape by stretching a square.',
          '^FNC1 is the GS1 decision. Type the escape where a field separator belongs — ^FNC10109506001357538^FNC10ABC123 is the shape — and switch parsing on so the engine treats them as FNC1 symbols rather than literal text; a scanner reading the result will parse it as GS1 data. Colors matter more than they look: the contrast warning fires below 3:1 because that is where scanners start failing to tell modules apart, and the fixed 4-module quiet zone is part of the design, not a setting — scanners need the white margin to find the symbol\u2019s L-shaped finder pattern.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based generators send every serial you encode — often the sensitive inventory — to a server; screenshot-based tools rasterize a result that print work then resamples into softness. This page keeps both failures out: the symbol is drawn locally, and the SVG export is true vector from the engine itself, so the mark scales without going soft. Where it fits:',
        ],
        list: [
          'Serial and asset labels that must stay physically small',
          'GS1 element strings with proper FNC1 separators for scanner-parsed fields',
          'Elongated marks on narrow carriers — pipes, boards, edge-printed parts',
          'Print production, where a vector SVG beats any resampled raster',
          'Iterating on label wording with the draft stored only in this browser',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Data too big for the symbology is refused by the engine, and the refusal is surfaced verbatim in the render panel — no softened message, no silent truncation. The export buttons stay disabled until the preview actually renders, so the failure cannot leak into a downloaded file. Empty content simply clears the canvas.',
          'The contrast warning is a real production failure mode: light-on-light symbols look fine in the preview and fail on the label. Aim for 3:1 or better and prefer dark modules on light stock. The quiet zone cannot be removed — that is a deliberate constraint, not an omission, and it is the difference between a symbol that scans and one that only previews well.',
          'One storage note before typing real data: the content autosaves as a draft in this browser (sow-datamatrix-draft-v1) and the style choices persist too. The Wi-Fi and vCard presets are placeholders, and the page says the same thing in its privacy strip — keep real passwords and serials out if this browser is shared.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The symbol is drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; you can confirm it in the browser\u2019s network tab, which shows nothing but the page itself.',
          'Your style choices persist in this browser under sow-datamatrix-settings-v1, and the content autosaves as a draft under sow-datamatrix-draft-v1 so a reload does not lose the wording. That draft lives in this browser\u2019s localStorage and nowhere else — which is convenience on a personal machine and a caveat on a shared one.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Data Matrix and QR split the work by reader and by surface. QR assumes a phone camera at arm\u2019s length and optimizes for fast, forgiving consumer scans; Data Matrix assumes close-range industrial readers and optimizes for module count per square millimeter, which is why serial plates, circuit boards and pharma packaging standardized on it. Choosing by surface — consumer poster versus small physical mark — is usually the whole decision.',
          'FNC1 is the GS1 field separator: a symbol-level marker that tells the scanner this payload is GS1 data and where each field ends, which is what lets a fixed industrial scanner split (01), (10) and (17) fields on its own. Without it, the same string is just text. The ^FNC1 escape plus the parse switch is how this page writes real separators instead of the literal characters.',
          'Two small design facts: the applied-options line doubles as a verification aid — when a symbol prints wrong, the line says exactly what produced it; and the 150 ms debounce exists so typing feels live without re-running the encoder on every keystroke. The fixed quiet zone traces to the same logic as QR\u2019s: the finder pattern needs clean space around it to be found at all.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------------- aztec
  aztec: {
    lede: [
      'Aztec Studio draws Aztec codes in this tab with the bwip-js engine: the content renders live onto a canvas as you type, with an error-correction slider from 10 to 90 percent and a layer menu that says what it does — Auto lets the engine find the smallest symbol that fits, Compact forces one of the small 1-4 layer symbols, Full-range forces 1-32. Foreground and background colors carry the same 3:1 contrast warning as the other 2D tools here.',
      'A line under the controls names exactly what was passed to the engine — bcid, scale, padding, eclevel, format, layers — so the code you download is never a mystery. Exports are a PNG at 1x-8x and a true vector SVG from bwip-js\u2019 own toSVG, and forced layers that cannot fit the data are refused with the engine\u2019s real message. Nothing uploads; the code is drawn entirely on this device.',
    ],
    sections: [
      {
        heading: 'What Aztec Studio is for',
        paragraphs: [
          'Aztec is the barcode of tickets and passes. Its finder pattern is a bullseye in the center of the symbol rather than corners, which lets scanners find it without a wide white margin, and its error correction is a continuous dial rather than four fixed levels — both reasons airlines, rail systems and event ticketing adopted it for codes printed on paper and glass.',
          'This page covers that shape of job: ticket and pass strings, boarding-pass-style payloads, compact links, and anything where you want to set damage tolerance exactly instead of picking from presets. The presets seed the common cases — Plain text, URL, a Boarding pass line, a Wi-Fi join — and the sample is the classic fixed-width M1 boarding-pass string.',
          'It is one symbol at a time, drawn live, with the engine\u2019s own limits deciding what fits. There is no scanner on this page — the Barcode Reader tool decodes images — so the loop here is draw, export, and verify elsewhere if the payload is worth verifying.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The encoder is bwip-js\u2019 azteccode, lazy-imported inside the render effect so the chunk loads only when a symbol is about to be drawn. Content renders through a 150 ms debounce, and one options builder feeds the preview and both exports, so the downloaded file is produced from exactly the options you tuned.',
          'The layer menu maps onto the engine\u2019s own concepts, and the page says so. Auto sends format full with layers -1 — BWIPP\u2019s auto mode, which searches for the smallest full-range symbol that fits. Compact sends format compact with a layer count from 1 to 4; Full-range sends format full with 1 to 32. When the family changes, a stored layer count is clamped to the new ceiling, so a remembered 20 layers cannot ride along into compact mode where the engine tops out at 4.',
          'Error correction is passed straight through as bwip\u2019s eclevel — a percentage of the symbol spent on recovery data. The quiet zone is a fixed 4 modules of padding, because scanners need the white margin around the bullseye to lock on. The applied-options line prints the actual values — bwip-js: bcid azteccode · scale 4 · padding 16 · eclevel 33 · format full · layers -1 (auto) — so every render is attributable.',
        ],
      },
      {
        heading: 'Step by step: content to exported code',
        paragraphs: [
          'Type into the textarea labeled Content to encode, or start from a preset — Plain text, URL, Boarding pass, Wi-Fi — and Try a sample fills the fixed-width M1 boarding-pass line to start from. Clear empties the box. The preview panel states where you are: Aztec code · rendered in this tab, Render error, or No content.',
          'The style card holds the decisions: the Module scale — N px slider (2 to 10), the Error correction — N% slider (10 to 90, default 33) with the line bwip eclevel — share of the symbol spent on recovery. Higher survives more damage but holds less data, the Layer family buttons Auto, Compact and Full-range with a helper line naming the exact bwip options each sends, and — when a family is forced — the Layers — N slider with the note that forcing a layer count makes the symbol that size and data that does not fit is refused by the engine. Colors and the export multiplier round out the card.',
          'Export when the preview reads: PNG (Nx) renders fresh at the chosen multiplier and saves aztec-Nx.png; SVG produces aztec-Nx.svg through bwip-js\u2019 own toSVG, true vector output for print. Both buttons stay disabled until a symbol has rendered, so a refused encode cannot export a blank file.',
        ],
      },
      {
        heading: 'Choosing error correction and layers',
        paragraphs: [
          'Error correction is the setting Aztec exists to give you. The slider runs 10 to 90 percent — BWIPP itself accepts 5-95, and the slider keeps a margin inside the engine\u2019s range — with 33 as the default. Higher percentages survive more damage and hold less data in the same layers; a code destined for a crisp laser print can sit low, one destined for a crumpled ticket wants headroom.',
          'Layers are the size decision. Auto is right almost always: the engine searches for the smallest full-range symbol that fits the data and the error-correction level you chose. Forcing matters for two real cases — a Compact symbol when the payload is small and every module of area counts, and a fixed layer count when a downstream system expects a specific size. A forced count that cannot hold the data is refused by the engine with its real message; the page does not quietly grow the symbol.',
          'The rest is print hygiene: scale 2 to 10 px per module, colors checked by the 3:1 contrast warning in words, and the fixed 4-module quiet zone kept intact — the margin is what lets a scanner find the bullseye before it tries to decode anything.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Against QR, the honest difference is control and shape: Aztec\u2019s error correction is a continuous percentage rather than four preset levels, and the bullseye finder spares the corners, which suits compact codes on tight layouts — the reason ticketing standardized on it. Against upload-based generators, the difference is custody: ticket strings and boarding-pass lines are exactly the payloads that should not be pasted into a stranger\u2019s form. Where it fits:',
        ],
        list: [
          'Ticket and pass codes — event tickets, transit strings, boarding-pass-style payloads',
          'Codes whose damage tolerance you set exactly, not from four fixed levels',
          'Compact symbols where every module of area counts',
          'Print work via true vector SVG that scales without going soft',
          'Iterating on ticket text with the payload stored only in this browser',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The engine\u2019s refusals are the page\u2019s guardrails, surfaced verbatim. Data too big for the symbology, or for a forced layer count, produces the engine\u2019s real message in the render panel — not a softened paraphrase — and the export buttons stay disabled until a symbol actually renders, so a refused encode cannot become a blank file.',
          'The contrast warning is the other production trap: below 3:1, scanners may fail to tell the modules apart even when the preview looks fine. Dark modules on light stock is the safe pair, and the warning says so in words. The quiet zone is fixed at 4 modules by design — removing the margin is not offered, because that is the difference between a code that scans and one that only previews well.',
          'A storage note before typing real payloads: the content autosaves as a draft in this browser (sow-aztec-draft-v1) and the controls persist too. The boarding-pass and Wi-Fi presets are placeholders, and the privacy strip makes the same point — keep real ticket and Wi-Fi payloads out if this browser is shared.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The symbol is drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the browser\u2019s network tab will show nothing but the page itself.',
          'Your error-correction, layer and color choices persist in this browser under sow-aztec-settings-v1, and the content autosaves as a draft under sow-aztec-draft-v1 so a reload does not lose the payload. That draft lives in this browser\u2019s localStorage and nowhere else — convenient on a personal machine, worth remembering on a shared one.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Aztec earned its transport niche on mechanics, not fashion: the bullseye finder pattern sits in the center, so the symbol needs less surrounding margin than corner-finder codes, and error correction as a continuous percentage lets a ticketing system dial exactly the durability its print process supports. Airline boarding passes and many transit and event tickets print Aztec for those reasons.',
          'The boarding-pass preset is that world in one string: the fixed-width M1 line real passes print — passenger name, booking reference, route and seat packed in a single ASCII payload. It is a placeholder built for trying the tool, not a real reservation; the sample button fills the same string.',
          'Two mechanics worth carrying: the applied-options line doubles as a verification aid, naming bcid, scale, padding, eclevel, format and layers exactly as sent; and the layer clamping is silent protection — switch the family to Compact and a stored 20-layer count is brought down to the compact ceiling rather than triggering a confusing engine error. The 150 ms debounce keeps typing live without re-running the encoder on every keystroke.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- font-view
  'font-view': {
    lede: [
      'Font Preview loads one font file — .ttf, .otf, .woff or .woff2 — with the browser\u2019s own FontFace API and shows it at eight sizes, from 12 px to 64 px, with weight, italic, text color and a light or dark stage. A magic-byte sniff reads what the file really is before anything renders, and an extension that disagrees with the bytes is reported honestly: the bytes win.',
      'A coverage probe estimates which scripts the font carries — Basic Latin through a CJK sample — with the method printed next to the results, because measure-based probing can misreport some complex scripts. There is no sample button here on purpose: a font cannot be meaningfully synthesized in a tab, so the empty state explains itself instead of faking a typeface. Nothing uploads; the font is rendered entirely on this device.',
    ],
    sections: [
      {
        heading: 'What Font Preview is for',
        paragraphs: [
          'The job is looking at a font file before committing to it. A foundry download before you buy or install it; a web font you are about to ship; a file pulled out of an archive whose name says one thing and contents another; a font you are considering for a multilingual project and need to know whether it actually carries the letters. Installing to check litters the system and needs rights; uploading to a checker hands unreleased typefaces to a stranger\u2019s server.',
          'The page answers three questions concretely. What is this file, really — the magic-byte sniff names TrueType, CFF, WOFF 1, WOFF 2 or a collection, and a mismatched extension is called out in words. What does it look like — the waterfall, weights, italic and colors render through the browser\u2019s real font engine. What does it cover — nine script sets with counts and the first missing code points named.',
          'One boundary is stated up front: this page does not read your installed fonts. There is no local-font listing here — you bring the file, which is also why the privacy story is simple.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The load path is the browser\u2019s own font machinery. The file\u2019s bytes are sniffed first — 00 01 00 00 means TrueType outlines, OTTO means OpenType with CFF, wOFF and wOF2 are the web wrappers (the browser decodes those; the sniff only labels them), ttcf is a collection — and then the file is wrapped in an object URL, handed to new FontFace, loaded, and added to document.fonts. From there the browser\u2019s real font engine draws every specimen on the page.',
          'Honesty is built into the handshake. An extension that disagrees with the bytes is reported — the bytes win — and a collection is named as a collection, with the note that some browsers load only its first face, so any preview is the first face, not the whole bundle. A load failure surfaces the real DOMException message from the browser itself, with the common causes named alongside: corrupt tables, an unsupported outline flavor, or a collection this browser refuses to open this way.',
          'Cleanup matches the honesty: when you load a different file or leave the page, the previous face is deleted from document.fonts and the object URL is revoked. Nothing accumulates.',
        ],
      },
      {
        heading: 'Step by step: drop to waterfall',
        paragraphs: [
          'Drop a file on the zone titled Drop a font file to preview it — one .ttf, .otf, .woff or .woff2 up to 50 MB, rendered with the browser\u2019s own FontFace API, entirely on this device. The empty state carries the format sniff table — what the magic bytes will say — and the explanation of why there is no sample button here.',
          'When the font loads, the descriptor card reads like a lab report: Format sniff (magic bytes), Extension, Byte size, and the load verdict — Loaded — added to document.fonts as \u201csow-font-preview\u201d — with an extension/bytes mismatch row and an honest note row when the file is a collection. Below it sit the controls: Preview text, the Weight select from 100 to 900 with (regular) and (bold) labels, the Slant button reading Italic on or off, Text color, Stage color, and the Light and Dark stage presets.',
          'Two sections render the verdict. The waterfall draws your text at 12, 14, 16, 20, 24, 32, 48 and 64 px — each row labeled with its size — plus a digits row, 0123456789 — 3.14159 · ?!@#, at 24 px for numeral work. The coverage probe lists each script set as N of M present · K missing · full, partial or no coverage detected, with the first missing code points named as U+ values. Start over, with a confirmation step — Unload this font and clear the preview? — resets the whole tool.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Weight is the control with a built-in honesty note. A static font carries one outline set, so picking 600 or 800 makes the browser synthesize the look — the page prints the word SYNTHESIZED and explains that only a variable font applies a true weight axis. Italic works the same way: unless the file carries real italic outlines, the browser slants the upright ones and the page says so. The notes exist so a fake bold is never mistaken for a real one.',
          'The stage controls exist for reading conditions: Light and Dark presets (near-black text on white, near-white on near-black) plus free text and stage color pickers, because a typeface that shines on white can close up on dark. The preview text is yours — the default is the classic quick-brown-fox line, but pasting the actual string you plan to set is the honest test.',
          'The coverage probe needs no settings — it runs after load — but it does need reading discipline: it is an estimate, and the method is printed next to the results rather than hidden.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop font managers are heavy, licensed and often need installation rights this page never asks for; upload-based font checkers take your file — possibly unreleased, possibly licensed — to a server to render it. This page renders with the browser you already have, on the machine you are on, and tells you the truth about synthesis and coverage while it does. Its home jobs:',
        ],
        list: [
          'Audition a foundry download before buying or installing it',
          'Check which scripts a font really covers before a multilingual project commits to it',
          'Inspect a file whose extension and contents disagree — the bytes win here',
          'Preview type on a locked-down work machine where nothing can be installed',
          'Keep unreleased or licensed font files off other people\u2019s servers while you look at them',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Files are capped at 50 MB — the whole file is held in this tab\u2019s memory — and a non-font file is refused with its name: this page reads .ttf, .otf, .woff and .woff2, with a .ttc collection named honestly if its bytes say so. The collection caveat repeats after load: some browsers load only a collection\u2019s first face, so treat any preview as the first face, not the bundle.',
          'Load failures show the browser\u2019s real message, not a polite invented one — the common causes are named in the same breath: corrupt tables, an unsupported outline flavor, or a collection the browser refuses to open this way. If a downloaded font refuses here, the refusal is evidence about the file, not about the page.',
          'The coverage probe has a stated failure mode of its own: measure-based probing compares text widths, so complex scripts with contextual shaping — Devanagari conjuncts, contextual Arabic forms — can be misreported. The page prints that caveat next to the results; treat the counts as an estimate, not a font table dump.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The font is rendered in this tab by the browser\u2019s own font engine — there is no upload code on this page, no account, and no network call tied to your file. The object URL is revoked and the face removed from document.fonts when you load another file, press Start over, or leave the page.',
          'What persists is only your viewing preferences: preview text, weight, italic and colors live in sow-font-view-settings-v1 so the next session opens as this one did. The font file itself never persists — a reload drops it, and the descriptor card with it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The missing feature is a feature: this page does not enumerate your installed fonts — there is no queryLocalFonts call, no system scan, nothing reading what your operating system has. You supply the file, which is why dropping a font extracted from your own system folder is explicitly suggested in the empty state. Local-font access in a browser is a permission-gated capability this tool deliberately does not reach for.',
          'The coverage method is worth understanding before trusting it: each code point is measured with canvas measureText, first with the preview font at the front of the font list, then without it, against both a monospace and a serif reference — a glyph counts as present when either comparison shows a width difference, which is why a metric coincidence with one reference is not enough to call a glyph missing. Missing code points are named with their U+ values, so a gap can be checked by hand.',
          'Two small design facts: the digits row — 0123456789 — 3.14159 · ?!@# — exists because numerals and punctuation are where display fonts most often disappoint; and the sniff table in the empty state doubles as a decoder ring for font files generally, since those five magic signatures cover most of what circulates in the wild.',
        ],
      },
    ],
  },
}
