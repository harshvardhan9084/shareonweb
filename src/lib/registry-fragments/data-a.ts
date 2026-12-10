// Registry fragment — Q2 data batch A (six on-device data-format tools).
// Merged into the registry by the batch reconciler: category 'data' lands in
// the AppCategory union in the same pass, so this file typechecks after the
// merge even though the literal is not yet in the union on its own branch.

import type { AppDef } from '@/lib/registry'

export const DATA_A_APPS: AppDef[] = [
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
]

export const DATA_A_SEO_TITLES: Record<string, string> = {
  'xml-format': 'XML Formatter — pretty-print, minify, XML to JSON',
  'yaml-format': 'YAML Formatter — YAML to JSON & JSON to YAML',
  'toml-format': 'TOML to JSON Converter — JSON to TOML Too',
  'json-to-csv': 'JSON to CSV Converter — Array of Objects to CSV',
  'csv-to-json': 'CSV to JSON Converter — RFC 4180, Type Inference',
  'delimiter-swap': 'Delimiter Converter — CSV, TSV, Pipe & Space',
}

export const DATA_A_SEO_DESCRIPTIONS: Record<string, string> = {
  'xml-format':
    'Format or minify XML, and convert XML to JSON or JSON to XML. Attribute keys, comments and errors with positions. Parsing runs in your browser tab.',
  'yaml-format':
    'Convert YAML to JSON or JSON to YAML, or re-format with your indent. Errors carry the exact line and column. Runs entirely in your browser tab.',
  'toml-format':
    'Convert TOML to JSON or JSON to TOML in your browser. TOML has no null, so dropped nulls are counted and reported. Errors carry line and column.',
  'json-to-csv':
    'Turn a JSON array of objects into RFC 4180 CSV: dot-path flattening, first-seen column order, and a real table preview. Runs in your browser tab.',
  'csv-to-json':
    'Convert CSV to JSON or NDJSON with a strict RFC 4180 parser — quoted fields, embedded newlines, honest line-and-column errors. Runs in your tab.',
  'delimiter-swap':
    'Swap delimited text between comma, semicolon, tab, pipe and space, with RFC 4180 re-quoting. Detection is shown honestly. Runs in your browser tab.',
}
