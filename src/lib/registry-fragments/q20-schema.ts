import type { AppDef } from '@/lib/registry'

// Q20's third tool: the database designer. The dedup check against the full
// 274-tool catalog came back with the data shelf already owning three
// pieces of the SQL story — JSON Schema Tool validates payloads, SQL
// Playground runs queries, SQL Formatter tidies text — but nothing designs
// the database itself. This draws the tables before any of those touch them.

export const Q20_SCHEMA_APPS: AppDef[] = [
  {
    id: 'schema-studio',
    name: 'Schema Studio',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline:
      'Design a database on a draggable board: tables, columns, primary and foreign keys, then export the SQL and the diagram.',
    description:
      'Schema Studio designs the database before anything runs against it. Tables land on a draggable board with columns underneath: name, a type, primary key, not-null, auto-increment, unique, a default, and an optional foreign key pointed at another table\u2019s column by picker. The board is the model: drag a table and the position is the position, with no auto-layout pretending to know better, and foreign-key lines redraw as boxes move, drawn in SVG from the same geometry that positions the boxes. Three exports leave the tab: SQL create statements in a dialect choice (SQLite, PostgreSQL, MySQL) with the keys and constraints carried honestly, an SVG diagram that scales to any size, and the JSON model for backup or another tool. The identifiers are sanitized to what SQL accepts and the page says when it changed a name; the SQL is a starting point to verify against your engine, not a migration tool pretending to know your server. The schema persists under kontivo-schema-v1 in this browser: no account, no sync. The neighbors are named: JSON Schema Tool validates payloads, SQL Playground runs queries, SQL Formatter tidies text \u2014 this one draws the database those all assume.',
    icon: 'database',
    intents: [
      'database diagram tool online free',
      'ER diagram maker no signup',
      'sql schema designer browser',
      'create table diagram export sql',
      'database table relationship tool',
      'erd generator free',
      'visual database designer',
    ],
    features: [
      'Tables with columns on a draggable board: name, type, primary key, not-null, auto-increment, unique, default and a foreign-key picker pointed at another table\u2019s column',
      'Foreign-key lines redraw live in SVG from the same geometry that positions the boxes — drag a table and the drawing follows',
      'SQL export in SQLite, PostgreSQL or MySQL: create statements with primary keys, not-null, unique, defaults and foreign keys, identifiers sanitized with the changes named',
      'SVG diagram export that scales to any size, and a JSON model export for backup',
      'The layout is yours: no auto-layout step that silently rearranges your board; positions persist with the tables',
      'The schema persists under kontivo-schema-v1 in this browser only, with a two-step Clear everything',
      'A three-table sample schema (users, posts, comments) loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q20_SCHEMA_SEO_TITLES: Record<string, string> = {
  'schema-studio': 'Schema Studio — design database tables, export SQL and SVG',
}

export const Q20_SCHEMA_SEO_DESCRIPTIONS: Record<string, string> = {
  'schema-studio':
    'A draggable ER board: tables, columns, primary and foreign keys, live SVG relationship lines, and SQL create statements for SQLite, PostgreSQL or MySQL. No account; the schema saves in this browser.',
}
