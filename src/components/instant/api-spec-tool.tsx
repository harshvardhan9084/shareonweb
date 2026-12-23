'use client'

// API Spec Studio — design a REST API contract as OpenAPI 3.0.3 in this tab,
// before any code runs against it: the API meta, a list of paths, and up to
// five operations per path with parameters, a request-body example and
// responses. One renderer lays every endpoint out as a card — a method badge
// in its own color, the path, a parameter table, the examples as code blocks —
// and that renderer has three consumers: the live docs preview, the standalone
// HTML export and the print pages, so the docs you look at are the docs you
// get. Three exports leave the tab: the spec as YAML from a hand-rolled
// serializer (no yaml dependency), the same spec as JSON, and one
// documentation page with inline styles and zero JavaScript. Storage is this
// browser only, under one localStorage key; nothing uploads, nothing syncs,
// and nothing here sends a request — API Tester is the bench that fires
// traffic. The neighbors are named: JSON Schema Tool validates payloads,
// Schema Studio draws the database, curl-to-fetch translates commands —
// nobody designed the contract itself, so this one does.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Braces,
  Check,
  Copy,
  Download,
  FileCode2,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface ApiMeta {
  title: string
  version: string
  description: string
  baseUrl: string
}

/** One parameter: its name, where it lives, whether it is required, its type. */
interface ApiParam {
  id: string
  name: string
  location: ParamLocation
  required: boolean
  type: ParamType
}

/** One documented response: a three-digit status, a description and an
 *  optional example body kept exactly as written. */
interface ApiResponse {
  id: string
  status: string
  description: string
  example: string
}

/** One operation on a path: the method, an optional operationId, parameters,
 *  an optional JSON request body with its example, and the responses. */
interface ApiOperation {
  id: string
  method: HttpMethod
  operationId: string
  summary: string
  parameters: ApiParam[]
  hasBody: boolean
  bodyExample: string
  responses: ApiResponse[]
}

/** One path row: the path string (starts with '/') and its operations. */
interface ApiPath {
  id: string
  path: string
  summary: string
  operations: ApiOperation[]
}

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const
type HttpMethod = (typeof HTTP_METHODS)[number]

const PARAM_LOCATIONS = ['query', 'path', 'header'] as const
type ParamLocation = (typeof PARAM_LOCATIONS)[number]

const PARAM_TYPES = ['string', 'integer', 'number', 'boolean'] as const
type ParamType = (typeof PARAM_TYPES)[number]

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-api-spec-v1'
const MAX_PATHS = 40
const MAX_OPERATIONS = 5
const MAX_PARAMS = 10
const MAX_RESPONSES = 8
/** The example cap, request and response alike: a spec is a promise, not a
 *  data dump, and 4,000 characters is a lot of promise. */
const MAX_EXAMPLE = 4000
const MAX_DESC = 2000
const MAX_BASE_URL = 300

// The docs' fixed look: white ground, stone ink, one teal accent, sans for
// the prose and mono for everything that names machines. Not a theme panel
// on purpose — reference pages read, they are not decorated.
const API_TEXT = '#1c1917'
const API_MUTED = '#78716c'
const API_ACCENT = '#0f766e'
const SANS_STACK = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

// One color per method, on purpose and everywhere: the badge in the editor,
// the card in the docs, the contents list and the print page all agree.
const METHOD_COLORS: Record<HttpMethod, string> = {
  get: '#15803d',
  post: '#c2410c',
  put: '#7e22ce',
  patch: '#b45309',
  delete: '#be123c',
}

// Status pills color by class — the 4-versus-5 split is the fastest
// diagnosis there is, so the pills carry it.
const STATUS_COLORS: Record<string, string> = {
  '1': '#57534e',
  '2': '#15803d',
  '3': '#a16207',
  '4': '#b91c1c',
  '5': '#c2410c',
}

const PREVIEW_ROOT = 'api-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'api-print-root'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function newParam(): ApiParam {
  return { id: mkId(), name: '', location: 'query', required: false, type: 'string' }
}

function newResponse(): ApiResponse {
  return { id: mkId(), status: '', description: '', example: '' }
}

function newOperation(): ApiOperation {
  return { id: mkId(), method: 'get', operationId: '', summary: '', parameters: [], hasBody: false, bodyExample: '', responses: [] }
}

function newPath(): ApiPath {
  return { id: mkId(), path: '', summary: '', operations: [] }
}

/** The base URL is validated as https and flagged when it is not — carried
 *  as written either way, because a spec for localhost is still a spec. */
function isHttpsUrl(s: string): boolean {
  try {
    const u = new URL(s)
    return u.protocol === 'https:' && u.hostname.length > 0
  } catch {
    return false
  }
}

/** JSON validation for the example textareas: empty passes (nothing claimed),
 *  anything else must parse, and the parser's message is shown when it does
 *  not. The text is exported as written either way — the flag is honest, not
 *  a gate. */
function jsonCheck(text: string): { ok: boolean; error: string | null } {
  const t = text.trim()
  if (t === '') return { ok: true, error: null }
  try {
    JSON.parse(t) as unknown
    return { ok: true, error: null }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Not valid JSON' }
  }
}

function slugifyApi(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'api-spec'
  )
}

/** The pill class for a status code: colored by its class digit, gray when
 *  the row has no valid code yet. */
function statusPillClass(status: string): string {
  const c = status.trim().slice(0, 1)
  return STATUS_COLORS[c] !== undefined ? `api-s-${c}` : 'api-s-x'
}

function statusIsValid(status: string): boolean {
  return /^\d{3}$/.test(status.trim())
}

/** The description's paragraphs: split on blank lines, hard line breaks
 *  inside a paragraph become real breaks. Everything escaped. */
function apiParagraphHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p !== '')
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('\n')
}

// ---------- sample data ----------
// A two-path "Task Notes API" whose content doubles as the tool's own
// documentation: the GET on /tasks shows query parameters, the POST shows a
// header parameter and a request body, and /tasks/{id} shows a required path
// parameter used three ways. The shape is visible before a word is typed.

