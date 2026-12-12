import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch C — json-to-csv, csv-to-json, delimiter-swap,
// json-schema, json-diff. Depth pattern: what it is, how it works in this
// tab, step-by-step, choosing settings, when it beats the alternatives,
// honest limits, where your content goes, details worth knowing. Every
// fact traces to the registry entry or the component code.

export const ARTICLES_Q8_C: Record<string, AppArticle> = {
  // ------------------------------------------------------------ json-to-csv
  'json-to-csv': {
    lede: [
      'JSON to CSV turns a JSON array of objects into the table file the next person actually asked for: paste the array, pick a delimiter, and the CSV appears as you type, quoted per RFC 4180 — fields quoted only when they contain the delimiter, a double quote or a newline, and embedded quotes doubled so nothing bleeds across cells. Nested objects flatten into dot-path columns such as meta.color, arrays join with \u201C | \u201D, and the columns follow the first-seen key order across all rows.',
      'A real table preview of the first ten rows sits beside the CSV text, built from the same cells the file will carry. Everything runs in this browser tab: JSON.parse and a small CSV writer, no upload step. The delimiter, header row, flattening and quote-everything choices persist between visits; the downloaded file carries a UTF-8 BOM so Excel opens non-ASCII values correctly; and anything past 2 MB is refused up front instead of half-parsed.',
    ],
    sections: [
      {
        heading: 'What JSON to CSV is for',
        paragraphs: [
          'The job has a fixed shape: an API response, a log export or a config dump hands you an array of records, and the next consumer is Excel, Google Sheets, a CRM import or a teammate who never asked to learn JSON. Converting by hand means deciding cell by cell what to do about commas inside values, quotes inside values and keys some rows do not have — exactly the work a converter should absorb. This page takes the array, produces the CSV, and shows the table before you commit to a download.',
          'The flattening decides whether the output is useful. Records in the wild are rarely flat — a product row carries a meta object, an address object, a tags array — and a converter that stringifies all of that into one unreadable cell wastes the exercise. Here a nested object becomes one column per leaf, named by its dot path, so meta.color arrives as its own spreadsheet column, and an array of scalars joins its values with \u201C | \u201D in a single cell. When the data is genuinely not tabular, the tool refuses rather than mangling it.',
          'One expectation to set first: CSV has no types. Every cell in the file is text, so the JSON number 6.5 lands in the spreadsheet as the characters 6.5, a leading zero survives as text, and a date stays whatever string the JSON carried. That is a property of the format, not of this conversion — and it is usually what a spreadsheet consumer wants anyway.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The parse is the browser\u2019s own JSON.parse, applied to your text after one preliminary fix: a leading UTF-8 BOM is stripped, because Excel-style exports prepend the invisible U+FEFF character and JSON.parse refuses to read past it. A single object counts as a one-row table, and the page says so under the stats. Anything else that is not an array or an object is refused with the reason spelled out: JSON must be an array of objects (or one object) to become a CSV table.',
          'Each row is walked key by key. With flattening on, a nested object contributes its leaves as dot-path cells, an array of scalars joins with \u201C | \u201D, and an array element that is still an object is JSON-stringified into the cell — the deepest a CSV cell can honestly go. An empty object stays JSON text even with flattening on, since it has no leaves to spread. With flattening off, objects and arrays keep their cells as JSON text: faithful to the source and readable by a machine rather than a person. null values and keys a row does not have both land as empty cells; numbers and booleans are printed as JSON prints them.',
          'The column order is the first-seen key order across all rows, in row order: whatever key appears first, left to right, wins the leftmost columns. A key that first appears in row forty still gets its column — every earlier row simply has an empty cell there. Nothing is alphabetized and nothing is dropped.',
          'Quoting follows RFC 4180: a field is wrapped in quotes only when it contains the chosen delimiter, a double quote or a line break, and a quote inside doubles itself. The Quote all fields switch overrides the only-when-needed rule for consumers that expect every field wrapped. When the JSON does not parse, the error line reads invalid JSON followed by the parser\u2019s own message, shown as-is — this page does not translate the message into a line and column.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'The options row sits above the input: a Delimiter select — Comma, Semicolon, Tab or Pipe — and three switches, Flatten nested objects (arrays join with \u201C | \u201D), Header row and Quote all fields. Try a sample fills three product records chosen to exercise the quoting rules, including a name with an embedded comma and a nested meta object, so you can watch the conversion behave before trusting it with your own data.',
          'The input\u2019s label is Paste your JSON (an array of objects), with a paste button that reads the clipboard in one click and a character counter underneath. As the text lands, the stats line reports the whole conversion: records in, columns, bytes out and 0 errors. Nothing else needs pressing — the CSV is recomputed on every change.',
          'Below, the First 10 rows preview shows the parsed cells as a real table — raw cell text, empty cells as a dash, and a note counting how many more rows sit below in the CSV text. The CSV output panel carries the file itself, with Copy and Download .csv beside it; the download is named json-as-table.csv.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The delimiter follows the consumer. Comma is the default and the interchange standard; semicolon suits the Excel locales that emit semicolon-separated files; tab is the friendliest for pasting straight into a spreadsheet or a ticket; pipe fits text whose values already contain commas and semicolons. The quoting rule adapts to the pick: a cell containing the chosen delimiter is quoted, and the same cell under a different delimiter may not need quotes at all.',
          'Flatten nested objects is the structural switch. On — the default — nested objects widen into dot-path columns and arrays join into one readable cell, which is the spreadsheet-shaped output most jobs want. Off leaves every object and array in its cell as JSON text: compact and faithful, and the right choice when the next step is a program that will re-parse the cells rather than a person reading them.',
          'Header row writes the dot-path names as the first line; switch it off and the preview numbers the columns Col 1, Col 2 instead, for headerless consumers that expect bare data. Quote all fields is the compatibility escape hatch: RFC 4180 makes per-field quoting optional, and the rare parser that assumes everything is wrapped is the one case for it. It costs bytes and readability, so leave it off unless a consumer demands it.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Spreadsheets can import JSON, but their wizards stop at the first nested object and bury it in one column; jq and a script get it right if you already have the toolchain open; upload-based converters take your data to a server to do the same work. The middle — a paste, a check and a download, with the payload never leaving the tab — is what this page covers:',
        ],
        list: [
          'Turn a REST response into a CSV a teammate can open without a lesson in JSON',
          'Flatten one nested object per record into dot-path columns instead of writing a script',
          'Produce a semicolon, tab or pipe file for an importer that rejects plain commas',
          'Check the first ten rows in a real table before committing to the download',
          'Convert payloads with credentials or customer rows in them, on-device',
          'Do it on a phone or a locked-down work machine where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The input cap is 2 MB, and the refusal says so with the character count: this tab parses, it does not stream. A bigger array needs splitting — convert it in pieces and append the files, or trim the fields you do not need first. The cap is the honest cost of holding the whole conversion in one tab\u2019s memory.',
          'Rows that are not objects are refused by index, not quietly stringified: Row 3 is not an object — every element of the array must be an object to become a CSV row. With several bad rows the message lists the first eight indexes and a count of the rest. A null, a number or a nested array inside the list is the usual cause; filter them out before converting.',
          'When the JSON itself is broken, the message is the parser\u2019s own — a trailing comma, an unquoted key or a stray bracket names itself — but the page does not translate the position into a line and column. Fix what the message points at and re-paste; the conversion resumes live.',
          'Two structural ceilings are worth knowing before a confusing result: an object nested inside an array is JSON-stringified into its cell, because a CSV cell cannot hold a sub-table; and every value is text once it lands in a cell. If the output opens as one wide column, the delimiter is usually wrong for the program opening it — that is a consumer setting, not a conversion bug.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Parsing and CSV serialization run entirely in this tab. No request carries any part of the JSON, which you can verify in the browser\u2019s network tab — the page has nothing to send it to. Customer rows, tokens and prices in the paste stay on the machine that already has them.',
          'What persists is the settings row only — delimiter, flattening, header and quote toggles — kept in this browser as sow-jsontocsv-settings-v1 so the next conversion starts where the last one left off. The pasted JSON itself is never stored; close the tab and it is gone from memory.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'RFC 4180 is the specification CSV files are expected to follow, and its quoting contract is what the writer implements: wrap a field when it must be wrapped, double the quotes inside, and let a newline inside a quoted field stay part of that field — the row does not break. That last rule is why a value containing a line break survives the trip into a single spreadsheet cell.',
          'The download differs from the copy in one deliberate byte: the file begins with a UTF-8 BOM, which Excel reads as \u201Cthis is UTF-8\u201D, so non-ASCII values open correctly, while the clipboard copy carries the plain text without it. And the preview shows raw cell text on purpose — the quotes live in the CSV text, where a file consumer needs them, not in the table, where they would only be noise.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ csv-to-json
  'csv-to-json': {
    lede: [
      'CSV to JSON runs a strict RFC 4180 parser over your paste — quoted fields, doubled "" escapes, delimiters and newlines inside quotes, CRLF row breaks — and emits a JSON array or NDJSON as you type. Where lenient parsers guess, this one refuses: malformed quoting is an error naming the exact line and column, so a messy export surfaces its problem instead of quietly producing wrong data. Delimiter detection is shown, never silent, and a type-inference toggle decides whether cells become numbers, booleans and nulls or stay strings.',
      'The delimiter can be auto-detected from the text — comma, semicolon, tab or pipe — with the result printed beside the stats, or pinned by hand. The first row can name the keys, or the objects get generated names. Output is a pretty-printed JSON array or one-object-per-line NDJSON, with a first-ten-records preview beside the full text. Everything parses in this browser tab; nothing is uploaded; inputs past 2 MB are refused up front.',
    ],
    sections: [
      {
        heading: 'What CSV to JSON is for',
        paragraphs: [
          'Half the data handoffs in ordinary work run this direction: a spreadsheet, a bank export, a vendor report or a CRM dump arrives as CSV, and the code that follows — a fixture, an importer, an API call, a database seed — wants JSON. The conversion looks trivial and rarely is, because CSV files from the real world carry quoted fields with commas inside, quotes escaped as doubled pairs, values that span two lines, and rows of unequal length.',
          'Strictness is the design decision that matters here. A lenient parser meets a stray quote and guesses, and the guess becomes silently wrong data — a shifted column, a swallowed field — that nobody notices until it is in production. This parser refuses instead, and the refusal names the line and column, so the broken character is found in seconds rather than by diffing output against expectations.',
          'The output side answers the two common shapes. A JSON array of objects fits most code and every spreadsheet-import path; NDJSON — one object per line — fits line-delimited pipelines, log consumers and bulk importers that stream. The toggle between them sits beside the delimiter control, and both come from the same parsed records.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The parser reads the text character by character under the RFC 4180 grammar: a quoted field may contain the delimiter and newlines, a "" pair inside quotes is a literal quote rather than a toggle, CRLF and lone-CR row breaks both end a row, and a row whose only cell is empty is a blank line — the trailing-newline rows spreadsheets emit — and is skipped. A leading UTF-8 BOM is stripped first so it cannot glue itself onto the first header name.',
          'Three malformations are refused rather than repaired, and each error carries its position. An unclosed quote names the line and column where the field started. A quote appearing inside an unquoted field names its exact position. Text glued to the outside of a closing quote is refused too — after a closing quote, only the delimiter or a row break may appear. These are the places lenient parsers guess; here they stop the parse with a message you can act on.',
          'Delimiter detection runs before parsing in Auto mode: each candidate — comma, semicolon, tab, pipe — is counted across the first five non-empty lines, skipping everything inside double quotes, and the highest total wins, with ties resolving to comma. The result is printed above the input as Detected: Comma or its equivalent, so the choice is checked rather than assumed; picking a delimiter by hand overrides it.',
          'The header row names the keys, with two quiet repairs: an empty header cell becomes column_1, column_2 by position, and duplicate header names get numeric suffixes so every column survives into the objects. Without a header row, keys are generated as r1, r2, r3. Rows shorter than the widest row simply get empty cells in the columns they lack.',
          'Type inference converts each cell after trimming: empty becomes null, true or false in any casing becomes a boolean, and a numeric cell — including exponent notation — becomes a number. One guard protects real-world identifiers: a digit string longer than fifteen characters would silently round through a JavaScript number, so long order numbers and IDs stay strings unless the value round-trips exactly. With the toggle off, every cell keeps its string.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'The options row carries four controls: a Delimiter select — Auto-detect, Comma, Semicolon, Tab or Pipe — an Output select between JSON array and NDJSON (one object per line), and the First row = headers and Infer types switches. Try a sample fills a small order table whose quoted fields include an embedded newline, doubled quotes and an empty cell — the exact cases the strict parser exists for.',
          'Paste into the box labeled Paste your CSV — the paste button reads the clipboard in one click — and a character counter runs underneath. The stats line reports the parse honestly: the delimiter used and whether it was detected, rows parsed, records out, bytes out and 0 parse errors. In Auto mode the Detected line names the delimiter as soon as there is text to sniff.',
          'The First 10 records preview pretty-prints the first ten objects, with a note counting how many more live in the full output; the complete result sits in a read-only box labeled with the chosen format. Copy puts it on the clipboard, and Download .json saves csv-as-json.json.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Auto-detect is right for an unknown file; pin the delimiter when you know the dialect and the counts might mislead — a tab-heavy block of comma data is the classic trap, since detection counts candidates and the honest result is printed for you to check. A pinned choice always wins, and the stats line names whichever delimiter actually ran the parse.',
          'First row = headers stays on for the ordinary export whose first line names the columns; switch it off when the data starts at line one and generated keys are acceptable. Type inference is the consequential toggle: on, the JSON is computation-ready — quantities are numbers, empties are null; off, every cell stays a string, which is what zip codes, phone numbers with leading zeros and product codes want. If a column of long digit strings must remain identifiers, turn inference off rather than trusting the round-trip guard.',
          'The output format follows the consumer. JSON array is the default and fits nearly everything; NDJSON suits stream processors and systems that append one record per line. Both serialize the same records, so switching costs nothing but the shape.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Spreadsheets open CSV but cannot hand back typed JSON; one-liners and online converters usually split on commas, which fails on the first quoted field; upload-based converters send customer rows to a server to be parsed. The middle path — strict parsing, visible errors, nothing uploaded — is this page:',
        ],
        list: [
          'Turn a vendor\u2019s CSV export into JSON a loader or test fixture can consume',
          'Produce NDJSON for a pipeline that streams one record per line',
          'Keep long IDs and codes as strings instead of silently rounded numbers',
          'Find the exact broken quote in a messy export by line and column',
          'Convert files with customer or payment rows in them, on-device',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The input cap is 2 MB, stated in the refusal with the character count; this tab parses, it does not stream. A bigger file needs splitting — and splitting a CSV mid-row is exactly where a strict parser helps, since it will name the line where a fragment broke the grammar.',
          'The refusals are the feature, not the obstacle: an unclosed quote, a quote inside an unquoted field and text after a closing quote all stop the parse with a line and column. If a file that opens fine in Excel is refused here, Excel was guessing; fix the quoted field the message points at and the parse proceeds. No rows found in the pasted text appears when the paste holds only blank lines.',
          'Ragged rows do not error: the column count comes from the widest row, and short rows get empty cells in the columns they lack — null under inference, an empty string with inference off. Wide rows keep their extra cells only as far as the header names reach.',
          'One inference boundary is worth repeating: digit strings longer than fifteen characters stay strings unless they round-trip exactly through a JavaScript number, because a fifteen-plus-digit ID would otherwise come back with its last digits altered — a corruption no error message would ever catch.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The strict parser runs in this tab — there is no upload code on the page, and no request carries any part of the CSV. Exports with real names, amounts and addresses are exactly the files that should not be pasted into an upload-based converter; here they are not even transmitted, which the browser\u2019s network tab will confirm.',
          'What persists is the panel choices only — delimiter, header, types and output format — kept in this browser as sow-csvtojson-settings-v1 so the next conversion starts with the same shape. The pasted CSV itself is never stored; close the tab and it is gone from memory.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'RFC 4180 is the CSV specification this parser implements: quotes wrap fields that need them, a quote inside doubles as an escape, and a newline inside a quoted field belongs to the value rather than ending the row. The spec\u2019s default delimiter is the comma, which is why ties in Auto mode resolve there.',
          'NDJSON — newline-delimited JSON — is one JSON object per line, a convention built for streaming and appending rather than one big document. The two formats here serialize identical records; NDJSON simply trades the array brackets and pretty-printing for one line per object.',
          'The type-inference guard deserves its own line: Number() on a seventeen-digit order number does not fail — it silently rounds the trailing digits. Keeping such strings as text unless the conversion round-trips exactly is the difference between an identifier that survives and one that does not.',
          'Duplicate header names would overwrite each other in the output objects, so a repeated column is suffixed _2, _3 and kept — every column of the source survives into the JSON, which is not true of converters that let the last duplicate win.',
        ],
      },
    ],
  },

  // --------------------------------------------------------- delimiter-swap
  'delimiter-swap': {
    lede: [
      'Delimiter Swap re-emits delimited text with a different separator: paste comma, semicolon, tab or pipe text, and the detection line states what was found — the delimiter, the row count and the column count — before you pick a target and get the same rows back, with every field re-quoted per RFC 4180 exactly when it needs it: containing the target delimiter, a quote or a newline. Fields that need no quoting pass through untouched.',
      'Targets cover comma, semicolon, tab, pipe and space, and the download follows the choice with the right extension and content type: .tsv for tab, .txt for space, .csv for the rest. The header-row toggle shapes the preview table and the row counts. Detection, parsing and re-quoting run entirely in this browser tab; nothing is uploaded; inputs past 2 MB are refused up front.',
    ],
    sections: [
      {
        heading: 'What Delimiter Swap is for',
        paragraphs: [
          'Delimited text changes separators the way files change formats: a European system emits semicolon CSV and the importer downstream wants commas; a comma-separated export needs to become tab-separated so it pastes cleanly into a spreadsheet; a pipe-delimited log has to land as CSV for someone\u2019s reporting tool. The conversion is small, and it is also exactly where find-and-replace corrupts data — replacing every comma with a semicolon rewrites the commas inside quoted values too, silently shifting every field after them.',
          'The difference here is that the text is parsed before it is rewritten. Quoted fields come back as fields, escaped quotes as quotes, a value spanning two lines as one value — and only then is each field re-emitted with the target delimiter, quoted if and only if the new separator (or a quote, or a newline) appears inside it. The stats line counts how many fields needed re-quoting, so the quoting behavior is visible rather than assumed.',
          'The tool is deliberately narrow: it swaps separators and fixes quoting, nothing else. It does not add or remove columns, reorder fields, or convert types — for CSV-to-typed-JSON the site keeps CSV to JSON, and for JSON-to-CSV the reverse. One job, done without surprises.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The source delimiter is detected, never applied silently: each candidate — comma, semicolon, tab and pipe — is counted across the first five non-empty lines, skipping everything inside double quotes so a comma inside a quoted value does not vote, and the highest total wins, with ties resolving to comma. The detection line then states the result with the dimensions: Detected Comma with 12 rows and 4 columns. A space-separated source sits outside detection — space is a target on this page, not a detectable source.',
          'Parsing is the same strict RFC 4180 contract the CSV tools use: quoted fields may contain the delimiter and newlines, "" is a literal quote inside quotes, CRLF and lone-CR breaks end rows, and a row whose only cell is empty is a blank line and is skipped. A leading UTF-8 BOM is stripped first so it cannot glue itself onto the first cell. Malformed quoting is refused with the line and column — an unclosed quote names where the field started, a quote inside an unquoted field names its exact position, and text after a closing quote is refused too.',
          'Re-emission quotes a field only when the target delimiter, a double quote or a line break appears inside it, doubling any embedded quotes — RFC 4180\u2019s only-when-needed rule. Everything else passes through byte for byte. The stats line counts the fields that were re-quoted for the chosen target, so a switch from comma to pipe on comma-free data shows zero, and the same switch on comma-laden data shows exactly which fields were wrapped.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'Two controls sit above the input: a Target delimiter select — Comma, Semicolon, Tab (the default), Pipe or Space — and the First row = header switch. Try a sample fills a comma-separated table with a quoted value containing a comma, a quoted field spanning two lines and a value containing a pipe, so the re-quoting rules show themselves immediately.',
          'Paste into the box labeled Paste your delimited text — the paste button reads the clipboard in one click — and the detection line appears with the delimiter, rows and columns as soon as there is text. The stats line adds the shape of the run: rows with the data-plus-header split when the toggle is on, columns, fields re-quoted for the target, bytes out.',
          'The First 10 rows preview shows the parsed grid as a table — the first parsed row becomes the column strip when First row = header is on, the columns are numbered Col 1, Col 2 when it is off, and empty cells show a dash. The Output panel carries the swapped text, with Copy and a Download button whose label follows the target: Download .csv, Download .tsv or Download .txt.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The target delimiter follows the consumer, and the quoting adapts to it automatically. Tab is the default because tab-separated text pastes into spreadsheets cell by cell; comma and semicolon match the CSV dialects; pipe rescues data whose values already contain the common separators. Space is the odd one and worth understanding: fields containing spaces — which is most prose — will be quoted to survive, so a space target suits single-token fields, not sentences.',
          'First row = header shapes the reading, not the data. With it on, the first parsed row becomes the preview\u2019s column strip and the stats read as data rows plus one header; with it off, every row counts as data and the columns are numbered. The output text carries every parsed row either way — the toggle changes how the table and counts present the rows, never which rows are re-emitted.',
          'There is no source-delimiter override on this page, by design: the detection line states what was found, and if it names the wrong candidate, the honest fix is upstream — clean the text, or take the detour through CSV to JSON, where the delimiter can be pinned by hand and the result converted back. A silent override would hide the decision; the visible detection line keeps it checkable.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Find-and-replace in a text editor or a spreadsheet rewrites every occurrence of the separator, including the ones inside quoted values — the classic corrupted export. Command-line substitutes do the same unless you already have a real parser wired up. This page parses first, re-quotes second, and shows the grid before the download:',
        ],
        list: [
          'Turn semicolon CSV from a European system into comma CSV for an importer',
          'Make a tab-separated file that pastes into a spreadsheet cell by cell',
          'Convert pipe-delimited log text into a CSV a reporting tool accepts',
          'Rescue quoted fields and multi-line values intact, where replace-all fails',
          'Check the parsed grid in a real table before downloading the swap',
          'Do it on-device when the rows are customer or payment data',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The input cap is 2 MB, refused with the character count and the reason: this tab parses, it does not stream. Bigger files need splitting into pieces that each end on a row boundary.',
          'Detection is a counting heuristic and says so by stating its result. On text whose separators are mixed — a comma file pasted into a pipe-heavy document — the counts can land on the wrong candidate. The failure is visible, not silent: the detection line names what it found and the row and column counts, and a wrong count of columns is the tell. This page has no source override; the delimiter can only be pinned over on CSV to JSON.',
          'Malformed quoting stops the swap with a line and column rather than a guess: an unclosed quote, a quote inside an unquoted field, or text after a closing quote. If the source opens fine in a spreadsheet but is refused here, the spreadsheet was forgiving; repair the field the message names.',
          'Ragged rows stay ragged: each row is re-emitted with its own field count, so a source with inconsistent columns produces output with the same inconsistency. The preview\u2019s column count follows the widest row, and short rows show dashes in the columns they lack.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Detection, parsing and re-quoting run entirely in this tab — nothing is uploaded, and the pasted text never leaves the device. The browser\u2019s network tab will show nothing but the page itself, because there is no upload code to point at.',
          'What persists is the two panel choices — target delimiter and header toggle — kept in this browser as sow-delimiterswap-settings-v1. The pasted text itself is never stored; close the tab and it is gone from memory.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The download extension and content type follow the target honestly: tab saves as .tsv with the tab-separated-values media type, space saves as .txt as plain text, and comma, semicolon and pipe save as .csv. A pipe-delimited file named .csv is a convention choice — many tools accept it — and the bytes are the same RFC 4180 quoting either way.',
          'The preview shows parsed cells, not the re-quoted text: quotes and doubled quotes live in the output text, where a file consumer needs them, while the table shows the underlying values. The same parsed rows feed both, so what the table shows is what the file carries.',
          'Detection counts candidates across the first five non-empty lines only — a deliberate scope that keeps the sniff quick and makes its verdict reproducible: the same text always detects the same way, and the detection line tells you exactly what it decided.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ json-schema
  'json-schema': {
    lede: [
      'JSON Schema Tool does the two jobs teams actually need around schemas: paste a sample JSON document and get a draft-07 schema inferred from it — types, null unions, required fields and format guesses, labelled \u201Cinferred, review before use\u201D because one sample can only guess — or flip to Validate and check an instance against a schema, with every error carrying its JSON path and the keyword that failed.',
      'Generation walks the sample and merges what it finds: fields that flip between a value and null become type unions, required lists the fields present in every sampled element, and strings shaped like dates, emails, URIs or UUIDs get a labelled format guess. Validation covers the common draft-07 keywords and reports the ones it did not check rather than ignoring them. Both halves run in this browser tab; nothing is uploaded; each input is capped at 2 MB.',
    ],
    sections: [
      {
        heading: 'What the JSON Schema tool is for',
        paragraphs: [
          'A JSON schema is a machine-readable contract: which fields exist, which are required, what types and shapes they take. Contracts matter wherever two sides exchange JSON — an API and its clients, a webhook and its receiver, a config file and the program that loads it — and writing one by hand from a sample payload is tedious in exactly the way machines are good at.',
          'The Generate half is the starting point: point it at one pasted sample and it produces a draft-07 schema covering the types and structure it saw, with required fields, null unions and format guesses. It is a scaffold, not an oracle — one sample cannot know which fields are truly optional — and the page labels the result accordingly: inferred, review before use.',
          'The Validate half is the enforcement point: paste an instance and the schema it should satisfy, and every violation comes back with its JSON path, the keyword that failed and a plain-language message. Together the halves cover the two moments of a schema\u2019s life — drafting it from reality, and holding data to it.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Generation infers a schema node per value and merges what the sample contains. Types come straight from the JSON: integers and non-integers are distinguished, booleans and nulls map directly, and strings get a format guess when they look like an ISO date-time or date, an email, an http(s) URI or a UUID. An object emits its properties with every present key listed as required — one sample means every field it shows counts as seen — and an array merges its element schemas into one items schema.',
          'The merging is where honesty lives. Primitive types union, with integer and number collapsing into number; a field that flips between a value and null widens to a type union with null rather than a pointless wrapper. Objects seen more than once union their properties and mark required only the keys present in every sampled element — a field missing from some samples is merged with null and drops out of required. Genuinely different shapes fall back to anyOf. Recursion stops at depth 8: below that the schema is left open and the note under the output names the paths where the cap hit.',
          'Validation walks the instance against the schema\u2019s keywords: type (including unions and the integer-versus-number distinction), enum, const, required, properties, additionalProperties, items, minItems and maxItems, minLength and maxLength, minimum and maximum with their exclusive forms, pattern, and format for date, email, uri and uuid. additionalProperties: false names every extra property; the object form validates extras against its sub-schema; the tuple form of items validates positionally. A pattern that is itself an invalid regular expression is reported as its own error.',
          'The scope is stated, not hidden: keywords outside the supported list — and format values beyond the four checked ones — are collected during the walk and reported in a not-checked line under the results, so an unchecked constraint is visible instead of silently ignored. Paths start at $ and descend with .key and [index], matching how schemas are discussed.',
        ],
      },
      {
        heading: 'Step by step: sample to schema to report',
        paragraphs: [
          'Two mode buttons set the direction: Generate from sample and Validate instance, and the choice persists between visits. In Generate, paste into Paste a sample JSON document — with a paste button and a Try a sample filled with an order document chosen to show off the inference: a UUID field, an ISO timestamp, a nested customer, an items array whose elements differ, and a null coupon. The inferred schema appears live below, headed Inferred draft-07 schema, with Copy and Download .json saving inferred-schema.json.',
          'Under the output sits the honesty line: Inferred from this one sample, review before use — extended, when the walk hit the depth cap, with the paths where it stopped and the note that the schema there is left open. If the sample does not parse, the error is the parser\u2019s own message; if it is over 2 MB, the refusal explains that inferring from that much in one tab would stall the page.',
          'Validate takes two boxes side by side: Instance (the JSON to check) and Schema (draft-07), each with a Sample button and a Copy of its own, and the footnote Supports the common draft-07 keywords — not the full spec. The Validation report appears live: the count line reads Valid against this schema — 0 errors or names the number found, and each error row shows the JSON path, the keyword as a badge and the message. Copy report and Download .json save validation-report.json.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Generate when the schema does not exist yet and a real sample does; validate when the schema exists and the question is whether a payload satisfies it. The two connect in a loop: generate from a sample, review the result, tighten what one sample could not know — trimming required, correcting guessed formats — then hold real instances against it.',
          'The quality of an inferred schema tracks the variety of the sample. An array of one element marks every field required, because the walk can only require what it saw everywhere; a sample whose array elements differ teaches the merge which fields are optional and which types actually vary. Feeding the most complete, most varied sample available is the one setting that matters.',
          'Treat format guesses as suggestions: a string that looks like an email is guessed as format email, and the label on the whole output exists because a shape match is not a guarantee. On the validation side, the honest scope check is the not-checked line: if your schema uses keywords beyond the common draft-07 set, the report will name them, and a green result means valid against what this tool checks — read the line before celebrating.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Full validators like the ones behind real projects are more complete, but they need a toolchain, a package install and a script to run; schema-generator sites generate and stop, and upload-based ones take the payload — often production data — to a server. This page keeps both halves local and honest:',
        ],
        list: [
          'Draft a schema from a real API sample instead of typing types by hand',
          'Check a webhook payload against a contract before wiring the handler',
          'See exactly which schema keywords were not checked, in writing',
          'Hand a reviewer a validation report as JSON with paths and keywords',
          'Work with payloads containing real customer data, on-device',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Each input — sample, instance or schema — is capped at 2 MB, and the refusals explain themselves: inferring or validating that much in one browser tab would stall the page, so trim first. A parse failure shows the parser\u2019s own message without a line-and-column translation; a schema that is an array or a scalar is refused with its own line, because neither can describe anything.',
          'The depth cap of 8 is a real boundary, stated where it bites: a document nested deeper than that gets an open schema at the cutoff, and the note under the output lists the paths — up to three, then a count — where the walk stopped. The generated schema is incomplete there by design rather than by silence.',
          'One sample cannot know intent, so the errors a generated schema can carry are errors of overstatement: required lists that are too strict, format guesses that matched by accident, type unions that reflect one lucky null. The validator\u2019s boundary is different and printed in the report — keywords outside the common draft-07 list are named as not checked, and a later draft\u2019s keywords land in that list too.',
          'The exclusive bounds support both spellings — the boolean form attached to minimum and maximum and the numeric exclusiveMinimum and exclusiveMaximum — but anything exotic in a schema, allOf combinations included, is outside the keyword list and will be reported as not checked rather than enforced.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Both the inference walk and the validator run in this tab — the JSON never leaves the browser, and there is no upload code on the page to send it anywhere. Samples pasted from production APIs are exactly the payloads that should not be uploaded to a generator site; here they are parsed, walked and reported on locally.',
          'What persists is the mode choice only, kept in this browser as sow-jsonschema-settings-v1. The sample, the instance and the schema are never stored; close the tab and all three are gone from memory.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Draft-07 is the JSON Schema specification version the tool speaks — the dialect most published schemas still use. Its keywords are the ones listed in the validator, and its conventions show up in the output: type as a string or an array of strings, required as an array of names, format as an annotation the generator guesses and the validator checks for four shapes.',
          'The $ in every error path is the schema-world\u2019s name for the document root, so $.customer.email reads as the email field inside the customer object at the top level, and $.items[2].sku points at the third array element. The downloadable report is a plain object — a valid boolean and the errors array — so it can be filed, diffed or fed to another tool.',
          'The null-union behavior is worth knowing when reviewing a generated schema: a field that appeared as a value in one place and null in another becomes a two-member type union, while a container merged with null widens its own type instead of growing an anyOf wrapper — the difference between a schema that reads cleanly and one that wraps everything.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- json-diff
  'json-diff': {
    lede: [
      'JSON Diff compares two JSON documents and reports what actually changed: both are flattened into path-to-value maps — dot paths with array indices, a.b[0].c — and every added, removed or changed leaf comes back with its path and a truncated before-and-after. A second view emits the same diff as an RFC 6902 JSON Patch: add, remove and replace operations with properly escaped JSON Pointers, ready to hand to a patch library.',
      'Identical and almost-identical are told apart honestly: an empty object versus an object with one key is a difference, and the page says the two documents are identical only when the maps match exactly. Everything is computed in this browser tab — nothing is uploaded; either document past 2 MB is refused; and only the output-view choice persists between visits.',
    ],
    sections: [
      {
        heading: 'What JSON Diff is for',
        paragraphs: [
          'The recurring questions are all the same question: what changed between these two payloads. A config file before and after an edit, an API response before and after a deploy, a webhook payload against last week\u2019s, a migrated record against its source. Reading both documents side by side finds the three-line change eventually; a structural diff finds it immediately, with the exact path of every change.',
          'Line-based diff tools answer a different question — which lines differ — and they answer it badly for JSON: reformatting, reordering keys or re-indenting floods the diff with noise, while a change deep inside a one-line payload hides entirely. A path-level diff ignores formatting by construction, because it compares parsed values at parsed paths.',
          'The JSON Patch view extends the answer into an action: the diff, serialized as RFC 6902 operations another program can apply — the shape API clients use for partial updates. Generating a patch from two real documents beats hand-writing one, provided the array caveat below is read.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Each document is flattened into a map from path to leaf value: objects recurse by key, arrays recurse by index, and every primitive ends up at its full path — owner.email, items[0].sku — with the root shown as (root). Each path keeps its token list alongside, so the same walk can render both the readable dot path and the exact JSON Pointer the patch view needs.',
          'Empty containers are recorded as leaves themselves, which closes the trap a naive flatten misses: {} and {"a": 1} would otherwise flatten to nothing and nothing, and report as identical — which would be a lie. Here the empty object and the empty array each appear at their own path, render as {} and [] in the list, and count as changed when they differ.',
          'The comparison walks document A\u2019s paths first, in its own key order, reporting removals and changes, then walks B for additions — the same order the patch emits, so both views tell one story. Two values at the same path are compared deeply, so equal-by-content values do not flag as changed merely because their formatting differed in the source text.',
          'The patch view turns each row into an RFC 6902 operation — remove for a gone path, add for a new one with its value, replace for a changed one — with JSON Pointers escaped exactly as the spec requires: a ~ in a key becomes ~0 and a slash becomes ~1. The caveat is printed where the patch is: operations are generated path-by-path, and on arrays an index shift can change what a sequence applies to, so review before applying.',
        ],
      },
      {
        heading: 'Step by step: paste to patch',
        paragraphs: [
          'Two view buttons sit at the top — Readable list and JSON Patch (RFC 6902) — and the choice persists between visits. Try a sample fills both boxes with two versions of a small config whose differences span all three kinds: an added array element, a changed email, a removed key.',
          'Paste the original under Document A and the changed version under Document B — each box has a paste button and its own character counter. As the second document lands, the stats line reads the diff out: N added, N removed, N changed, color-coded; when nothing differs, the line says plainly that the two documents are identical.',
          'In the list view, every row carries a sign — + for added, − for removed, ~ for changed — with the path, the value, and for changes the old value arrow the new; values truncate at eighty characters in the rows. The patch view shows the operations as JSON. Copy takes the current view\u2019s text; Download .json saves json-diff.json for the list or json-patch.json for the patch.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The one setting is the view, and it follows the reader. The readable list is for people: review a config change, check what a deploy actually altered, show a teammate the three paths that moved. The patch view is for machines: feed it to an RFC 6902 library, attach it to a bug report, or apply it server-side to bring one document up to date.',
          'The downloads carry different payloads by design: the list view downloads structured rows — kind, path, and the full old and new values — while the patch view downloads the operations array. The on-screen rows truncate long values for reading; the downloads never do, so a diff of long strings should be judged from the download, not the row.',
          'When the stats line says the documents are identical, it means every path matched — not that the bytes did. If two documents differ only in whitespace or key order, this tool reports them as identical, which is the honest answer to what changed semantically and exactly the case where a line-based diff would drown you in noise.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A line-based diff is the right tool for source code, where lines are the unit of meaning. For JSON the unit is the path, and the alternatives each blur it: generic diff tools compare formatting, jq one-liners can compute a diff but only if you already wrote them, and upload-based comparers take both documents — often production payloads — to a server. This page keeps both sides local:',
        ],
        list: [
          'See exactly which paths changed between two config versions',
          'Check what a deploy or migration actually altered in an API response',
          'Generate an RFC 6902 patch from two real documents instead of hand-writing ops',
          'Catch the empty-object-versus-populated-object case a naive flatten misses',
          'Compare payloads with credentials in them, on-device',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Either document over 2 MB is refused with its own inline notice and the character count — flattening and comparing that much in one tab would stall the page, so trim first. Both documents must parse: a failure names its side, as Invalid JSON — Document A followed by the parser\u2019s own message, and no diff runs until both parse.',
          'Arrays are diffed by index, not by identity, and that is the semantic limit to keep in mind: inserting an element at the front of a ten-item array reports as changes at every index plus an addition at the end, because every path shifted. The patch view states the consequence where the operations appear — index shifts can change what a sequence applies to — so a generated patch that touches arrays deserves a review before it is applied to real data.',
          'The eighty-character truncation applies to the on-screen list only; the downloads carry full values. If a changed row looks cut off, download the diff and read the values whole.',
          'Keys are matched by exact name — a renamed key reports as a removal plus an addition at the new name, which is the truthful description of what happened at the path level even when a human would call it a rename.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Both documents are flattened and compared in this tab — nothing is uploaded, and there is no upload code on the page. The two-paste workflow exists precisely because the documents compared are often the sensitive ones: configs with secrets, responses with real user rows. Here they never leave the machine that already has them.',
          'What persists is the output-view choice only, kept in this browser as sow-jsondiff-settings-v1. Neither document is ever stored; close the tab and both are gone from memory.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'JSON Pointer is the RFC 6901 path format the patch view emits: a slash-separated walk from the root, with escaping that matters in real data — a literal ~ in a key is written ~0 and a literal / is written ~1, which is why a key like a/b survives as a pointer. The readable list uses dot paths instead, because a.b[0].c is what people quote in reviews.',
          'RFC 6902 defines three operation kinds here — add, remove and replace — enough for every leaf-level difference between two documents. What it cannot express through this tool is an array move as a move: a reorder is emitted as the replaces its index shifts produce, which is the same caveat the patch view prints.',
          'The sign markers are deliberate redundancy: color carries the kind visually, the +, − and ~ glyphs carry it in monochrome, and the word — added, removed, changed — is present for screen readers, so no single channel is the only carrier of meaning.',
        ],
      },
    ],
  },
}
