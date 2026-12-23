'use client'

// Form Builder — a visual form builder whose product is one standalone .html
// file. The honest core, stated on the page: there is no server here, so the
// exported form never sends an answer anywhere by itself. Its submit runs the
// shared validation rules below, then offers the visitor one of two channels:
// the default packs the answers into a JSON file the visitor's browser
// downloads (a Blob — nothing uploaded); fill in a reply email and the export
// can switch to a mailto that hands the answers to the visitor's own mail
// app instead. Collecting is on you: ask for the files, or read your inbox.
// Every user-typed string passes esc() before it enters the exported HTML —
// a form titled <script> exports as text, not code.

import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, FileJson, FileUp, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const STORAGE_KEY = 'kontivo-formbuilder-v1'
const MAX_FIELDS = 30

// ---------------------------------------------------------------------------
// SHARED VALIDATION RULES — the single source of truth, in one place so the
// two renderers cannot drift:
//
//  1. Required + empty  → REQUIRED_MSG. Emptiness is judged on the TRIMMED
//     value for text-like fields and select; for a checkbox group, empty
//     means none checked. (The exported page implements this in its own
//     <script> — a standalone file cannot import the builder — with the
//     same two messages and the same regex. Keep them in sync; both carry
//     a "mirrors the builder" comment at the check.)
//  2. type 'email' with a non-empty value that fails EMAIL_RE → EMAIL_MSG.
//  3. Number and date fields carry no extra rule in either renderer — the
//     input type does the shaping; required is the only script check.
//  4. Answer keys are the field labels via labelFor(); a repeated label gets
//     ' (2)', ' (3)' … appended in order, identically on both sides.
//  5. Text-like answers are trimmed before they are reported; checkbox
//     answers are the checked values in display order; radio/select answers
//     are the chosen value.
//  6. The payload shape is { form, submittedAt, answers } — what the exported
//     form downloads as answers-<timestamp>.json, and what the preview's
//     valid submit shows.
// ---------------------------------------------------------------------------

const REQUIRED_MSG = 'This field is required.'
const EMAIL_MSG = 'Enter a valid email address.'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldType = 'text' | 'longtext' | 'email' | 'number' | 'date' | 'select' | 'checkbox' | 'radio'

const FIELD_TYPES: readonly FieldType[] = [
  'text', 'longtext', 'email', 'number', 'date', 'select', 'checkbox', 'radio',
]

const TYPE_LABEL: Record<FieldType, string> = {
  text: 'Text',
  longtext: 'Long text',
  email: 'Email',
  number: 'Number',
  date: 'Date',
  select: 'Single choice',
  checkbox: 'Multi-select',
  radio: 'Radio group',
}

interface Field {
  id: string
  type: FieldType
  label: string
  required: boolean
  placeholder: string
  options: string[] // choice types only
}

interface FormDef {
  title: string
  description: string
  replyEmail: string
  channel: 'file' | 'mailto'
  fields: Field[]
}

type FieldValues = Record<string, string | string[]>

function isChoice(t: FieldType): boolean {
  return t === 'select' || t === 'checkbox' || t === 'radio'
}

// The types that carry a placeholder in the exported markup. Date is
// deliberately excluded — browsers ignore placeholder on date inputs, and
// the export must not ship dead attributes.
function hasPlaceholder(t: FieldType): boolean {
  return t === 'text' || t === 'longtext' || t === 'email' || t === 'number'
}

// Shared rule: a field without a label exports as "Untitled question" — the
// export never ships an unlabeled input, and the preview uses the same text.
function labelFor(f: Field): string {
  return f.label.trim() || 'Untitled question'
}

// Shared rule: a form without a title exports as "Untitled form".
function formTitle(def: FormDef): string {
  return def.title.trim() || 'Untitled form'
}

function newField(type: FieldType): Field {
  return {
    // Choice fields are born valid — two options is the floor, so an add
    // never creates the refused state in the first place.
    id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    label: '',
    required: false,
    placeholder: '',
    options: isChoice(type) ? ['Option 1', 'Option 2'] : [],
  }
}

const DEFAULT_FORM: FormDef = {
  title: '',
  description: '',
  replyEmail: '',
  channel: 'file',
  fields: [],
}

const RSVP_FORM: FormDef = {
  title: 'Potluck RSVP',
  description: 'Reply by Friday so we can count plates.',
  replyEmail: '',
  channel: 'file',
  fields: [
    { id: 'fld-name', type: 'text', label: 'Your name', required: true, placeholder: 'Ada Lovelace', options: [] },
    { id: 'fld-email', type: 'email', label: 'Your email', required: true, placeholder: 'you@example.com', options: [] },
    { id: 'fld-coming', type: 'radio', label: 'Are you coming?', required: true, placeholder: '', options: ['Yes', 'No'] },
    { id: 'fld-meal', type: 'select', label: 'Which plate are you bringing?', required: true, placeholder: '', options: ['A salad', 'A main dish', 'A dessert'] },
    { id: 'fld-note', type: 'longtext', label: 'Anything we should know?', required: false, placeholder: 'Allergies, plus-ones, the song you will demand from the speaker…', options: [] },
  ],
}