function sampleSpec(): { meta: ApiMeta; paths: ApiPath[] } {
  const meta: ApiMeta = {
    title: 'Task Notes API',
    version: '1.0.0',
    description:
      'A small contract for a task-notes service, and the working sample for this studio. Two paths carry five operations between them, and every example doubles as documentation: the GET on /tasks shows query parameters, the POST shows a header parameter and a request body, and /tasks/{id} shows a required path parameter used three ways.\n\nDesign the contract first. The code that satisfies it comes after, and can be checked against what you promised here.',
    baseUrl: 'https://api.example.com',
  }
  const idParam = (): ApiParam => ({ ...newParam(), name: 'id', location: 'path', required: true, type: 'string' })
  const notFound = (): ApiResponse => ({
    ...newResponse(),
    status: '404',
    description: 'No task carries that id',
    example: ['{', '  "error": "task not found"', '}'].join('\n'),
  })
  const paths: ApiPath[] = [
    {
      ...newPath(),
      path: '/tasks',
      summary: 'The tasks collection',
      operations: [
        {
          ...newOperation(),
          method: 'get',
          operationId: 'listTasks',
          summary: 'List tasks, newest first',
          parameters: [
            { ...newParam(), name: 'limit', location: 'query', required: false, type: 'integer' },
            { ...newParam(), name: 'status', location: 'query', required: false, type: 'string' },
          ],
          responses: [
            {
              ...newResponse(),
              status: '200',
              description: 'A page of tasks as JSON',
              example: [
                '[',
                '  { "id": "tsk_01", "title": "Design the contract before the code", "done": false },',
                '  { "id": "tsk_02", "title": "Check the code against the promise", "done": true }',
                ']',
              ].join('\n'),
            },
          ],
        },
        {
          ...newOperation(),
          method: 'post',
          operationId: 'createTask',
          summary: 'Create a task from a JSON body',
          parameters: [{ ...newParam(), name: 'Idempotency-Key', location: 'header', required: false, type: 'string' }],
          hasBody: true,
          bodyExample: ['{', '  "title": "Ship the contract, then the client",', '  "priority": 2,', '  "done": false', '}'].join('\n'),
          responses: [
            {
              ...newResponse(),
              status: '201',
              description: 'Created; the body is the new task',
              example: [
                '{',
                '  "id": "tsk_03",',
                '  "title": "Ship the contract, then the client",',
                '  "priority": 2,',
                '  "done": false',
                '}',
              ].join('\n'),
            },
            { ...newResponse(), status: '400', description: 'The body failed validation', example: ['{', '  "error": "title is required"', '}'].join('\n') },
          ],
        },
      ],
    },
    {
      ...newPath(),
      path: '/tasks/{id}',
      summary: 'One task, addressed by its id',
      operations: [
        {
          ...newOperation(),
          method: 'get',
          operationId: 'getTask',
          summary: 'Read one task',
          parameters: [idParam()],
          responses: [
            {
              ...newResponse(),
              status: '200',
              description: 'The task as JSON',
              example: ['{', '  "id": "tsk_01",', '  "title": "Design the contract before the code",', '  "done": false', '}'].join('\n'),
            },
            notFound(),
          ],
        },
        {
          ...newOperation(),
          method: 'patch',
          operationId: 'updateTask',
          summary: 'Update only the fields you send',
          parameters: [idParam()],
          hasBody: true,
          bodyExample: ['{', '  "done": true', '}'].join('\n'),
          responses: [
            {
              ...newResponse(),
              status: '200',
              description: 'The task after the update',
              example: ['{', '  "id": "tsk_01",', '  "title": "Design the contract before the code",', '  "done": true', '}'].join('\n'),
            },
            notFound(),
          ],
        },
        {
          ...newOperation(),
          method: 'delete',
          operationId: 'deleteTask',
          summary: 'Remove a task; the next read is a 404',
          parameters: [idParam()],
          responses: [{ ...newResponse(), status: '204', description: 'Gone, with nothing to say back' }, notFound()],
        },
      ],
    },
  ]
  return { meta, paths }
}

// ---------- the renderer: one renderer, every consumer ----------
// docsCss(), specHeaderMarkup(), contentsMarkup() and endpointCardHtml() are
// the single source for what these docs are. The live preview, the standalone
// export and the print pages all render their output, so nothing about a page
// is ever implemented twice and the editor cannot drift from the file.

function docsCss(root: string, prefix = ''): string {
  const methodCss = (Object.entries(METHOD_COLORS) as [HttpMethod, string][]).map(
    ([m, c]) => `${prefix}.api-m-${m}{background:${c}}`,
  )
  const statusCss = Object.entries(STATUS_COLORS).map(([c, col]) => `${prefix}.api-s-${c}{background:${col}}`)
  return [
    `${root}{margin:0;background:#ffffff;color:${API_TEXT};font-family:${SANS_STACK};line-height:1.6}`,
    `${prefix}.api-page{box-sizing:border-box;padding:2.4rem 1.6rem;background:#ffffff}`,
    `${prefix}.api-kicker{margin:0 0 .4rem;font-size:.7rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${API_ACCENT}}`,
    `${prefix}.api-title{margin:0;font-size:2rem;line-height:1.15;font-weight:700;letter-spacing:-.01em;overflow-wrap:anywhere}`,
    `${prefix}.api-meta-row{margin:.7rem 0 0;font-size:.85rem;color:${API_MUTED}}`,
    `${prefix}.api-meta-row code{font-family:${MONO_STACK};font-size:.8rem;color:${API_TEXT};background:#f5f5f4;border:1px solid #e7e5e4;border-radius:.35rem;padding:.1rem .35rem;overflow-wrap:anywhere}`,
    `${prefix}.api-warn{margin-left:.5rem;color:#b45309;font-size:.75rem}`,
    `${prefix}.api-desc{margin:.9rem 0 0;font-size:.92rem;color:${API_MUTED}}`,
    `${prefix}.api-desc p{margin:0 0 .6rem;overflow-wrap:anywhere}`,
    `${prefix}.api-counts{margin:.9rem 0 0;font-size:.75rem;color:${API_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.api-contents{margin:1.6rem 0 0;padding:1rem 1.1rem;border:1px solid #e7e5e4;border-radius:.8rem;background:#fafaf9}`,
    `${prefix}.api-contents-title{margin:0 0 .6rem;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${API_MUTED}}`,
    `${prefix}.api-toc{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.35rem}`,
    `${prefix}.api-toc-path{margin:.5rem 0 0;font-size:.82rem;font-weight:600;color:${API_TEXT};overflow-wrap:anywhere}`,
    `${prefix}.api-toc a{display:inline-flex;align-items:baseline;gap:.5rem;color:${API_TEXT};text-decoration:none;font-size:.85rem}`,
    `${prefix}.api-toc a:hover .api-toc-name{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.api-toc-m{font-family:${MONO_STACK};font-size:.62rem;font-weight:700;letter-spacing:.06em;border-radius:.3rem;padding:.08rem .3rem;color:#ffffff}`,
    `${prefix}.api-toc-name{overflow-wrap:anywhere;color:${API_MUTED}}`,
    `${prefix}.api-endpoint{margin:1.6rem 0 0;border:1px solid #e7e5e4;border-radius:.9rem;background:#ffffff;overflow:hidden}`,
    `${prefix}.api-ep-head{display:flex;align-items:center;gap:.6rem;padding:.7rem .9rem;background:#fafaf9;border-bottom:1px solid #f0efee}`,
    `${prefix}.api-method{font-family:${MONO_STACK};font-size:.66rem;font-weight:700;letter-spacing:.08em;border-radius:.35rem;padding:.2rem .45rem;color:#ffffff}`,
    `${prefix}.api-ep-path{font-family:${MONO_STACK};font-size:.9rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.api-ep-body{padding:.9rem}`,
    `${prefix}.api-ep-summary{margin:0 0 .2rem;font-size:.92rem;overflow-wrap:anywhere}`,
    `${prefix}.api-ep-oid{margin:0;font-family:${MONO_STACK};font-size:.72rem;color:${API_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.api-label{margin:.9rem 0 .45rem;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${API_MUTED}}`,
    `${prefix}.api-params{width:100%;border-collapse:collapse;font-size:.8rem}`,
    `${prefix}.api-params th{text-align:left;padding:.3rem .5rem;border-bottom:1px solid #e7e5e4;color:${API_MUTED};font-weight:600;font-size:.7rem;letter-spacing:.06em;text-transform:uppercase}`,
    `${prefix}.api-params td{padding:.35rem .5rem;border-bottom:1px solid #f0efee;vertical-align:top;overflow-wrap:anywhere}`,
    `${prefix}.api-params code{font-family:${MONO_STACK};font-size:.78rem;background:#f5f5f4;border-radius:.3rem;padding:.05rem .3rem}`,
    `${prefix}.api-req{color:#b91c1c;font-weight:600}`,
    `${prefix}.api-opt{color:${API_MUTED}}`,
    `${prefix}.api-pre{margin:.4rem 0 0;padding:.7rem .8rem;background:#1c1917;color:#e7e5e4;border-radius:.55rem;overflow-x:auto;font-family:${MONO_STACK};font-size:.76rem;line-height:1.5}`,
    `${prefix}.api-invalid{margin:.4rem 0 0;font-size:.72rem;color:#b45309}`,
    `${prefix}.api-note{margin:0;font-size:.8rem;color:${API_MUTED}}`,
    `${prefix}.api-resp{margin:.5rem 0 0;padding:.6rem .7rem;border:1px solid #e7e5e4;border-radius:.6rem}`,
    `${prefix}.api-resp-head{margin:0;display:flex;align-items:center;gap:.5rem;font-size:.85rem;overflow-wrap:anywhere}`,
    `${prefix}.api-status{font-family:${MONO_STACK};font-size:.66rem;font-weight:700;border-radius:.3rem;padding:.12rem .35rem;color:#ffffff}`,
    `${prefix}.api-s-x{background:#a8a29e}`,
    ...methodCss,
    ...statusCss,
    `${prefix}.api-foot{margin-top:2rem;padding-top:1rem;border-top:1px solid #e7e5e4;display:flex;justify-content:space-between;gap:1rem;font-size:.8rem;color:${API_MUTED}}`,
    `${prefix}.api-foot span{overflow-wrap:anywhere}`,
  ].join('\n')
}

