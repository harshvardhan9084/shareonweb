// registry-fragments/data — the data category's catalog entries, merged
// from the Q2 build batches (A + B). SEO copy lives in seo.ts.

import type { AppDef } from '@/lib/registry'

// Registry fragment — Q2 data batch A (six on-device data-format tools).
// Merged into the registry by the batch reconciler: category 'data' lands in
// the AppCategory union in the same pass, so this file typechecks after the
// merge even though the literal is not yet in the union on its own branch.


// Registry fragment — Q2 data batch B (six on-device data tools).
// Merged into the registry by the batch reconciler: category 'data' lands in
// the AppCategory union in the same pass, so this file typechecks after the
// merge even though the literal is not yet in the union on its own branch.

export const DATA_APPS: AppDef[] = [
  {
    id: 'xml-format',
    name: 'XML Formatter',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Pretty-print, minify, or convert XML to JSON and back — live, in the tab.',
    description:
      'Paste XML and Format re-indents it with 2 or 4 spaces, Minify collapses it to one line, and XML to JSON turns it into objects with @_prefixed attribute keys; JSON to XML goes the other way and wraps an awkward root in a <root> element, saying so. Attributes, text nodes and comments survive the round trip through fast-xml-parser. Every parse and build runs entirely in this browser tab — nothing is uploaded.',
    icon: 'file-code',
    intents: [
      'xml formatter',
      'format xml online',
      'xml to json',
      'json to xml',
      'minify xml',
      'pretty print xml',
      'xml beautifier',
    ],
    features: [
      'Four modes: Format, Minify, XML to JSON, JSON to XML',
      'Attributes come back as @_name keys, comments as #comment',
      'Indent of 2 or 4 spaces, remembered next visit',
      'The parser\u2019s own errors are shown unchanged, positions included when given',
      'Element count runs to depth 10 and says so when it stops there',
      'Copy the result or download it as .xml or .json',
    ],
    howItWorks: [
      'Paste XML — or JSON, for the JSON to XML mode',
      'Pick a mode; the output appears live as you type',
      'Copy it or download it as .xml or .json',
    ],
    deviceNote:
      'Inputs over 2 MB are refused inline — this tab parses, it does not stream. JSON to XML wraps arrays, bare values and multi-key roots in a <root> element and states that in the output.',
  },
  {
    id: 'yaml-format',
    name: 'YAML Formatter',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Convert YAML to JSON or JSON to YAML, or re-format with your indent.',
    description:
      'Three modes: YAML to JSON, JSON to YAML, and Format, which parses and re-emits the document with your indent (2 or 4 spaces) and wraps long lines at 100 columns. Parse errors carry the exact line and column from the yaml library and are shown unchanged. All parsing and re-emitting runs entirely in this browser tab — nothing is uploaded.',
    icon: 'code',
    intents: [
      'yaml formatter',
      'yaml to json',
      'json to yaml',
      'format yaml online',
      'yaml validator',
      'yaml beautifier',
    ],
    features: [
      'YAML to JSON and JSON to YAML, both directions live',
      'Format re-emits with 2 or 4-space indent and 100-column wrapping',
      'Errors include the exact line and column, passed through unchanged',
      'Anchors, multi-line strings and flow style handled by the yaml library',
      'Node count in the stats line, capped at depth 10 and labelled so',
      'Copy the result or download it as .yaml or .json',
    ],
    howItWorks: [
      'Paste YAML or JSON',
      'Pick the mode; the output appears live as you type',
      'Copy or download the result',
    ],
    deviceNote:
      'Inputs over 2 MB are refused inline. Format is a parse-then-emit cycle, so comments in the pasted document are not preserved on re-emit — the yaml library does not round-trip them, and the output hint says so.',
  },
  {
    id: 'toml-format',
    name: 'TOML Converter',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'TOML to JSON and JSON to TOML, with dropped nulls counted out loud.',
    description:
      'Both directions run on smol-toml in this tab: paste TOML to get pretty JSON, or paste JSON to get a TOML document of [table] sections. TOML has no null, so nulls in the JSON are removed before conversion and the count is shown — including the note that a null dropped from an array shifts every element after it. Parse errors carry line and column, shown unchanged.',
    icon: 'file-text',
    intents: [
      'toml to json',
      'json to toml',
      'toml converter',
      'toml formatter',
      'parse toml online',
      'toml file to json',
    ],
    features: [
      'TOML to JSON with 2-space pretty printing',
      'JSON to TOML with nested tables written as [table] sections',
      'Nulls are dropped and counted — TOML has no null, and the tool says so',
      'The JSON root must be an object; arrays and bare values are refused honestly',
      'Errors carry line and column from the parser',
      'Copy the result or download it as .toml or .json',
    ],
    howItWorks: [
      'Paste TOML or JSON',
      'The converted document appears live as you type',
      'Copy or download it as .toml or .json',
    ],
    deviceNote:
      'Inputs over 2 MB are refused inline. Where a null inside an array is dropped, the elements after it shift positions — the note under the output says exactly that when it happens.',
  },
  {
    id: 'json-to-csv',
    name: 'JSON to CSV',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Turn an array of JSON objects into a correctly quoted CSV, live.',
    description:
      'Paste a JSON array of flat objects (a single object counts as one row) and get RFC 4180 CSV: fields are quoted when they contain the delimiter, a quote or a newline, and embedded quotes double. Nested objects flatten to dot paths, arrays join with " | ", and the column order is the first-seen key order across all rows. A real table preview shows the first ten rows from the same cells the CSV text uses. Everything parses in this browser tab — nothing is uploaded.',
    icon: 'file-spreadsheet',
    intents: [
      'json to csv',
      'convert json array to csv',
      'json to csv online',
      'flatten json to csv',
      'json array to spreadsheet',
      'export json as csv',
    ],
    features: [
      'Delimiter choice: comma, semicolon, tab or pipe',
      'Nested objects flatten to dot paths; arrays join with " | "',
      'RFC 4180 quoting — doubled quotes, quoted newlines, or quote every field',
      'Column order follows the first-seen keys across rows',
      'Header row toggle, remembered next visit',
      'First-ten-rows table preview beside the CSV text',
    ],
    howItWorks: [
      'Paste a JSON array of objects',
      'Pick the delimiter and toggles; the CSV appears live',
      'Copy it or download it as a .csv file',
    ],
    deviceNote:
      'Rows that are not objects are refused with the offending row indexes listed, not quietly stringified. Inputs over 2 MB are refused inline — trim the array and convert it in pieces.',
  },
  {
    id: 'csv-to-json',
    name: 'CSV to JSON',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Strict RFC 4180 parsing, honest line-and-column errors, NDJSON out.',
    description:
      'A strict RFC 4180 parser handles quoted fields, doubled quotes and newlines inside quotes, and it refuses malformed input with the exact line and column instead of guessing. The delimiter is auto-detected and shown (or pinned by hand), the first row can name the keys, and a type-inference toggle turns numbers, booleans and empty cells into real types — or leaves every cell a string. Output is a JSON array or NDJSON, with a first-ten-records preview. Parsing runs entirely in this browser tab.',
    icon: 'file-json',
    intents: [
      'csv to json',
      'convert csv to json online',
      'csv to ndjson',
      'csv parser',
      'csv to json array',
      'delimiter detector',
    ],
    features: [
      'Strict RFC 4180: quoted fields, "" escapes, embedded newlines, CRLF',
      'Delimiter auto-detection shown honestly, or pinned by hand',
      'Type inference toggle: numbers, booleans, null for empty cells',
      'Header row names the keys; without it keys become r1, r2, r3\u2026',
      'JSON array or NDJSON output, one object per line',
      'First-ten-records preview beside the full output',
    ],
    howItWorks: [
      'Paste your CSV',
      'Pick the delimiter, header and type-inference settings',
      'Copy or download the JSON',
    ],
    deviceNote:
      'Malformed quoting is an error naming the line and column, not a silent guess — messy files surface their problems instead of producing wrong data quietly. Inputs over 2 MB are refused inline.',
  },
  {
    id: 'delimiter-swap',
    name: 'Delimiter Swap',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Swap delimited text between comma, semicolon, tab, pipe and space.',
    description:
      'Paste delimited text and the detected delimiter, row count and column count are stated up front; pick a target delimiter and every row is re-emitted with fields re-quoted exactly when they contain the target delimiter, a quote or a newline. The header-row toggle shapes the preview table and the row counts. Parsers and quoting run entirely in this browser tab — nothing is uploaded.',
    icon: 'sheet',
    intents: [
      'change csv delimiter',
      'convert comma to tab separated',
      'delimiter converter',
      'swap delimited text',
      'tab separated to comma',
      'pipe delimited to csv',
    ],
    features: [
      'Target delimiter: comma, semicolon, tab, pipe or space',
      'RFC 4180 re-quoting — only when the field actually needs it',
      'Detection line names the delimiter, the rows and the columns',
      'Header-row toggle shapes the preview table and the counts',
      'Quoted fields, escaped quotes and embedded newlines parse correctly',
      'Download with the right extension: .csv, .tsv or .txt',
    ],
    howItWorks: [
      'Paste delimited text — the detection line appears',
      'Choose the target delimiter',
      'Copy the result or download it as .csv, .tsv or .txt',
    ],
    deviceNote:
      'The source delimiter is detected from the text and stated, never applied silently; malformed quoting is refused with its line and column. Inputs over 2 MB are refused inline — this tab parses, it does not stream.',
  },

  {
    id: 'json-schema',
    name: 'JSON Schema Tool',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Infer a draft-07 schema from a sample, or validate JSON against one.',
    description:
      'Paste a sample JSON document and get a draft-07 schema with inferred types, null unions, required fields and format guesses — labelled "inferred, review before use" because one sample can only guess. Flip to Validate to check an instance against a schema using the common draft-07 keywords, with each error carrying its JSON path and the keyword that failed. Both halves run in this tab: nothing is uploaded.',
    icon: 'braces',
    intents: [
      'json schema generator',
      'generate json schema from json',
      'json schema validator',
      'validate json against schema',
      'draft-07 schema',
      'json schema from example',
    ],
    features: [
      'Type inference with null unions when a field flips between value and null',
      'required lists fields that appear in every sampled array element',
      'Format guesses for ISO dates, emails, URIs and UUIDs, honestly labelled',
      'Validator covers the common draft-07 keywords — not the full spec',
      'Errors show the JSON path and keyword, with a live error count',
      'Depth cap of 8 is stated out loud when the inference stops early',
    ],
    howItWorks: [
      'Paste a sample JSON (Generate) or an instance and a schema (Validate)',
      'Read the inferred schema or the error list — both appear live',
      'Copy or download the schema or the validation report as JSON',
    ],
    deviceNote:
      'Inputs are capped at 2 MB so the inference walk cannot stall the tab. The validator supports the common draft-07 keywords only; anything outside that list is reported as "not checked" rather than silently ignored.',
  },
  {
    id: 'json-diff',
    name: 'JSON Diff',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Compare two JSON documents as a readable list or a JSON Patch.',
    description:
      'Both documents are flattened into path-to-value maps (dot paths with array indices) and diffed, so added, removed and changed leaves show up with truncated before and after values. The JSON Patch view emits RFC 6902 add, remove and replace operations with properly escaped JSON Pointers. Identical documents are told apart from almost-identical ones honestly, and everything is computed in this tab.',
    icon: 'diff',
    intents: [
      'json diff',
      'compare two json files',
      'json compare online',
      'json patch generator',
      'rfc 6902 diff',
      'difference between two json objects',
    ],
    features: [
      'Readable list with color-coded added, removed and changed rows',
      'JSON Patch (RFC 6902) view with ~0 / ~1 pointer escaping done right',
      'Dot paths with array indices: a.b[0].c',
      'Live counts of added, removed and changed paths',
      'Empty objects and arrays are compared too, not skipped',
      'Copy or download the diff or the patch as JSON',
    ],
    howItWorks: [
      'Paste the original JSON under A and the changed JSON under B',
      'Pick the readable list or the JSON Patch view',
      'Copy or download the result; identical documents are stated plainly',
    ],
    deviceNote:
      'Either document over 2 MB is refused with an inline notice. On arrays, index shifts can make a generated patch sequence apply differently than intended — the tool says so, so review patches before applying them.',
  },
  {
    id: 'sql-format',
    name: 'SQL Formatter',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Re-indent SQL live: six dialects, your indent, keyword casing.',
    description:
      'Paste a query and the sql-formatter library re-indents it about a quarter-second after you stop typing — standard SQL, PostgreSQL, MySQL, SQLite, MariaDB or BigQuery. Choose 2 spaces, 4 spaces or tabs, and whether keywords go UPPERCASE or stay as written. When the library cannot parse your input, its own error message (with position info) is shown unchanged. All formatting runs in this tab.',
    icon: 'database',
    intents: [
      'sql formatter',
      'format sql query online',
      'sql beautifier',
      'postgresql formatter',
      'mysql formatter',
      'indent sql query',
    ],
    features: [
      'Six dialects: standard SQL, PostgreSQL, MySQL, SQLite, MariaDB, BigQuery',
      'Indent with 2 spaces, 4 spaces or tabs',
      'Uppercase keywords toggle, or preserve the casing you wrote',
      'Live formatting with a 250 ms debounce while you type',
      'The library\u2019s own parse errors are shown as-is, honestly',
      'Copy the result or download it as a .sql file',
    ],
    howItWorks: [
      'Paste your SQL and pick a dialect',
      'The formatted query appears as you type, after a short debounce',
      'Copy it or download it as a .sql file',
    ],
    deviceNote:
      'Inputs over 2 MB are refused — split large scripts and format them in pieces. Formatting is whitespace and casing only; it never rewrites your query\u2019s meaning.',
  },
  {
    id: 'capture-groups',
    name: 'Capture Groups',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Every regex match\u2019s capture groups, laid out in one table.',
    description:
      'Give it a pattern and test text, and each match becomes a table row: position, the full match, every numbered group and every named group, so you can check at a glance what your regex actually captures. The i, m and s flags pass to the engine, g is always on, and the x free-spacing flag is emulated locally because JavaScript has no x flag. Matching runs in this tab and stops honestly at 5000 matches.',
    icon: 'regex',
    intents: [
      'regex capture groups',
      'extract regex groups online',
      'named capture groups tester',
      'regex groups table',
      'regex match extractor',
      'test regex groups on log lines',
    ],
    features: [
      'One row per match: index, position, full match, $1 onwards, named groups',
      'i, m and s flag checkboxes; g is fixed on and labelled as such',
      'x (free-spacing) emulated in-file and labelled as emulated',
      'Export the table as JSON or CSV, or copy the JSON',
      'Live match count with capture and named-group totals',
      'Invalid patterns show the engine\u2019s own error message',
    ],
    howItWorks: [
      'Paste or type a pattern (named groups become named columns)',
      'Paste the test text, or load the log-lines sample',
      'Read the table, then export it as JSON or CSV',
    ],
    deviceNote:
      'Test text over 200 KB is refused, and matching stops at 5000 matches with a note to refine the pattern — both limits keep the main thread responsive. The x flag is an honest emulation, not PCRE-exact.',
  },
  {
    id: 'markdown-table',
    name: 'Markdown Table Tool',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Markdown pipe tables to CSV, TSV, JSON or HTML — and back.',
    description:
      'The direction is auto-detected and stated: a pipe table (rows start and end with |, a --- separator row marks the header) exports as CSV, TSV, JSON or an HTML table; CSV or JSON in generates an aligned markdown table with pipes escaped, newlines folded to <br> and :--- colons per column. The preview comes from the same parsed rows the exports use. All parsing happens in this tab.',
    icon: 'table-2',
    intents: [
      'markdown table to csv',
      'csv to markdown table',
      'json to markdown table',
      'markdown table converter',
      'markdown table generator',
      'html table from markdown',
    ],
    features: [
      'Markdown in: export as CSV, TSV, JSON or an HTML table',
      'CSV and JSON in: an aligned pipe table is generated',
      'Pipes escaped as \\| and newlines folded to <br> in markdown output',
      'Per-column alignment colons: left, center, right — or none',
      'Trim-cells and header-row toggles for both directions',
      'Rendered table preview built from the same rows as the exports',
    ],
    howItWorks: [
      'Paste a markdown table, CSV or JSON array of objects',
      'The detected direction is shown; pick format or alignment options',
      'Copy or download the converted table',
    ],
    deviceNote:
      'Markdown detection needs rows that start and end with a pipe plus a --- separator row, and the input is capped at 2 MB. What cannot be detected is said plainly rather than guessed.',
  },
  {
    id: 'relational-data',
    name: 'Relational Data',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Seeded fake datasets with real foreign keys, as JSON, SQL or CSV.',
    description:
      'Type any seed text and it is hashed (FNV-1a) into a mulberry32 PRNG, so the same seed always yields the exact same customers, orders and line items — or departments, employees and projects. Foreign keys are real: every child row points at a parent generated here, and order totals match their line items. Export one relational JSON object, SQL with CREATE TABLEs and escaped INSERTs, or one CSV per table in a ZIP. Everything is generated in this tab.',
    icon: 'dices',
    intents: [
      'fake database data generator',
      'sample sql data with foreign keys',
      'seeded test data generator',
      'dummy relational data',
      'test dataset for database',
      'generate insert statements',
    ],
    features: [
      'Shop and org schemas, three linked tables each',
      'Deterministic: the same seed text always produces the same rows',
      'Real FK integrity, including order totals that match their line items',
      'Sliders for root rows (5\u2013200) and children per parent (1\u20135)',
      'Export as JSON, SQL (CREATE TABLEs + INSERTs) or a CSV per table',
      'First-five-rows preview per table, plus honest generation timing',
    ],
    howItWorks: [
      'Pick a dataset shape and type any seed text',
      'Set the two sliders; the tables regenerate deterministically',
      'Export JSON, SQL or a ZIP of per-table CSVs',
    ],
    deviceNote:
      'Totals beyond 20,000 rows are refused with a notice to dial the counts down. Emails are derived names at example.com — plausible shape, never a real address.',
  },
]