// ---------------------------------------------------------------------------
// The pure functions the preview and the export share.
// ---------------------------------------------------------------------------

/** Rule 1 + 2 — the same checks the exported page's script runs. */
function validateValues(def: FormDef, values: FieldValues): Record<string, string> {
  const errs: Record<string, string> = {}
  for (const f of def.fields) {
    const v = values[f.id]
    if (f.type === 'checkbox') {
      if (f.required && (!Array.isArray(v) || v.length === 0)) errs[f.id] = REQUIRED_MSG
      continue
    }
    const s = typeof v === 'string' ? v : ''
    if (f.required && s.trim() === '') {
      errs[f.id] = REQUIRED_MSG
      continue
    }
    if (f.type === 'email' && s.trim() !== '' && !EMAIL_RE.test(s.trim())) errs[f.id] = EMAIL_MSG
  }
  return errs
}

/** Rule 4 + 5 + 6 — the payload a valid submit produces, preview and export alike. */
function buildAnswers(def: FormDef, values: FieldValues): { form: string; submittedAt: string; answers: Record<string, string | string[]> } {
  const answers: Record<string, string | string[]> = {}
  const counts: Record<string, number> = {}
  for (const f of def.fields) {
    const label = labelFor(f)
    counts[label] = (counts[label] ?? 0) + 1
    const key = counts[label] > 1 ? `${label} (${counts[label]})` : label
    const v = values[f.id]
    if (f.type === 'checkbox') answers[key] = Array.isArray(v) ? v : []
    else answers[key] = typeof v === 'string' ? v.trim() : ''
  }
  return { form: formTitle(def), submittedAt: new Date().toISOString(), answers }
}