/** The contract's front matter: kicker, title, version, base URL with the
 *  https flag, description paragraphs and the counts. */
function specHeaderMarkup(meta: ApiMeta, pathCount: number, opCount: number): string {
  const title = meta.title.trim() || 'Untitled API'
  const version = meta.version.trim() || '0.1.0'
  const desc = meta.description.trim()
  const baseUrl = meta.baseUrl.trim()
  const httpsOk = baseUrl === '' || isHttpsUrl(baseUrl)
  return [
    '<header class="api-header">',
    '<p class="api-kicker">OpenAPI 3.0.3 contract</p>',
    `<h1 class="api-title">${escapeHtml(title)}</h1>`,
    `<p class="api-meta-row">Version ${escapeHtml(version)}${
      baseUrl ? ` &middot; Base URL <code>${escapeHtml(baseUrl)}</code>` : ''
    }${httpsOk ? '' : ' <span class="api-warn">not https &mdash; carried as written, still flagged</span>'}</p>`,
    desc ? `<div class="api-desc">${apiParagraphHtml(desc)}</div>` : '',
    `<p class="api-counts">${pathCount} ${pathCount === 1 ? 'path' : 'paths'} &middot; ${opCount} ${
      opCount === 1 ? 'operation' : 'operations'
    }</p>`,
    '</header>',
  ].join('\n')
}

/** The contents list: every path, and under it one anchored line per
 *  operation — the same anchors the endpoint cards carry. */
function contentsMarkup(paths: ApiPath[]): string {
  const blocks = paths.map((p, pi) => {
    const label = p.path.trim() || '/'
    const pathLine = p.operations.length
      ? `<p class="api-toc-path"><a href="#api-ep-${pi}-0">${escapeHtml(label)}</a></p>`
      : `<p class="api-toc-path">${escapeHtml(label)} <span class="api-toc-name">(no operations)</span></p>`
    const opLines = p.operations
      .map(
        (op, oi) =>
          `<li><a href="#api-ep-${pi}-${oi}"><span class="api-toc-m api-m-${op.method}">${op.method.toUpperCase()}</span><span class="api-toc-name">${escapeHtml(
            op.summary.trim() || `${op.method.toUpperCase()} ${label}`,
          )}</span></a></li>`,
      )
      .join('\n')
    return [pathLine, opLines ? `<ul class="api-toc">${opLines}</ul>` : ''].join('\n')
  })
  return ['<nav class="api-contents" aria-label="Endpoint contents">', '<p class="api-contents-title">Endpoints</p>', blocks.join('\n'), '</nav>'].join('\n')
}

/** The markup for ONE endpoint card: method badge, path, summary,
 *  operationId, parameter table, request-body example and responses — every
 *  interpolated string escaped. */
function endpointCardHtml(p: ApiPath, pi: number, op: ApiOperation, oi: number): string {
  const label = p.path.trim() || '/'
  const oid = op.operationId.trim()
  const params = op.parameters.filter((pr) => pr.name.trim() !== '')
  const bodyCheck = jsonCheck(op.bodyExample)
  const parts: string[] = [
    `<section class="api-endpoint" id="api-ep-${pi}-${oi}">`,
    `<div class="api-ep-head"><span class="api-method api-m-${op.method}">${op.method.toUpperCase()}</span><code class="api-ep-path">${escapeHtml(label)}</code></div>`,
    '<div class="api-ep-body">',
  ]
  if (op.summary.trim()) parts.push(`<p class="api-ep-summary">${escapeHtml(op.summary.trim())}</p>`)
  if (oid) parts.push(`<p class="api-ep-oid">operationId: ${escapeHtml(oid)}</p>`)
  if (params.length) {
    parts.push('<p class="api-label">Parameters</p>')
    parts.push('<table class="api-params"><thead><tr><th>Name</th><th>In</th><th>Type</th><th>Required</th></tr></thead><tbody>')
    for (const pr of params) {
      parts.push(
        `<tr><td><code>${escapeHtml(pr.name.trim())}</code></td><td>${escapeHtml(pr.location)}</td><td>${escapeHtml(pr.type)}</td><td>${
          pr.required ? '<span class="api-req">required</span>' : '<span class="api-opt">optional</span>'
        }</td></tr>`,
      )
    }
    parts.push('</tbody></table>')
  }
  if (op.hasBody) {
    parts.push('<p class="api-label">Request body &middot; application/json</p>')
    if (op.bodyExample.trim() !== '') {
      parts.push(`<pre class="api-pre"><code>${escapeHtml(op.bodyExample)}</code></pre>`)
      if (!bodyCheck.ok) parts.push('<p class="api-invalid">This example is not valid JSON &mdash; it exports exactly as written.</p>')
    } else {
      parts.push('<p class="api-note">A JSON body is declared; no example written yet.</p>')
    }
  }
  if (op.responses.length) {
    parts.push('<p class="api-label">Responses</p>')
    for (const r of op.responses) {
      const status = r.status.trim()
      parts.push('<div class="api-resp">')
      parts.push(
        `<p class="api-resp-head"><span class="api-status ${statusPillClass(status)}">${escapeHtml(status || 'n?')}</span><span>${escapeHtml(
          r.description.trim() || 'Response',
        )}</span></p>`,
      )
      if (r.example.trim() !== '') {
        parts.push(`<pre class="api-pre"><code>${escapeHtml(r.example)}</code></pre>`)
        if (!jsonCheck(r.example).ok) parts.push('<p class="api-invalid">Not valid JSON &mdash; exported as written.</p>')
      }
      parts.push('</div>')
    }
  }
  parts.push('</div>', '</section>')
  return parts.join('\n')
}

