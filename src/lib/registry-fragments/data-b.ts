// Registry fragment — Q2 data batch B (six on-device data tools).
// Merged into the registry by the batch reconciler: category 'data' lands in
// the AppCategory union in the same pass, so this file typechecks after the
// merge even though the literal is not yet in the union on its own branch.

import type { AppDef } from '@/lib/registry'

export const DATA_B_APPS: AppDef[] = [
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

export const DATA_B_SEO_TITLES: Record<string, string> = {
  'json-schema': 'JSON Schema Generator & Validator',
  'json-diff': 'JSON Diff — Compare Two JSON Documents',
  'sql-format': 'SQL Formatter — Format Queries Online',
  'capture-groups': 'Regex Capture Groups Extractor & Table',
  'markdown-table': 'Markdown Table Converter — CSV, JSON, HTML',
  'relational-data': 'Sample Database Generator — Seeded Fake Data',
}

export const DATA_B_SEO_DESCRIPTIONS: Record<string, string> = {
  'json-schema':
    'Generate a draft-07 JSON schema from a pasted sample, or validate JSON against a schema with the common keywords. Errors carry paths. Runs in your browser tab.',
  'json-diff':
    'Compare two JSON documents as a readable added/removed/changed list or an RFC 6902 JSON Patch with escaped pointers. Parsed and diffed in your browser tab.',
  'sql-format':
    'Format SQL online in six dialects with your indent width and keyword casing. The library\u2019s own errors show unchanged. Formatting runs in your browser tab.',
  'capture-groups':
    'Turn regex matches into a table of capture groups: position, full match, numbered and named groups. Export JSON or CSV. Matching runs in your browser tab.',
  'markdown-table':
    'Convert markdown pipe tables to CSV, TSV, JSON or HTML, or generate an aligned markdown table from CSV and JSON. Parsing happens in your browser tab.',
  'relational-data':
    'Generate seeded fake datasets with real foreign keys \u2014 shop or org schemas \u2014 exported as JSON, SQL inserts, or one CSV per table. Runs in your browser tab.',
}