/** The readable body the mailto channel fills the visitor's mail app with. */
function mailtoBody(def: FormDef, answers: Record<string, string | string[]>): string {
  const lines = [formTitle(def), '']
  for (const [k, v] of Object.entries(answers)) lines.push(`${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
  return `Subject: ${formTitle(def)}\n\n${lines.join('\n')}`
}

// ---------------------------------------------------------------------------
// The exported standalone page. Two static blocks (CSS, script) and one
// template assembled per form.
// ---------------------------------------------------------------------------

// Every user-typed string passes through esc() before it enters the exported
// HTML — text nodes, attribute values, the lot. A form title of <script>
// exports as &lt;script&gt; and renders as text; an option containing a quote
// cannot break out of its value="…" attribute. Runtime values the exported
// script needs (title, email, labels) travel in data-* attributes and are
// read back with getAttribute(), which decodes the entities — the script sees
// the original string, never the escaped one.
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const REQ_MARK = '<span class="req" aria-hidden="true"> *</span>'

/** One field of the exported <form>. Mirrors the preview's rendering rules:
 *  label (or legend) + required marker, the input with its id, the error
 *  slot underneath. */
function exportFieldHtml(f: Field, i: number): string {
  const id = `f${i}`
  const reqAttr = f.required ? ' required' : ''
  const errSlot = `<p class="err" id="${id}-err" hidden></p>`
  const meta = `data-type="${f.type}" data-required="${f.required ? '1' : '0'}" data-label="${esc(labelFor(f))}"`
  const legend = `<legend>${esc(labelFor(f))}${f.required ? REQ_MARK : ''}</legend>`
  const label = `<label for="${id}">${esc(labelFor(f))}${f.required ? REQ_MARK : ''}</label>`

  if (f.type === 'checkbox' || f.type === 'radio') {
    const opts = f.options
      .map(
        (o, j) =>
          `<label class="opt" for="${id}o${j}"><input type="${f.type}" id="${id}o${j}" name="${id}" value="${esc(o)}"${
            f.required && j === 0 ? ' required' : ''
          }> ${esc(o)}</label>`,
      )
      .join('\n      ')
    return `<fieldset class="field" ${meta}>\n      ${legend}\n      <div class="opts">\n      ${opts}\n      </div>\n      ${errSlot}\n    </fieldset>`
  }

  if (f.type === 'select') {
    const opts = f.options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')
    return `<div class="field" ${meta}>\n      ${label}\n      <select id="${id}" name="${id}"${reqAttr}><option value="">Choose one…</option>${opts}</select>\n      ${errSlot}\n    </div>`
  }

  if (f.type === 'longtext') {
    return `<div class="field" ${meta}>\n      ${label}\n      <textarea id="${id}" name="${id}" rows="4" placeholder="${esc(f.placeholder)}"${reqAttr}></textarea>\n      ${errSlot}\n    </div>`
  }

  const placeholder = f.type === 'date' ? '' : ` placeholder="${esc(f.placeholder)}"`
  return `<div class="field" ${meta}>\n      ${label}\n      <input id="${id}" name="${id}" type="${f.type}"${placeholder}${reqAttr}>\n      ${errSlot}\n    </div>`
}

const EXPORT_CSS = `:root { --ink: #1c1c1c; --paper: #fafaf9; --line: #d6d3d1; --muted: #57534e; --err: #b91c1c; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
main { max-width: 640px; margin: 0 auto; padding: 40px 20px 64px; }
h1 { font-size: 1.5rem; line-height: 1.25; margin: 0; }
.desc { margin: 6px 0 0; color: var(--muted); }
header { margin-bottom: 24px; }
.field { margin: 0 0 18px; }
label, legend { display: block; font-weight: 600; margin: 0 0 6px; padding: 0; }
fieldset { border: 0; padding: 0; margin: 0 0 18px; }
fieldset label { font-weight: 400; margin-bottom: 4px; }
input[type="text"], input[type="email"], input[type="number"], input[type="date"], select, textarea {
  width: 100%; padding: 9px 12px; border: 1px solid var(--line); border-radius: 8px;
  background: #fff; color: var(--ink); font: inherit;
}
textarea { min-height: 96px; resize: vertical; }
.opt { display: flex; align-items: center; gap: 8px; }
.opt input { width: auto; }
.req { color: var(--err); }
.err { color: var(--err); font-size: 0.85rem; margin: 6px 0 0; }
button[type="submit"] { background: var(--ink); color: var(--paper); border: 0; border-radius: 8px; padding: 11px 22px; font: inherit; font-weight: 600; cursor: pointer; }
button[type="submit"]:hover { opacity: 0.88; }
.done { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; padding: 10px 12px; border-radius: 8px; margin-top: 16px; }
.fine { color: var(--muted); font-size: 0.8rem; line-height: 1.5; border-top: 1px solid var(--line); padding-top: 14px; margin-top: 32px; }
@media (prefers-color-scheme: dark) {
  :root { --ink: #e7e5e4; --paper: #1c1917; --line: #44403c; --muted: #a8a29e; --err: #f87171; }
  input[type="text"], input[type="email"], input[type="number"], input[type="date"], select, textarea { background: #292524; }
  button[type="submit"] { color: #1c1917; }
  .done { background: #052e16; border-color: #14532d; color: #bbf7d0; }
}`

// The exported page's runtime. Static text on purpose — no user string is
// interpolated here, so nothing user-typed can break out of the script; the
// values it needs arrive via data-* attributes on the <form> and the fields.
// The two validation checks mirror the builder's shared rules (1 and 2 above)
// with the same messages; the answers payload mirrors rules 4, 5 and 6.
const EXPORT_SCRIPT = `(function () {
  'use strict'
  var form = document.getElementById('the-form')
  if (!form) return
  var done = document.getElementById('form-done')
  // Mirrors the builder: required-and-empty, then email shape. Same messages.
  var REQUIRED_MSG = 'This field is required.'
  var EMAIL_MSG = 'Enter a valid email address.'
  var EMAIL_RE = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/
  var channel = form.getAttribute('data-channel') || 'file'
  var email = form.getAttribute('data-email') || ''
  var title = form.getAttribute('data-title') || 'Form'

  function fieldValue(d) {
    var type = d.getAttribute('data-type')
    if (type === 'checkbox') {
      var out = []
      var boxes = d.querySelectorAll('input[type="checkbox"]')
      for (var i = 0; i < boxes.length; i++) { if (boxes[i].checked) out.push(boxes[i].value) }
      return out
    }
    if (type === 'radio') {
      var r = d.querySelector('input[type="radio"]:checked')
      return r ? r.value : ''
    }
    var el = d.querySelector('select, input, textarea')
    return el ? el.value : ''
  }

  function setErr(d, msg) {
    var p = d.querySelector('.err')
    if (p) { p.textContent = msg; p.hidden = false }
  }

  function validate() {
    var fields = form.querySelectorAll('.field')
    var ok = true
    for (var i = 0; i < fields.length; i++) {
      var d = fields[i]
      var p = d.querySelector('.err')
      if (p) p.hidden = true
      var type = d.getAttribute('data-type')
      var required = d.getAttribute('data-required') === '1'
      var v = fieldValue(d)
      var empty = (typeof v === 'string') ? v.replace(/^\\s+|\\s+$/g, '') === '' : v.length === 0
      if (required && empty) { setErr(d, REQUIRED_MSG); ok = false; continue }
      if (type === 'email' && !empty && !EMAIL_RE.test(v.replace(/^\\s+|\\s+$/g, ''))) { setErr(d, EMAIL_MSG); ok = false }
    }
    return ok
  }

  function stamp() {
    function p(n) { return (n < 10 ? '0' : '') + n }
    var d = new Date()
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds())
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    if (done) done.hidden = true
    if (!validate()) return
    var fields = form.querySelectorAll('.field')
    // Answers keyed by label; a repeated label gets ' (2)', ' (3)' — the
    // builder's preview builds the exact same object.
    var answers = {}
    var counts = {}
    for (var i = 0; i < fields.length; i++) {
      var d = fields[i]
      var label = d.getAttribute('data-label') || ''
      counts[label] = (counts[label] || 0) + 1
      var key = counts[label] > 1 ? label + ' (' + counts[label] + ')' : label
      var v = fieldValue(d)
      answers[key] = typeof v === 'string' ? v.replace(/^\\s+|\\s+$/g, '') : v
    }
    if (channel === 'mailto' && email) {
      var lines = [title, '']
      for (var k in answers) {
        if (Object.prototype.hasOwnProperty.call(answers, k)) {
          var val = answers[k]
          lines.push(k + ': ' + (Object.prototype.toString.call(val) === '[object Array]' ? val.join(', ') : val))
        }
      }
      var href = 'mailto:' + email + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(lines.join('\\n'))
      if (href.length > 1900) {
        if (done) { done.textContent = 'The answers are too long for an email link (browsers cap mailto at roughly 2,000 characters) — keep the file channel for forms this wordy.'; done.hidden = false }
        return
      }
      if (done) { done.textContent = 'Handed to your email app — check the draft, then press send there. The form itself sends nothing.'; done.hidden = false }
      window.location.href = href
      return
    }
    var payload = { form: title, submittedAt: new Date().toISOString(), answers: answers }
    var fname = 'answers-' + stamp() + '.json'
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    var url = URL.createObjectURL(blob)
    var a = document.createElement('a')
    a.href = url
    a.download = fname
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(function () { URL.revokeObjectURL(url) }, 5000)
    if (done) { done.textContent = 'Saved to your downloads as ' + fname + ' — no server was involved; nothing was sent anywhere.'; done.hidden = false }
  })

  function forget(e) {
    var t = e.target
    if (!t || typeof t.closest !== 'function') return
    var d = t.closest('.field')
    if (!d) return
    var p = d.querySelector('.err')
    if (p) p.hidden = true
  }
  form.addEventListener('input', forget)
  form.addEventListener('change', forget)
})()`

/** The whole standalone document: one file, zero external requests, works
 *  opened straight from disk. */
function buildExportHtml(def: FormDef): string {
  const title = formTitle(def)
  const channel: 'file' | 'mailto' = def.channel === 'mailto' && EMAIL_RE.test(def.replyEmail.trim()) ? 'mailto' : 'file'
  const email = channel === 'mailto' ? def.replyEmail.trim() : ''
  const fieldsHtml = def.fields.map((f, i) => exportFieldHtml(f, i)).join('\n    ')
  const descLine = def.description.trim() ? `\n    <p class="desc">${esc(def.description.trim())}</p>` : ''
  // The channel is baked into the small print — the exported page names what
  // its submit does and that no server is involved, in plain words.
  const finePrint =
    channel === 'mailto'
      ? `No server is involved anywhere on this page: submitting opens your own email app with the answers filled in, addressed to ${esc(email)}. The email is sent by you, from your account — the form itself sends nothing.`
      : `No server is involved anywhere on this page: submitting packs your answers into a JSON file that downloads straight to your device (answers-&lt;timestamp&gt;.json). Hand that file to whoever gave you the form — nothing is uploaded, stored or seen anywhere else.`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="ShareOnWeb Form Builder">
<title>${esc(title)}</title>
<style>
${EXPORT_CSS}
</style>
</head>
<body>
<main>
  <header>
    <h1>${esc(title)}</h1>${descLine}
  </header>
  <form id="the-form" novalidate data-channel="${channel}" data-email="${esc(email)}" data-title="${esc(title)}">
    ${fieldsHtml}
    <button type="submit">Send answers</button>
    <p class="done" id="form-done" role="status" hidden></p>
  </form>
  <p class="fine">${finePrint}</p>
</main>
<script>
${EXPORT_SCRIPT}
</script>
</body>
</html>`
}

// ---------------------------------------------------------------------------
// Schema (the form definition as JSON) — download and defensive import.
// ---------------------------------------------------------------------------

interface SchemaFile {
  version: 1
  form: FormDef
}

function parseSchemaFile(raw: string): { ok: true; form: FormDef } | { ok: false; reason: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'Refused — that file is not JSON the browser can read.' }
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'Refused — the schema should be one JSON object with a version and a form.' }
  }
  const obj = parsed as Record<string, unknown>
  if (obj.version !== 1) {
    return { ok: false, reason: 'Refused — not a Form Builder schema: the version field is missing or is not 1.' }
  }
  const f = obj.form
  if (typeof f !== 'object' || f === null || Array.isArray(f)) {
    return { ok: false, reason: 'Refused — the schema carries no form object.' }
  }
  const form = f as Record<string, unknown>
  if (typeof form.title !== 'string' || typeof form.description !== 'string' || typeof form.replyEmail !== 'string') {
    return { ok: false, reason: 'Refused — the form meta is malformed: title, description and replyEmail must be text.' }
  }
  if (form.channel !== 'file' && form.channel !== 'mailto') {
    return { ok: false, reason: 'Refused — the submit channel must be "file" or "mailto".' }
  }
  if (!Array.isArray(form.fields)) {
    return { ok: false, reason: 'Refused — the form carries no field list.' }
  }
  if (form.fields.length > MAX_FIELDS) {
    return { ok: false, reason: `Refused — that form carries ${form.fields.length} fields; the cap is ${MAX_FIELDS}.` }
  }
  const fields: Field[] = []
  for (let i = 0; i < form.fields.length; i++) {
    const e: unknown = form.fields[i]
    if (typeof e !== 'object' || e === null || Array.isArray(e)) {
      return { ok: false, reason: `Refused — field ${i + 1} is not an object.` }
    }
    const fe = e as Record<string, unknown>
    if (typeof fe.type !== 'string' || !(FIELD_TYPES as readonly string[]).includes(fe.type)) {
      return { ok: false, reason: `Refused — field ${i + 1} has an unknown type; allowed: ${FIELD_TYPES.join(', ')}.` }
    }
    if (typeof fe.label !== 'string' || typeof fe.placeholder !== 'string' || typeof fe.required !== 'boolean') {
      return { ok: false, reason: `Refused — field ${i + 1} is malformed: label and placeholder must be text, required true or false.` }
    }
    if (!Array.isArray(fe.options) || fe.options.some((o) => typeof o !== 'string')) {
      return { ok: false, reason: `Refused — field ${i + 1}'s options must be a list of text strings.` }
    }
    const type = fe.type as FieldType
    // Dedupe + trim, exactly what the options editor produces.
    const options = Array.from(new Set((fe.options as string[]).map((o) => o.trim()).filter((o) => o !== '')))
    if (isChoice(type) && options.length < 2) {
      return { ok: false, reason: `Refused — field ${i + 1} is a choice type with fewer than two options; a choice needs at least two.` }
    }
    // Ids are internal keys, regenerated on import — nothing in the exported
    // page depends on them (its ids are positional).
    fields.push({
      id: `fld-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      label: fe.label,
      required: fe.required,
      placeholder: fe.placeholder,
      options,
    })
  }
  const imported: FormDef = {
    title: form.title,
    description: form.description,
    replyEmail: form.replyEmail,
    channel: form.channel,
    fields,
  }
  return { ok: true, form: imported }
}

// ---------------------------------------------------------------------------

export function FormBuilderTool() {
  // First render (server and client) is DEFAULT_FORM — the saved form, if
  // any, arrives in the mount effect below. That is the whole SSR contract.
  const [def, setDef] = useState<FormDef>(DEFAULT_FORM)
  const [hydrated, setHydrated] = useState(false)
  const [values, setValues] = useState<FieldValues>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<{ json: string; mailtoBody: string | null } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // In-progress text of each choice field's comma-separated options input.
  // Kept apart from field.options so typing can pass through a sparse state
  // ("Veg,") without the < 2-options refusal eating the keystrokes.
  const [optionDrafts, setOptionDrafts] = useState<Record<string, string>>({})

  // Load once after mount, via the repo's deferred-probe pattern (the same
  // shape instant-kit's PasteButton uses to probe the clipboard after
  // hydration): the server render and the first client render both see
  // DEFAULT_FORM, so hydration matches; the saved form, if any, fades in on
  // the next tick instead of cascading a render inside the effect body.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = parseSchemaFile(raw)
          if (parsed.ok) setDef(parsed.form)
        }
      } catch {
        /* corrupt or blocked storage — the builder starts fresh */
      }
      setHydrated(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(def))
    } catch {
      /* storage full or blocked — the tab keeps working, it just won't persist */
    }
  }, [def, hydrated])

  const emailOk = EMAIL_RE.test(def.replyEmail.trim())
  const emailError = def.replyEmail.trim() !== '' && !emailOk ? 'That is not an email address — the mailto channel needs somewhere to send to.' : null
  const channel: 'file' | 'mailto' = def.channel === 'mailto' && emailOk ? 'mailto' : 'file'

  const exportHtml = useMemo(() => buildExportHtml(def), [def])
  const hasAnything = def.fields.length > 0 || def.title !== '' || def.description !== '' || def.replyEmail !== ''

  // --- form-definition mutations ---

  function patchField(id: string, patch: Partial<Omit<Field, 'id'>>) {
    setDef((d) => ({ ...d, fields: d.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) }))
  }

  function addField(type: FieldType) {
    setNotice(null)
    if (def.fields.length >= MAX_FIELDS) {
      // The cap, named.
      setNotice(`Refused — the cap is ${MAX_FIELDS} fields; a form that long stops being a form people finish.`)
      return
    }
    const nf = newField(type)
    if (isChoice(type)) {
      const draft = nf.options.join(', ')
      setOptionDrafts((d) => ({ ...d, [nf.id]: draft }))
    }
    setDef((d) => ({ ...d, fields: [...d.fields, nf] }))
  }

  function moveField(id: string, dir: -1 | 1) {
    setDef((d) => {
      const idx = d.fields.findIndex((f) => f.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= d.fields.length) return d
      const next = [...d.fields]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return { ...d, fields: next }
    })
  }

  function removeField(id: string) {
    setNotice(null)
    setDef((d) => ({ ...d, fields: d.fields.filter((f) => f.id !== id) }))
    setOptionDrafts((d) => {
      if (!(id in d)) return d
      const n = { ...d }
      delete n[id]
      return n
    })
    clearError(id)
  }

  // The refusal named: a choice with fewer than two options is not a choice.
  // The draft still updates (so typing flows), only the commit is refused.
  function editOptions(f: Field, raw: string) {
    setOptionDrafts((d) => ({ ...d, [f.id]: raw }))
    const parsed = Array.from(new Set(raw.split(',').map((s) => s.trim()).filter((s) => s !== '')))
    if (parsed.length < 2) {
      setNotice(`Refused — a choice needs at least two options to choose between; “${labelFor(f)}” keeps its current ${f.options.length}.`)
      return
    }
    setNotice(null)
    patchField(f.id, { options: parsed })
  }

  // --- meta ---

  function setMeta(patch: Partial<Omit<FormDef, 'fields'>>) {
    setDef((d) => ({ ...d, ...patch }))
  }

  // --- sample / clear ---

  function fillSample() {
    setNotice(null)
    setImportError(null)
    setDef(RSVP_FORM)
    setValues({})
    setErrors({})
    setResult(null)
    setOptionDrafts({})
  }

  function clearEverything() {
    setDef(DEFAULT_FORM)
    setValues({})
    setErrors({})
    setResult(null)
    setNotice(null)
    setImportError(null)
    setOptionDrafts({})
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the next save will overwrite whatever is there anyway */
    }
  }

  // --- preview ---

  function clearError(id: string) {
    setErrors((e) => {
      if (!(id in e)) return e
      const n = { ...e }
      delete n[id]
      return n
    })
  }

  function setValue(id: string, v: string) {
    setValues((prev) => ({ ...prev, [id]: v }))
    clearError(id)
  }

  function toggleCheckbox(id: string, opt: string) {
    setValues((prev) => {
      const cur = Array.isArray(prev[id]) ? prev[id] : []
      return { ...prev, [id]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] }
    })
    clearError(id)
  }

  function previewSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validateValues(def, values)
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      setResult(null)
      return
    }
    const payload = buildAnswers(def, values)
    setResult({
      json: JSON.stringify(payload, null, 2),
      mailtoBody: channel === 'mailto' ? mailtoBody(def, payload.answers) : null,
    })
  }

  // --- export actions ---

  function downloadHtml() {
    downloadBlob(new Blob([exportHtml], { type: 'text/html' }), `${def.title.trim() || 'form'}.html`)
  }

  function downloadSchema() {
    const schema: SchemaFile = { version: 1, form: def }
    downloadBlob(new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' }), `${def.title.trim() || 'form'}-schema.json`)
  }

  async function copyHtml() {
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  async function importSchemaFile(files: File[]) {
    setImportError(null)
    const file = files[0]
    if (!file) return
    let raw: string
    try {
      raw = await file.text()
    } catch {
      setImportError('Refused — that file could not be read on this device.')
      return
    }
    const parsed = parseSchemaFile(raw)
    if (!parsed.ok) {
      setImportError(parsed.reason)
      return
    }
    const noun = (n: number) => `${n} ${n === 1 ? 'field' : 'fields'}`
    const confirmed = window.confirm(
      `Replace the current form (${noun(def.fields.length)}) with the imported one (${noun(parsed.form.fields.length)}, “${parsed.form.title.trim() || 'Untitled form'}”)? The saved copy is overwritten too.`,
    )
    if (!confirmed) return
    setDef(parsed.form)
    setValues({})
    setErrors({})
    setResult(null)
    setNotice(null)
    setOptionDrafts({})
  }

  const { pick: pickSchema, input: schemaInput } = useFilePick('application/json,.json', false, false, (files) => {
    void importSchemaFile(files)
  })

  // --- render ---

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={fillSample}>
          Fill a sample RSVP
        </Button>
        {hasAnything && (
          <TwoStepClear
            question="Delete the whole form — meta, every field, and the saved copy?"
            onErase={clearEverything}
            trigger="Clear everything"
            testId="form-clear-all"
          />
        )}
      </div>

      {/* 1 — the form itself */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">The form itself</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          A title, an optional one-line description, and — only if you want answers handed to an inbox — a reply email.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="fb-title">Title</Label>
            <Input
              id="fb-title"
              value={def.title}
              onChange={(e) => setMeta({ title: e.target.value })}
              placeholder="Potluck RSVP"
              className="mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="fb-desc">
              Description <span className="font-normal text-muted-foreground">(optional, one line)</span>
            </Label>
            <Input
              id="fb-desc"
              value={def.description}
              onChange={(e) => setMeta({ description: e.target.value })}
              placeholder="Reply by Friday so we can count plates."
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="fb-email">
              Reply email <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="fb-email"
              type="email"
              value={def.replyEmail}
              onChange={(e) => setMeta({ replyEmail: e.target.value })}
              placeholder="you@example.com"
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? 'fb-email-err' : undefined}
              className="mt-1.5"
            />
            {emailError && (
              <p id="fb-email-err" className="mt-1.5 text-xs text-destructive" aria-live="polite">
                {emailError}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="fb-channel">Submit channel</Label>
            <select
              id="fb-channel"
              value={def.channel}
              onChange={(e) => setMeta({ channel: e.target.value as 'file' | 'mailto' })}
              className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="file">File — the visitor&apos;s browser saves answers-….json</option>
              <option value="mailto" disabled={!emailOk}>
                Mailto — hand answers to the visitor&apos;s email app
              </option>
            </select>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Mailto opens for editing only once the reply email above is filled and valid — the answers need somewhere to go.
            </p>
          </div>
        </div>
      </div>

      {/* 2 — the field editor */}
      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="form-fields">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">The questions</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {def.fields.length} / {MAX_FIELDS} fields
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(
            [
              'text', 'longtext', 'email', 'number', 'date', 'select', 'checkbox', 'radio',
            ] as FieldType[]
          ).map((t) => (
            <Button key={t} type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => addField(t)}>
              <Plus className="size-3.5" aria-hidden="true" /> {TYPE_LABEL[t]}
            </Button>
          ))}
        </div>
        {notice && (
          <p className="mt-2 text-xs text-amber-600" aria-live="polite">
            {notice}
          </p>
        )}
        {def.fields.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No questions yet — add the first one with a button above. Choice types are born with two options, so they are
            valid from the start; everything autosaves in this browser.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {def.fields.map((f, i) => (
              <li key={f.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                  <Badge variant="outline" className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                    {TYPE_LABEL[f.type]}
                  </Badge>
                  <Input
                    value={f.label}
                    onChange={(e) => patchField(f.id, { label: e.target.value })}
                    placeholder="Question label"
                    aria-label={`Label for question ${i + 1}`}
                    className="h-8 flex-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => moveField(f.id, -1)}
                    disabled={i === 0}
                    aria-label={`Move question ${i + 1} up`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
                  >
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(f.id, 1)}
                    disabled={i === def.fields.length - 1}
                    aria-label={`Move question ${i + 1} down`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(f.id)}
                    aria-label={`Delete question ${i + 1}`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch
                      checked={f.required}
                      onCheckedChange={(v) => patchField(f.id, { required: v })}
                      aria-label={`Question ${i + 1} required`}
                    />
                    Required
                  </label>
                  {hasPlaceholder(f.type) && (
                    <Input
                      value={f.placeholder}
                      onChange={(e) => patchField(f.id, { placeholder: e.target.value })}
                      placeholder="Placeholder — the grey hint inside the box"
                      aria-label={`Placeholder for question ${i + 1}`}
                      className="h-8 max-w-xs flex-1 text-sm"
                    />
                  )}
                </div>
                {isChoice(f.type) && (
                  <div className="mt-2 pl-7">
                    <Label htmlFor={`fb-opt-${f.id}`} className="text-xs font-medium text-muted-foreground">
                      Options — comma-separated, shown in this order (two minimum)
                    </Label>
                    <Input
                      id={`fb-opt-${f.id}`}
                      value={optionDrafts[f.id] ?? f.options.join(', ')}
                      onChange={(e) => editOptions(f, e.target.value)}
                      aria-label={`Options for question ${i + 1}, comma-separated`}
                      className="mt-1 h-8 text-sm"
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* 3 — the live preview */}
      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="form-preview">
        <h2 className="text-sm font-semibold">The preview</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          This is exactly the form the exported file renders. Submitting here runs the same rules and messages the
          exported page&apos;s script runs — a valid submit shows the payload the visitor gets.
        </p>
        {def.fields.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            Nothing to preview yet — add a question above.
          </p>
        ) : (
          <form onSubmit={previewSubmit} noValidate className="mt-4 space-y-5">
            <div>
              <h3 className="text-lg font-semibold leading-snug">{formTitle(def)}</h3>
              {def.description.trim() && <p className="mt-0.5 text-sm text-muted-foreground">{def.description.trim()}</p>}
            </div>
            {def.fields.map((f, i) => {
              const err = errors[f.id]
              const v = values[f.id]
              const s = typeof v === 'string' ? v : ''
              const arr = Array.isArray(v) ? v : []
              const errLine = err ? (
                <p className="mt-1.5 text-xs text-destructive" aria-live="polite">
                  {err}
                </p>
              ) : null
              if (isChoice(f.type) && f.type !== 'select') {
                return (
                  <fieldset key={f.id} className="border-0 p-0">
                    <legend className="text-sm font-medium">
                      {labelFor(f)}
                      {f.required && (
                        <span className="text-destructive" aria-hidden="true">
                          {' '}*
                        </span>
                      )}
                    </legend>
                    <div className="mt-2 space-y-2">
                      {f.options.map((o, j) => (
                        <label key={o} htmlFor={`pf${i}o${j}`} className="flex items-center gap-2.5 text-sm">
                          <input
                            id={`pf${i}o${j}`}
                            type={f.type === 'checkbox' ? 'checkbox' : 'radio'}
                            name={`pf${i}`}
                            value={o}
                            checked={f.type === 'checkbox' ? arr.includes(o) : s === o}
                            onChange={() => (f.type === 'checkbox' ? toggleCheckbox(f.id, o) : setValue(f.id, o))}
                            aria-invalid={err ? true : undefined}
                            className="size-4 accent-primary"
                          />
                          {o}
                        </label>
                      ))}
                    </div>
                    {errLine}
                  </fieldset>
                )
              }
              if (f.type === 'select') {
                return (
                  <div key={f.id}>
                    <Label htmlFor={`pf${i}`}>
                      {labelFor(f)}
                      {f.required && (
                        <span className="text-destructive" aria-hidden="true">
                          {' '}*
                        </span>
                      )}
                    </Label>
                    <select
                      id={`pf${i}`}
                      value={s}
                      onChange={(e) => setValue(f.id, e.target.value)}
                      aria-invalid={err ? true : undefined}
                      className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="">Choose one…</option>
                      {f.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    {errLine}
                  </div>
                )
              }
              return (
                <div key={f.id}>
                  <Label htmlFor={`pf${i}`}>
                    {labelFor(f)}
                    {f.required && (
                      <span className="text-destructive" aria-hidden="true">
                        {' '}*
                      </span>
                    )}
                  </Label>
                  {f.type === 'longtext' ? (
                    <Textarea
                      id={`pf${i}`}
                      value={s}
                      onChange={(e) => setValue(f.id, e.target.value)}
                      placeholder={f.placeholder}
                      aria-invalid={err ? true : undefined}
                      className="mt-1.5 min-h-24"
                    />
                  ) : (
                    <Input
                      id={`pf${i}`}
                      type={f.type}
                      value={s}
                      onChange={(e) => setValue(f.id, e.target.value)}
                      placeholder={hasPlaceholder(f.type) ? f.placeholder : undefined}
                      aria-invalid={err ? true : undefined}
                      className="mt-1.5"
                    />
                  )}
                  {errLine}
                </div>
              )
            })}
            <div>
              <Button type="submit">Send answers</Button>
              {result && (
                <div className="mt-4 rounded-lg border bg-muted/40 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Valid submit — what the visitor gets from this export:
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {channel === 'mailto'
                      ? 'In mailto mode the visitor\'s mail app receives the readable body below, addressed to the reply email — subject first.'
                      : 'The exported form writes this exact object into answers-<timestamp>.json, downloaded from the visitor\'s own browser.'}
                  </p>
                  <pre
                    data-testid="form-answers"
                    tabIndex={0}
                    aria-label="The answers payload"
                    className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md bg-card p-3 text-xs leading-relaxed"
                  >
                    {result.json}
                  </pre>
                  {result.mailtoBody && (
                    <pre
                      tabIndex={0}
                      aria-label="The email body the visitor's mail app receives"
                      className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md bg-card p-3 text-xs leading-relaxed"
                    >
                      {result.mailtoBody}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </form>
        )}
        <p className="mt-4 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
          The small print this export bakes in:{' '}
          {channel === 'mailto' ? (
            <>
              submitting opens the visitor&apos;s own email app with the answers filled in, addressed to{' '}
              <span className="font-medium">{def.replyEmail.trim()}</span> — the email is sent by the visitor, from their
              account; the form itself sends nothing.
            </>
          ) : (
            <>submitting packs the answers into a JSON file the visitor&apos;s browser downloads — nothing is uploaded, stored or seen anywhere else.</>
          )}
        </p>
      </div>

      {/* 4 — the export panel */}
      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="form-export">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">Export</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {(exportHtml.length / 1024).toFixed(1)} KB · one file · zero external requests
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          A complete standalone document — inline style, the form, and the submit script. Drop it on any static host or
          open it straight from disk; it asks for nothing else.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={downloadHtml} disabled={def.fields.length === 0}>
            <Download className="size-3.5" aria-hidden="true" /> Download the form (.html)
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void copyHtml()} disabled={def.fields.length === 0}>
            {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy the HTML'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={downloadSchema} disabled={def.fields.length === 0}>
            <FileJson className="size-3.5" aria-hidden="true" /> Download schema (.json)
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={pickSchema}>
            <FileUp className="size-3.5" aria-hidden="true" /> Import schema (.json)
          </Button>
        </div>
        {def.fields.length === 0 && (
          <p className="mt-2 text-xs text-amber-600" aria-live="polite">
            An empty form exports nothing worth filling — add a question first.
          </p>
        )}
        {def.channel === 'mailto' && !emailOk && (
          <p className="mt-2 text-xs text-amber-600" aria-live="polite">
            mailto needs a filled, valid reply email — this export uses the file download instead.
          </p>
        )}
        {importError && (
          <p className="mt-2 text-xs text-destructive" aria-live="polite">
            {importError}
          </p>
        )}
        <p className="mt-3 border-t pt-2 text-xs leading-relaxed text-muted-foreground">
          Channel baked into this export:{' '}
          {channel === 'mailto' ? (
            <>
              <span className="font-medium">mailto</span> — answers are handed to the visitor&apos;s email app, addressed
              to {def.replyEmail.trim()}; the email is sent by the visitor from their account.
            </>
          ) : (
            <>
              <span className="font-medium">file</span> — answers download from the visitor&apos;s browser as a JSON file
              (a Blob in their own device); collecting means asking them for that file.
            </>
          )}
        </p>
        {schemaInput}
      </div>

      <PrivacyStrip detail="Your form definition autosaves to this browser's localStorage (key kontivo-formbuilder-v1) — that is the entire storage system: no account, no sync, no server; Clear everything or a wiped browser removes it for good. The same no-server rule holds downstream: the exported form is one static file whose submit never sends answers anywhere — the visitor's browser either downloads them as a JSON file or hands them to their own mail app, and nothing passes through ShareOnWeb or any other host." />
    </div>
  )
}