// The standalone document: doctype, inline stylesheet, the contract's front
// matter, the contents, every endpoint card — and zero JavaScript, because a
// reference page's navigation is anchors, which is what anchors were for.
function buildDocsDocument(meta: ApiMeta, paths: ApiPath[]): string {
  const title = meta.title.trim() || 'Untitled API'
  const opCount = paths.reduce((n, p) => n + p.operations.length, 0)
  const inner = [
    specHeaderMarkup(meta, paths.length, opCount),
    paths.length ? contentsMarkup(paths) : '',
    ...paths.flatMap((p, pi) => p.operations.map((op, oi) => endpointCardHtml(p, pi, op, oi))),
  ]
    .filter((l) => l !== '')
    .join('\n')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)} — API reference</title>`,
    '<style>',
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.api-root{max-width:52rem;width:100%}',
    docsCss('.api-root', '.api-root '),
    '</style>',
    '</head>',
    '<body>',
    '<main class="api-root">',
    `<div class="api-page">${inner}</div>`,
    '<footer class="api-foot" style="margin-bottom:2.4rem"><span>Built with ShareOnWeb&#8217;s API Spec Studio</span><span>This file carries no JavaScript.</span></footer>',
    '</main>',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- the spec object: one builder, two serializers ----------

function operationToObject(op: ApiOperation): Record<string, unknown> {
  const node: Record<string, unknown> = {}
  const oid = op.operationId.trim()
  if (oid) node.operationId = oid
  const summary = op.summary.trim()
  if (summary) node.summary = summary
  const params = op.parameters.filter((p) => p.name.trim() !== '')
  if (params.length) {
    node.parameters = params.map((p) => ({ name: p.name.trim(), in: p.location, required: p.required, schema: { type: p.type } }))
  }
  if (op.hasBody) {
    node.requestBody = { content: { 'application/json': op.bodyExample.trim() !== '' ? { example: op.bodyExample } : {} } }
  }
  const responses: Record<string, unknown> = {}
  for (const r of op.responses) {
    const status = r.status.trim()
    // A row without a valid three-digit code is skipped by the exports and
    // flagged in the editor — never silently rewritten into a fake code.
    if (!statusIsValid(status)) continue
    const entry: Record<string, unknown> = { description: r.description.trim() || 'Response' }
    if (r.example.trim() !== '') entry.content = { 'application/json': { example: r.example } }
    responses[status] = entry
  }
  if (Object.keys(responses).length) node.responses = responses
  return node
}

/** The whole contract as one plain object, keys in the order a reader
 *  expects. Rows that share a path string merge into one node — the editor
 *  warns when that is about to happen. */
function buildSpecObject(meta: ApiMeta, paths: ApiPath[]): Record<string, unknown> {
  const info: Record<string, unknown> = { title: meta.title.trim() || 'Untitled API', version: meta.version.trim() || '0.1.0' }
  const desc = meta.description.trim()
  if (desc) info.description = desc
  const spec: Record<string, unknown> = { openapi: '3.0.3', info }
  const baseUrl = meta.baseUrl.trim()
  if (baseUrl) spec.servers = [{ url: baseUrl }]
  const pathNodes: Record<string, Record<string, unknown>> = {}
  for (const p of paths) {
    const key = p.path.trim() || '/'
    const node: Record<string, unknown> = pathNodes[key] ?? {}
    if (p.summary.trim() && node.summary === undefined) node.summary = p.summary.trim()
    for (const op of p.operations) node[op.method] = operationToObject(op)
    pathNodes[key] = node
  }
  spec.paths = pathNodes
  return spec
}

// ---------- hand-rolled YAML ----------
// No yaml dependency: a small serializer that knows exactly the shapes this
// tool emits. Strings are quoted whenever plain style could change their
// meaning; multi-line strings become literal block scalars so the examples
// keep their formatting.

function yamlEscapeDouble(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

/** Plain style only when it cannot be misread: no leading/trailing space, no
 *  special openers, no ": " or " #", not a boolean/null/number look-alike,
 *  and no flow indicators anywhere (keys like /tasks/{id} get quoted). */
function yamlPlainSafe(s: string): boolean {
  if (s === '') return false
  if (s.trim() !== s) return false
  if (/[\n\r\t]/.test(s)) return false
  if (/^(?:[\]}>]|&|\*|!|\||>|'|\"|%|@|`|-|\?|:|,)/.test(s)) return false
  if (s.includes(': ') || s.endsWith(':') || s.includes(' #')) return false
  if (/[\[\]{},]/.test(s)) return false
  if (/^(?:true|false|null|yes|no|on|off|~)$/i.test(s)) return false
  if (/^-?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return false
  if (/^0[xob][\da-fA-F]+/.test(s)) return false
  return true
}

function yamlInline(s: string): string {
  return yamlPlainSafe(s) ? s : `"${yamlEscapeDouble(s)}"`
}

/** A literal block scalar, strip-chomped, every line indented under the
 *  key — the user's example formatting survives the trip. */
function yamlBlockScalar(s: string, indent: number): string {
  const lines = s.replace(/\r/g, '').split('\n')
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
  if (lines.length === 0) return '""'
  const pad = ' '.repeat(indent + 2)
  return `|-\n${lines.map((l) => (l === '' ? '' : pad + l)).join('\n')}`
}

function isYamlScalar(v: unknown): boolean {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined
}

function yamlScalarValue(v: unknown): string {
  if (typeof v === 'string') return yamlInline(v)
  if (v === null || v === undefined) return 'null'
  return String(v)
}

const YAML_EMPTY = ['{}', '[]', 'null', '""']

/** One nesting level per call; returns lines whose first element may itself
 *  carry a block scalar's embedded newlines. */
function toYamlLines(v: unknown, indent: number): string[] {
  if (typeof v === 'string' && v.includes('\n')) return [yamlBlockScalar(v, indent)]
  if (isYamlScalar(v)) return [yamlScalarValue(v)]
  const pad = ' '.repeat(indent)
  if (Array.isArray(v)) {
    if (v.length === 0) return ['[]']
    const out: string[] = []
    for (const item of v) {
      if (typeof item === 'string' && item.includes('\n')) {
        out.push(`${pad}- ${yamlBlockScalar(item, indent + 2)}`)
      } else if (isYamlScalar(item)) {
        out.push(`${pad}- ${yamlScalarValue(item)}`)
      } else {
        const lines = toYamlLines(item, indent + 2)
        if (lines.length === 1 && YAML_EMPTY.includes(lines[0])) {
          out.push(`${pad}- ${lines[0]}`)
        } else {
          // The item's first key sits right after "- ", so its own pad must be
          // stripped whole — a two-char strip would leave stray spaces when the
          // item nests deeper (a first key with a block scalar keeps its
          // embedded lines untouched, which is exactly the alignment wanted).
          const lead = ' '.repeat(indent + 2)
          const first = lines[0].startsWith(lead) ? lines[0].slice(lead.length) : lines[0]
          out.push(`${pad}- ${first}`)
          out.push(...lines.slice(1))
        }
      }
    }
    return out
  }
  const entries = Object.entries(v as Record<string, unknown>)
  if (entries.length === 0) return ['{}']
  const out: string[] = []
  for (const [k, val] of entries) {
    const key = yamlPlainSafe(k) ? k : `"${yamlEscapeDouble(k)}"`
    if (typeof val === 'string' && val.includes('\n')) {
      out.push(`${pad}${key}: ${yamlBlockScalar(val, indent)}`)
    } else if (isYamlScalar(val)) {
      out.push(`${pad}${key}: ${yamlScalarValue(val)}`)
    } else {
      const lines = toYamlLines(val, indent + 2)
      if (lines.length === 1 && (lines[0] === '{}' || lines[0] === '[]')) {
        out.push(`${pad}${key}: ${lines[0]}`)
      } else {
        out.push(`${pad}${key}:`)
        out.push(...lines)
      }
    }
  }
  return out
}

