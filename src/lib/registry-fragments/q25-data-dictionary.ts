import type { AppDef } from '@/lib/registry'

// Q25's fourth tool: the data dictionary studio. The round checked the full
// catalog before anything was written, and the write-down-what-each-field-
// means job came back unclaimed. The neighbors were checked and named: JSON
// Schema Tool validates machines against a schema, Schema Studio draws
// database tables, Markdown Table Tool shapes one table, SQL Playground runs
// queries — nothing wrote the human-side meaning of a dataset's fields, so
// the job was free and the tool moved in.

export const Q25_DATA_DICTIONARY_APPS: AppDef[] = [
  {
    id: 'data-dictionary',
    name: 'Data Dictionary Studio',
    category: 'data',
    status: 'live',
    kind: 'instant',
    icon: 'table-properties',
    tagline:
      'Write down what each field means \u2014 type, allowed values, meaning, notes \u2014 per dataset, with the unfinished ones counted honestly, and export Markdown, HTML or JSON.',
    description:
      'Data Dictionary Studio writes the human side of a dataset\u2019s fields, in one tab. The header carries the collection name (\u201Corders warehouse \u2014 the fields we actually have\u201D) and an optional owner line carried onto the exports. Up to twelve datasets \u2014 tables, collections, sheets; the tool says the word does not matter \u2014 each a free-text name and a one-line description. Up to forty fields per dataset, each with a name, a type from a fixed eight-item list (text, number, boolean, date, enum, id, url, other \u2014 constant dot colors shown beside the select and in every table), allowed values as free text (\u201Cdraft / paid / refunded\u201D, \u201C1\u20135\u201D, \u201CISO country code\u201D), a one-sentence meaning, and an optional note. The amber flags are counted, never blocked: duplicate field names within a dataset flag amber everywhere they appear; an empty meaning prints \u201Cmeaning not written\u201D in the editor, the preview, the HTML export and the Markdown cell; and a field left on \u201Cother\u201D with no allowed-values note lands in a loose-ends line. The live math counts from the data on every render: fields per dataset, total fields, fields without meaning, loose ends. Three exports come from the same store: the standalone HTML file with zero JavaScript (one section per dataset with the field table and the amber counts, a footer saying the file carries no script), the Markdown export \u2014 copy or download \u2014 with # collection, ## dataset \u2014 description and one pipe-safe table per dataset, and a JSON export/import of the whole dictionary through a validator that refuses a defective file by name (\u201Cimport refused: dataset 1 has no name\u201D), never applied half-way. Deleting a dataset takes its fields \u2014 two-step when fields exist \u2014 and the toast says how many went. The print path on A4 landscape keeps one dataset per page, because field tables need the width. Everything persists under kontivo-data-dictionary-v1 in this browser: no account, no sync. A sample \u2014 orders with six fields including one deliberately unfinished so the amber counts visibly differ, and customers with three complete ones \u2014 loads on first visit. The page says plainly what it is not: the dictionary says what fields mean; it does not validate data against them \u2014 that is JSON Schema Tool\u2019s job, and the page names it. The neighbors are named: JSON Schema Tool validates machines-side, Schema Studio draws database tables, Markdown Table Tool shapes one table, SQL Playground runs queries; nothing wrote what each field means for humans \u2014 this one does.',
    intents: [
      'data dictionary template free no signup',
      'database field documentation tool',
      'dataset column meanings markdown export',
      'data dictionary html export offline',
      'field type allowed values documentation',
      'table schema documentation for humans',
      'data dictionary builder no account',
    ],
    features: [
      'A header with the collection name and an optional owner line carried onto the exports',
      'Up to 12 datasets \u2014 tables, collections, sheets, the word does not matter \u2014 each a free-text name and a one-line description',
      'Up to 40 fields per dataset with a name, a type from a fixed eight-item list with constant dot colors, allowed values as free text, a one-sentence meaning and an optional note',
      'Amber flags, counted, never blocked: duplicate field names flag everywhere they appear, an empty meaning prints \u201Cmeaning not written\u201D, and a type on \u201Cother\u201D with no allowed values lands in a loose-ends line',
      'Live math counted from the data on every render: fields per dataset, total fields, fields without meaning, loose ends',
      'Three exports from one store: the zero-JavaScript HTML file with one section per dataset, the Markdown export \u2014 pipe-safe tables, copy or download \u2014 and JSON export/import that refuses a defective file by name, never applied half-way',
      'Deleting a dataset takes its fields, two-step when fields exist, and the toast says how many went; the print path on A4 landscape keeps one dataset per page',
      'Persists under kontivo-data-dictionary-v1 in this browser only, with a sample whose deliberately unfinished field makes the amber counts visibly differ; the page states plainly: it writes meanings down, it does not validate data \u2014 JSON Schema Tool\u2019s job, named on the page',
    ],
  },
]

export const Q25_DATA_DICTIONARY_SEO_TITLES: Record<string, string> = {
  'data-dictionary': 'Data Dictionary Studio \u2014 what each field means',
}

export const Q25_DATA_DICTIONARY_SEO_DESCRIPTIONS: Record<string, string> = {
  'data-dictionary':
    'Write down what each field means \u2014 type, allowed values, meaning \u2014 and export Markdown, HTML or JSON. Saves in this browser only.',
}