function specToYaml(meta: ApiMeta, paths: ApiPath[]): string {
  const header = '# OpenAPI 3.0.3 — designed in ShareOnWeb\u2019s API Spec Studio\n'
  return `${header}${toYamlLines(buildSpecObject(meta, paths), 0).join('\n')}\n`
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): { meta: ApiMeta; paths: ApiPath[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')
    const paramFrom = (r: Record<string, unknown>): ApiParam => ({
      id: str(r.id, 64) || mkId(),
      name: str(r.name, 120),
      location: (PARAM_LOCATIONS as readonly string[]).includes(r.location as string) ? (r.location as ParamLocation) : 'query',
      required: r.required === true,
      type: (PARAM_TYPES as readonly string[]).includes(r.type as string) ? (r.type as ParamType) : 'string',
    })
    const responseFrom = (r: Record<string, unknown>): ApiResponse => {
      const status = str(r.status, 8)
      return { id: str(r.id, 64) || mkId(), status: statusIsValid(status) ? status.trim() : '', description: str(r.description, 200), example: str(r.example, MAX_EXAMPLE) }
    }
    const opFrom = (r: Record<string, unknown>): ApiOperation => ({
      id: str(r.id, 64) || mkId(),
      method: (HTTP_METHODS as readonly string[]).includes(r.method as string) ? (r.method as HttpMethod) : 'get',
      operationId: str(r.operationId, 120),
      summary: str(r.summary, 200),
      parameters: Array.isArray(r.parameters) ? (r.parameters as unknown[]).filter(isObj).slice(0, MAX_PARAMS).map(paramFrom) : [],
      hasBody: r.hasBody === true,
      bodyExample: str(r.bodyExample, MAX_EXAMPLE),
      responses: Array.isArray(r.responses) ? (r.responses as unknown[]).filter(isObj).slice(0, MAX_RESPONSES).map(responseFrom) : [],
    })
    if (!Array.isArray(e.paths)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const paths: ApiPath[] = (e.paths as unknown[])
      .filter(isObj)
      .slice(0, MAX_PATHS)
      .map((r) => ({
        id: str(r.id, 64) || mkId(),
        path: str(r.path, 200),
        summary: str(r.summary, 200),
        operations: Array.isArray(r.operations) ? (r.operations as unknown[]).filter(isObj).slice(0, MAX_OPERATIONS).map(opFrom) : [],
      }))
    return {
      meta: { title: str(m.title, 160), version: str(m.version, 40), description: str(m.description, MAX_DESC), baseUrl: str(m.baseUrl, MAX_BASE_URL) },
      paths,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  docsCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}`,
  `${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the contract page,
// the contents and one endpoint per page.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.api-print-page{page-break-after:always}',
  '.api-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  docsCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the tool ----------

export function ApiSpecTool() {
  // Defaults on both server and client for the first render; the stored spec
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<ApiMeta>({ title: '', version: '1.0.0', description: '', baseUrl: '' })
  const [paths, setPaths] = useState<ApiPath[]>([])
  const [selectedPathId, setSelectedPathId] = useState<string | null>(null)
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty spec.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, paths }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, paths, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a spec is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.paths.length > 0) {
        setMeta(stored.meta)
        setPaths(stored.paths)
        setSelectedPathId(stored.paths[0]?.id ?? null)
        setSelectedOpId(stored.paths[0]?.operations[0]?.id ?? null)
      } else {
        const sample = sampleSpec()
        setMeta(sample.meta)
        setPaths(sample.paths)
        setSelectedPathId(sample.paths[0]?.id ?? null)
        setSelectedOpId(sample.paths[0]?.operations[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const selectedIdx = paths.findIndex((p) => p.id === selectedPathId)
  const selectedPath = selectedIdx >= 0 ? (paths[selectedIdx] ?? null) : null
  const selectedOp = selectedPath?.operations.find((o) => o.id === selectedOpId) ?? null

  const updateMeta = (patch: Partial<ApiMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updatePath = (id: string, patch: Partial<Omit<ApiPath, 'id'>>) =>
    setPaths((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const updateOperation = (pathId: string, opId: string, patch: Partial<Omit<ApiOperation, 'id'>>) =>
    setPaths((cur) =>
      cur.map((p) => (p.id === pathId ? { ...p, operations: p.operations.map((o) => (o.id === opId ? { ...o, ...patch } : o)) } : p)),
    )
  const updateParam = (pathId: string, opId: string, paramId: string, patch: Partial<Omit<ApiParam, 'id'>>) =>
    setPaths((cur) =>
      cur.map((p) =>
        p.id === pathId
          ? { ...p, operations: p.operations.map((o) => (o.id === opId ? { ...o, parameters: o.parameters.map((pr) => (pr.id === paramId ? { ...pr, ...patch } : pr)) } : o)) }
          : p,
      ),
    )
  const updateResponse = (pathId: string, opId: string, respId: string, patch: Partial<Omit<ApiResponse, 'id'>>) =>
    setPaths((cur) =>
      cur.map((p) =>
        p.id === pathId
          ? { ...p, operations: p.operations.map((o) => (o.id === opId ? { ...o, responses: o.responses.map((r) => (r.id === respId ? { ...r, ...patch } : r)) } : o)) }
          : p,
      ),
    )

  const movePath = (id: string, dir: -1 | 1) => {
    setPaths((cur) => {
      const idx = cur.findIndex((p) => p.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addPath = () => {
    if (paths.length >= MAX_PATHS) return
    const p = newPath()
    setPaths((cur) => [...cur, p])
    setSelectedPathId(p.id)
    setSelectedOpId(null)
  }

  const removePath = (id: string) => {
    const idx = paths.findIndex((p) => p.id === id)
    if (idx < 0) return
    const next = paths.filter((p) => p.id !== id)
    setPaths(next)
    const np = next[Math.min(idx, next.length - 1)] ?? null
    setSelectedPathId(np?.id ?? null)
    setSelectedOpId(np?.operations[0]?.id ?? null)
  }

  const addOperation = (pathId: string) => {
    const target = paths.find((p) => p.id === pathId)
    if (!target || target.operations.length >= MAX_OPERATIONS) return
    const op = newOperation()
    setPaths((cur) => cur.map((p) => (p.id === pathId ? { ...p, operations: [...p.operations, op] } : p)))
    setSelectedPathId(pathId)
    setSelectedOpId(op.id)
  }

  const removeOperation = (pathId: string, opId: string) => {
    setPaths((cur) => cur.map((p) => (p.id === pathId ? { ...p, operations: p.operations.filter((o) => o.id !== opId) } : p)))
    if (selectedOpId === opId) setSelectedOpId(null)
  }

  const addParam = (pathId: string, opId: string) => {
    const op = selectedPath?.operations.find((o) => o.id === opId)
    if (!op || op.parameters.length >= MAX_PARAMS) return
    updateOperation(pathId, opId, { parameters: [...op.parameters, newParam()] })
  }

  const removeParam = (pathId: string, opId: string, paramId: string) => {
    const op = selectedPath?.operations.find((o) => o.id === opId)
    if (!op) return
    updateOperation(pathId, opId, { parameters: op.parameters.filter((pr) => pr.id !== paramId) })
  }

  const addResponse = (pathId: string, opId: string) => {
    const op = selectedPath?.operations.find((o) => o.id === opId)
    if (!op || op.responses.length >= MAX_RESPONSES) return
    updateOperation(pathId, opId, { responses: [...op.responses, newResponse()] })
  }

  const removeResponse = (pathId: string, opId: string, respId: string) => {
    const op = selectedPath?.operations.find((o) => o.id === opId)
    if (!op) return
    updateOperation(pathId, opId, { responses: op.responses.filter((r) => r.id !== respId) })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', version: '1.0.0', description: '', baseUrl: '' })
    setPaths([])
    setSelectedPathId(null)
    setSelectedOpId(null)
  }

  const loadSample = () => {
    const sample = sampleSpec()
    setMeta(sample.meta)
    setPaths(sample.paths)
    setSelectedPathId(sample.paths[0]?.id ?? null)
    setSelectedOpId(sample.paths[0]?.operations[0]?.id ?? null)
  }

  // One renderer, three consumers: the preview injects the same header,
  // contents and endpoint-card markup the export writes and the print pages
  // lay out, so the docs you look at are the docs you get.
  const totalOps = paths.reduce((n, p) => n + p.operations.length, 0)
  const hasSpec = paths.length > 0
  const atPathCap = paths.length >= MAX_PATHS
  const opAtCap = selectedPath ? selectedPath.operations.length >= MAX_OPERATIONS : false
  const paramAtCap = selectedOp ? selectedOp.parameters.length >= MAX_PARAMS : false
  const respAtCap = selectedOp ? selectedOp.responses.length >= MAX_RESPONSES : false
  const selectedPathIsDupe = useMemo(() => {
    if (!selectedPath) return false
    const key = selectedPath.path.trim() || '/'
    return paths.filter((p) => (p.path.trim() || '/') === key).length > 1
  }, [paths, selectedPath])
  const selectedPathNeedsSlash =
    selectedPath !== null && selectedPath.path.trim() !== '' && !selectedPath.path.startsWith('/')
  const bodyCheck = selectedOp ? jsonCheck(selectedOp.bodyExample) : null

  const docsInner = useMemo(
    () =>
      [
        specHeaderMarkup(meta, paths.length, totalOps),
        paths.length ? contentsMarkup(paths) : '',
        ...paths.flatMap((p, pi) => p.operations.map((op, oi) => endpointCardHtml(p, pi, op, oi))),
      ].join('\n'),
    [meta, paths, totalOps],
  )
  const previewMarkup = useMemo(() => (hasSpec ? `<div class="api-page">${docsInner}</div>` : ''), [hasSpec, docsInner])
  const yamlText = useMemo(() => (hasSpec ? specToYaml(meta, paths) : ''), [hasSpec, meta, paths])
  const jsonText = useMemo(() => (hasSpec ? `${JSON.stringify(buildSpecObject(meta, paths), null, 2)}\n` : ''), [hasSpec, meta, paths])
  const docsHtml = useMemo(() => (hasSpec ? buildDocsDocument(meta, paths) : ''), [hasSpec, meta, paths])

  const downloadFile = (text: string, ext: string, mime: string) => {
    try {
      downloadBlob(new Blob([text], { type: mime }), `${slugifyApi(meta.title)}${ext}`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }
  const downloadYaml = () => hasSpec && downloadFile(yamlText, '.yaml', 'text/yaml;charset=utf-8')
  const downloadJson = () => hasSpec && downloadFile(jsonText, '.json', 'application/json;charset=utf-8')
  const downloadDocs = () => hasSpec && downloadFile(docsHtml, '.html', 'text/html;charset=utf-8')

  const copyYaml = async () => {
    if (!hasSpec) return
    const ok = await copyWithFeedback(yamlText)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            <FileCode2 className="size-4" aria-hidden="true" /> Load the sample spec
          </Button>
          {hasSpec && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {paths.length} {paths.length === 1 ? 'path' : 'paths'} &middot; {totalOps} {totalOps === 1 ? 'operation' : 'operations'}
            </p>
          )}
        </div>
        {hasSpec && (
          <TwoStepClear
            question="Delete every path and the stored spec from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="api-spec-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Clear everything
              </>
            }
          />
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="api-spec-meta">
            <p className="text-xs font-medium text-muted-foreground">The API</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="api-f-title">Title</Label>
                <Input
                  id="api-f-title" value={meta.title} placeholder="Task Notes API" maxLength={160} className="mt-1.5"
                  onChange={(e) => updateMeta({ title: e.target.value.slice(0, 160) })}
                />
              </div>
              <div>
                <Label htmlFor="api-f-version">Version</Label>
                <Input
                  id="api-f-version" value={meta.version} placeholder="1.0.0" maxLength={40} className="mt-1.5 font-mono"
                  onChange={(e) => updateMeta({ version: e.target.value.slice(0, 40) })}
                />
              </div>
            </div>
            <div className="mt-3">
              <Label htmlFor="api-f-base">Base URL</Label>
              <Input
                id="api-f-base" value={meta.baseUrl} placeholder="https://api.example.com" inputMode="url" maxLength={MAX_BASE_URL}
                className="mt-1.5 font-mono"
                onChange={(e) => updateMeta({ baseUrl: e.target.value.slice(0, MAX_BASE_URL) })}
              />
              {meta.baseUrl.trim() !== '' && !isHttpsUrl(meta.baseUrl) && (
                <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                  The base URL should start with https:// — it is carried into the spec as written, but this flag stays until it is.
                </p>
              )}
            </div>
            <div className="mt-3">
              <Label htmlFor="api-f-desc">Description</Label>
              <Textarea
                id="api-f-desc" value={meta.description} rows={3}
                placeholder="What this API is for. A blank line starts a new paragraph." className="mt-1.5"
                onChange={(e) => updateMeta({ description: e.target.value.slice(0, MAX_DESC) })}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="api-spec-path-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The paths</p>
              <p className="text-xs tabular-nums text-muted-foreground">{paths.length} of {MAX_PATHS}</p>
            </div>
            {hasSpec ? (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {paths.map((p, i) => {
                  const selected = p.id === selectedPathId
                  return (
                    <div
                      key={p.id}
                      className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}
                    >
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPathId(p.id)
                            setSelectedOpId(p.operations[0]?.id ?? null)
                          }}
                          aria-current={selected ? 'true' : undefined}
                          aria-label={`Go to path ${i + 1}: ${p.path.trim() || '/'}`}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="block truncate font-mono text-sm">{p.path.trim() || '/'}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {p.operations.length} {p.operations.length === 1 ? 'operation' : 'operations'}
                            {p.summary.trim() ? ` — ${p.summary.trim()}` : ''}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button" variant="ghost" size="icon" className="size-7 text-muted-foreground"
                            aria-label={`Move path ${i + 1} up`} disabled={i === 0} onClick={() => movePath(p.id, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button" variant="ghost" size="icon" className="size-7 text-muted-foreground"
                            aria-label={`Move path ${i + 1} down`} disabled={i === paths.length - 1} onClick={() => movePath(p.id, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground"
                            aria-label={`Delete path ${i + 1}`} onClick={() => removePath(p.id)}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No paths yet. Add one below, or load the sample spec to see the shape.</p>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addPath} disabled={atPathCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a path
              </Button>
            </div>
            {atPathCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_PATHS} paths is the cap; an API that wide wants its own gateway page anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_PATHS} paths, reordered and deleted in the list. The selected path and its operations edit below.
              </p>
            )}
          </div>

          {selectedPath && (
            <div className="rounded-xl border bg-card p-4" data-testid="api-spec-path-editor">
              <p className="text-xs font-medium text-muted-foreground">
                Path {selectedIdx + 1} of {paths.length}
              </p>
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="api-f-path">Path</Label>
                  <Input
                    id="api-f-path" value={selectedPath.path} placeholder="/tasks" maxLength={200} className="mt-1.5 font-mono"
                    onChange={(e) => updatePath(selectedPath.id, { path: e.target.value.slice(0, 200) })}
                  />
                  {selectedPathNeedsSlash && (
                    <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                      OpenAPI paths start with a slash — the exports carry it as written, but the flag stays until it does.
                    </p>
                  )}
                  {selectedPathIsDupe && (
                    <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                      Another row uses this same path string; the exports merge rows that share a path.
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="api-f-psum">Summary</Label>
                  <Input
                    id="api-f-psum" value={selectedPath.summary} placeholder="What lives at this path" maxLength={200} className="mt-1.5"
                    onChange={(e) => updatePath(selectedPath.id, { summary: e.target.value.slice(0, 200) })}
                  />
                </div>
              </div>

              <div className="mt-4 border-t pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Operations</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{selectedPath.operations.length} of {MAX_OPERATIONS}</p>
                </div>
                {selectedPath.operations.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedPath.operations.map((o, oi) => {
                      const sel = o.id === selectedOpId
                      return (
                        <div
                          key={o.id}
                          className={cn('flex items-center gap-1 rounded-lg border px-2 py-1', sel ? 'border-primary/60 bg-primary/5' : 'bg-background')}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedOpId(o.id)}
                            aria-pressed={sel}
                            aria-label={`Edit the ${o.method.toUpperCase()} operation${o.summary.trim() ? `: ${o.summary.trim()}` : ''}`}
                            className="flex max-w-56 items-center gap-1.5 text-left"
                          >
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                              style={{ backgroundColor: METHOD_COLORS[o.method] }}
                            >
                              {o.method.toUpperCase()}
                            </span>
                            <span className="truncate text-xs">{o.summary.trim() || `${o.method.toUpperCase()} ${oi + 1}`}</span>
                          </button>
                          <Button
                            type="button" variant="ghost" size="icon" className="size-6 shrink-0 text-muted-foreground"
                            aria-label={`Delete the ${o.method.toUpperCase()} operation`} onClick={() => removeOperation(selectedPath.id, o.id)}
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">No operations yet. A path without operations exports as an empty node.</p>
                )}
                <div className="mt-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => addOperation(selectedPath.id)} disabled={opAtCap}>
                    <Plus className="size-4" aria-hidden="true" /> Add an operation
                  </Button>
                </div>
                {opAtCap && (
                  <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                    {MAX_OPERATIONS} operations per path is the cap — the everyday verbs, once each, is already a lot of promise.
                  </p>
                )}
              </div>
            </div>
          )}

          {selectedPath && selectedOp && (
            <div className="rounded-xl border bg-card p-4" data-testid="api-spec-op-editor">
              <p className="text-xs font-medium text-muted-foreground">
                Operation editor — {selectedOp.method.toUpperCase()} on {selectedPath.path.trim() || '/'}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="api-f-method">Method</Label>
                  <select
                    id="api-f-method" value={selectedOp.method} aria-label="The HTTP method of this operation"
                    className="mt-1.5 h-10 w-full rounded-md border bg-background px-2 font-mono text-sm"
                    onChange={(e) => updateOperation(selectedPath.id, selectedOp.id, { method: e.target.value as HttpMethod })}
                  >
                    {HTTP_METHODS.map((m) => (
                      <option key={m} value={m}>{m.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="api-f-oid">operationId (optional)</Label>
                  <Input
                    id="api-f-oid" value={selectedOp.operationId} placeholder="listTasks" maxLength={120} className="mt-1.5 font-mono"
                    onChange={(e) => updateOperation(selectedPath.id, selectedOp.id, { operationId: e.target.value.slice(0, 120) })}
                  />
                </div>
              </div>
              <div className="mt-3">
                <Label htmlFor="api-f-osum">Summary</Label>
                <Input
                  id="api-f-osum" value={selectedOp.summary} placeholder="What this operation does" maxLength={200} className="mt-1.5"
                  onChange={(e) => updateOperation(selectedPath.id, selectedOp.id, { summary: e.target.value.slice(0, 200) })}
                />
              </div>

              <div className="mt-4 border-t pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Parameters</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{selectedOp.parameters.length} of {MAX_PARAMS}</p>
                </div>
                {selectedOp.parameters.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {selectedOp.parameters.map((pr) => (
                      <div key={pr.id} className="flex flex-wrap items-center gap-2 rounded-lg border bg-background p-2">
                        <Input
                          value={pr.name} placeholder="name" aria-label="Parameter name" maxLength={120}
                          className="h-9 min-w-36 flex-1 font-mono"
                          onChange={(e) => updateParam(selectedPath.id, selectedOp.id, pr.id, { name: e.target.value.slice(0, 120) })}
                        />
                        <select
                          value={pr.location} aria-label={`Where ${pr.name.trim() || 'this parameter'} lives`}
                          className="h-9 w-28 rounded-md border bg-background px-2 text-sm"
                          onChange={(e) => updateParam(selectedPath.id, selectedOp.id, pr.id, { location: e.target.value as ParamLocation })}
                        >
                          {PARAM_LOCATIONS.map((l) => (
                            <option key={l} value={l}>{l}</option>
                          ))}
                        </select>
                        <select
                          value={pr.type} aria-label={`Type of ${pr.name.trim() || 'this parameter'}`}
                          className="h-9 w-28 rounded-md border bg-background px-2 text-sm"
                          onChange={(e) => updateParam(selectedPath.id, selectedOp.id, pr.id, { type: e.target.value as ParamType })}
                        >
                          {PARAM_TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <input
                            type="checkbox" checked={pr.required} className="size-4"
                            aria-label={`${pr.name.trim() || 'This parameter'} is required`}
                            onChange={(e) => updateParam(selectedPath.id, selectedOp.id, pr.id, { required: e.target.checked })}
                          />
                          required
                        </label>
                        <Button
                          type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground"
                          aria-label={`Delete parameter ${pr.name.trim() || 'row'}`} onClick={() => removeParam(selectedPath.id, selectedOp.id, pr.id)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => addParam(selectedPath.id, selectedOp.id)} disabled={paramAtCap}>
                    <Plus className="size-4" aria-hidden="true" /> Add a parameter
                  </Button>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  A path parameter must also appear in the path string in braces, like {'{id}'}. Up to {MAX_PARAMS} per operation.
                </p>
              </div>

              <div className="mt-4 border-t pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Request body</p>
                  <Button
                    type="button" variant={selectedOp.hasBody ? 'secondary' : 'outline'} size="sm" aria-pressed={selectedOp.hasBody}
                    onClick={() => updateOperation(selectedPath.id, selectedOp.id, { hasBody: !selectedOp.hasBody })}
                  >
                    {selectedOp.hasBody ? 'Body on — application/json' : 'Body off'}
                  </Button>
                </div>
                {selectedOp.hasBody && (
                  <>
                    <div className="mt-2 flex items-center justify-between">
                      <Label htmlFor="api-f-body">Example JSON</Label>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {selectedOp.bodyExample.length.toLocaleString()} of {MAX_EXAMPLE.toLocaleString()} characters
                      </span>
                    </div>
                    <Textarea
                      id="api-f-body" value={selectedOp.bodyExample} rows={6} className="mt-1.5 min-h-32 font-mono text-xs"
                      placeholder={'{\n  "title": "Something to do"\n}'}
                      onChange={(e) => updateOperation(selectedPath.id, selectedOp.id, { bodyExample: e.target.value.slice(0, MAX_EXAMPLE) })}
                    />
                    {bodyCheck && !bodyCheck.ok && (
                      <p className="mt-1.5 text-xs text-red-600" aria-live="polite">
                        Not valid JSON: {bodyCheck.error}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="mt-4 border-t pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Responses</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{selectedOp.responses.length} of {MAX_RESPONSES}</p>
                </div>
                {selectedOp.responses.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {selectedOp.responses.map((r) => {
                      const rc = jsonCheck(r.example)
                      return (
                        <div key={r.id} className="rounded-lg border bg-background p-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              value={r.status} placeholder="200" inputMode="numeric" aria-label="Status code, three digits" maxLength={3}
                              className={cn('h-9 w-20 font-mono', r.status.trim() !== '' && !statusIsValid(r.status) && 'border-amber-500')}
                              onChange={(e) => updateResponse(selectedPath.id, selectedOp.id, r.id, { status: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                            />
                            <Input
                              value={r.description} placeholder="What this response says" aria-label="Response description" maxLength={200}
                              className="h-9 min-w-40 flex-1"
                              onChange={(e) => updateResponse(selectedPath.id, selectedOp.id, r.id, { description: e.target.value.slice(0, 200) })}
                            />
                            <Button
                              type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground"
                              aria-label={`Delete the ${r.status.trim() || 'unnumbered'} response row`}
                              onClick={() => removeResponse(selectedPath.id, selectedOp.id, r.id)}
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                          <Textarea
                            value={r.example} rows={3} placeholder="Example JSON (optional)" className="mt-2 font-mono text-xs"
                            aria-label={`Example body for the ${r.status.trim() || 'unnumbered'} response`}
                            onChange={(e) => updateResponse(selectedPath.id, selectedOp.id, r.id, { example: e.target.value.slice(0, MAX_EXAMPLE) })}
                          />
                          {r.example.trim() !== '' && !rc.ok && (
                            <p className="mt-1 text-xs text-red-600" aria-live="polite">
                              Not valid JSON: {rc.error}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                <div className="mt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => addResponse(selectedPath.id, selectedOp.id)} disabled={respAtCap}>
                    <Plus className="size-4" aria-hidden="true" /> Add a response
                  </Button>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Status codes are three digits; a row without one is skipped by the exports and flagged here. Up to {MAX_RESPONSES} per
                  operation, examples capped at {MAX_EXAMPLE.toLocaleString()} characters.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The docs preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="api-spec-preview">
              {hasSpec ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <FileCode2 className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No paths yet. Add one, or load the sample spec.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes and the print pages lay out — endpoint cards, method badges,
              parameter tables, escaped examples.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="api-spec-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadYaml} disabled={!hasSpec}>
                <FileCode2 className="size-4" aria-hidden="true" /> OpenAPI YAML
              </Button>
              <Button type="button" variant="outline" onClick={downloadJson} disabled={!hasSpec}>
                <Braces className="size-4" aria-hidden="true" /> Spec JSON
              </Button>
              <Button type="button" variant="outline" onClick={downloadDocs} disabled={!hasSpec}>
                <Download className="size-4" aria-hidden="true" /> Docs HTML
              </Button>
              <Button type="button" variant="outline" onClick={copyYaml} disabled={!hasSpec} aria-label="Copy the OpenAPI YAML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the YAML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              YAML and JSON carry the same OpenAPI 3.0.3 object; the YAML comes from a hand-rolled serializer with no yaml dependency. The
              docs page is one standalone HTML file with inline styles and zero JavaScript — a contents list with anchor links, the same
              endpoint cards you see above, and a footer that says it carries no script.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="api-spec-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasSpec}>
                <Printer className="size-4" aria-hidden="true" /> Print the docs
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The contract page, then one endpoint per page. The browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_PATHS} paths is the cap, {MAX_OPERATIONS} operations per path, {MAX_PARAMS} parameters and {MAX_RESPONSES}{' '}
        responses per operation, and every example stops at {MAX_EXAMPLE.toLocaleString()} characters; rows sharing a path string merge in the
        exports, and a response without a three-digit code is skipped rather than faked. The spec persists under {STORAGE_KEY} in this browser
        only, one browser, no account, no sync. Nothing here sends a request &mdash; designing the contract is the job, and API Tester is the
        bench that fires traffic. The neighbors are named: JSON Schema Tool validates payloads, Schema Studio draws the database, and
        curl-to-fetch translates commands &mdash; nobody designed the contract itself, so this one does, before any code exists to break it.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the spec is designed, validated and exported locally, and the only thing stored is the spec itself in this browser under one localStorage key." />

      {/* Print-only: the contract page, the contents, and one endpoint per
          page, laid out from the same renderer output as the preview and the
          export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasSpec && (
          <>
            <div
              className="api-print-page"
              dangerouslySetInnerHTML={{
                __html: `<div class="api-page">${[specHeaderMarkup(meta, paths.length, totalOps), contentsMarkup(paths)].join('\n')}</div>`,
              }}
            />
            {paths.flatMap((p, pi) =>
              p.operations.map((op, oi) => (
                <div
                  key={`${p.id}-${op.id}`}
                  className="api-print-page"
                  dangerouslySetInnerHTML={{ __html: `<div class="api-page">${endpointCardHtml(p, pi, op, oi)}</div>` }}
                />
              )),
            )}
          </>
        )}
      </div>
    </div>
  )
}
