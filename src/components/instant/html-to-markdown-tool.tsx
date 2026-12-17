'use client'

// HTML to Markdown — the reverse direction of what Markdown Studio exports.
// Paste or drop an HTML document, get Markdown live, entirely in this tab.
//
// Converter doctrine: the parser is the browser's own DOMParser, so the HTML
// is read as a document and walked as nodes — the raw markup is never
// injected into the page and the output is a plain string. Hand-rolled
// rules cover the everyday surface: headings, emphasis, links, images,
// nested lists (including task-list checkboxes), blockquotes, fenced code
// blocks with language hints from class="language-x", GFM pipe tables, and
// horizontal rules. Everything else unwraps to its text with the exception
// of script, style and friends, which are dropped. The limits are stated on
// the card rather than discovered by a mangled paste.
//
// Hydration doctrine: the textarea holds the sample document on both the
// server render and the first client render, byte for byte.

import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const SAMPLE_HTML = `<h1>Release notes</h1>
<p>The <strong>new exporter</strong> ships with <em>three</em> presets and one <code>--flatten</code> flag.
See the <a href="https://example.com/docs">documentation</a> for details.</p>
<h2>Steps</h2>
<ol>
  <li>Drop the folder in.</li>
  <li>Pick a preset — <b>Standard</b> or <b>Tight</b>.</li>
  <li>Press export.</li>
</ol>
<h2>Checklist</h2>
<ul>
  <li><input type="checkbox" checked> Changelog written</li>
  <li><input type="checkbox"> Version bumped</li>
</ul>
<blockquote><p>Export early, export often.</p></blockquote>
<pre><code class="language-js">console.log("hello")</code></pre>
<table>
  <thead><tr><th>Preset</th><th>Speed</th></tr></thead>
  <tbody><tr><td>Standard</td><td>fast</td></tr><tr><td>Tight</td><td>faster</td></tr></tbody>
</table>
<hr>
<p>2026 — the team</p>`

type Options = {
  bullets: '-' | '*' | '+'
  emphasis: 'asterisk' | 'underscore'
  keepImages: boolean
}

const DROPPED_TAGS = new Set(['script', 'style', 'noscript', 'template', 'head', 'svg', 'math', 'iframe', 'object', 'embed'])
const UNWRAP_TAGS = new Set([
  'div', 'span', 'section', 'article', 'main', 'header', 'footer', 'aside', 'nav', 'form', 'button', 'label',
  'figure', 'figcaption', 'fieldset', 'legend', 'details', 'summary', 'abbr', 'cite', 'q', 'time', 'small',
  'sub', 'sup', 'mark', 'u', 'ins', 'font', 'center', 'big', 'strike',
])

function escapePipe(s: string): string {
  return s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function inlineMarkdown(node: Node, opts: Options): string {
  let out = ''
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) {
      out += (child.textContent ?? '').replace(/\s+/g, ' ')
      continue
    }
    if (child.nodeType !== 1) continue
    const el = child as Element
    const tag = el.tagName.toLowerCase()
    if (DROPPED_TAGS.has(tag)) continue
    if (tag === 'br') {
      out += '  \n'
      continue
    }
    if (tag === 'strong' || tag === 'b') {
      const inner = inlineMarkdown(el, opts).trim()
      if (inner) out += opts.emphasis === 'underscore' ? `__${inner}__` : `**${inner}**`
      continue
    }
    if (tag === 'em' || tag === 'i') {
      const inner = inlineMarkdown(el, opts).trim()
      if (inner) out += opts.emphasis === 'underscore' ? `_${inner}_` : `*${inner}*`
      continue
    }
    if (tag === 'del' || tag === 's' || tag === 'strike') {
      const inner = inlineMarkdown(el, opts).trim()
      if (inner) out += `~~${inner}~~`
      continue
    }
    if (tag === 'code') {
      const inner = el.textContent ?? ''
      const fence = inner.includes('`') ? '``' : '`'
      out += `${fence}${inner}${fence}`
      continue
    }
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? ''
      const text = inlineMarkdown(el, opts).trim()
      if (!href) {
        out += text
      } else if (text === href) {
        out += `<${href}>`
      } else {
        const title = el.getAttribute('title')
        out += `[${text || href}](${href}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})`
      }
      continue
    }
    if (tag === 'img') {
      if (!opts.keepImages) continue
      const src = el.getAttribute('src') ?? ''
      const alt = el.getAttribute('alt') ?? ''
      if (!src) continue
      const title = el.getAttribute('title')
      out += `![${alt}](${src}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})`
      continue
    }
    if (UNWRAP_TAGS.has(tag)) {
      out += inlineMarkdown(el, opts)
      continue
    }
    out += inlineMarkdown(el, opts)
  }
  return out
}

function isTaskItem(li: Element): { task: boolean; checked: boolean } {
  const box = li.firstElementChild
  if (box && box.tagName === 'INPUT' && box.getAttribute('type') === 'checkbox') {
    return { task: true, checked: box.hasAttribute('checked') }
  }
  return { task: false, checked: false }
}

function listMarkdown(list: Element, opts: Options, ordered: boolean, depth: number): string {
  const pad = '    '.repeat(depth)
  let index = Number(list.getAttribute('start') || '1') || 1
  const lines: string[] = []
  for (const li of Array.from(list.children)) {
    if (li.tagName.toLowerCase() !== 'li') continue
    const { task, checked } = isTaskItem(li)
    // The item's first block child, if any, becomes the list line; nested
    // lists and paragraphs inside the item follow as indented blocks.
    const children = Array.from(li.childNodes)
    let head = ''
    const rest: string[] = []
    for (const child of children) {
      if (child.nodeType === 3) {
        head += (child.textContent ?? '').replace(/\s+/g, ' ')
        continue
      }
      if (child.nodeType !== 1) continue
      const el = child as Element
      const tag = el.tagName.toLowerCase()
      if (tag === 'ul' || tag === 'ol') {
        rest.push(listMarkdown(el, opts, tag === 'ol', depth + 1))
        continue
      }
      if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
        rest.push(blockMarkdown(el, opts, depth + 1))
        continue
      }
      if (task && el === (li.firstElementChild as Element | null)) continue
      head += inlineMarkdown(el, opts)
    }
    const marker = task
      ? `${opts.bullets} ${checked ? '[x]' : '[ ]'} `
      : ordered
        ? `${index}. `
        : `${opts.bullets} `
    index++
    lines.push(`${pad}${marker}${head.trim()}`)
    for (const r of rest) lines.push(r)
  }
  return lines.join('\n')
}

function tableMarkdown(table: Element, opts: Options): string {
  const rows = Array.from(table.querySelectorAll('tr'))
  if (rows.length === 0) return ''
  const cellsOf = (tr: Element) =>
    Array.from(tr.children)
      .filter((c) => ['td', 'th'].includes(c.tagName.toLowerCase()))
      .map((c) => escapePipe(inlineMarkdown(c, opts).trim()))
  const colCount = Math.max(...rows.map((r) => cellsOf(r).length), 1)
  const pad = (cells: string[]) => {
    while (cells.length < colCount) cells.push('')
    return cells
  }
  const header = pad(cellsOf(rows[0]))
  const headerIsTh = rows[0].querySelector('th') !== null
  const lines: string[] = []
  lines.push(`| ${header.join(' | ')} |`)
  lines.push(`| ${header.map(() => '---').join(' | ')} |`)
  const bodyRows = headerIsTh ? rows.slice(1) : rows
  for (const r of bodyRows) lines.push(`| ${pad(cellsOf(r)).join(' | ')} |`)
  return lines.join('\n')
}

function blockMarkdown(node: Element, opts: Options, depth: number): string {
  const tag = node.tagName.toLowerCase()
  if (DROPPED_TAGS.has(tag)) return ''
  if (tag === 'blockquote') {
    const inner = containerMarkdown(node, opts, depth)
    return inner
      .split('\n')
      .map((l) => (l.trim() ? `> ${l}` : '>'))
      .join('\n')
      .replace(/(?:^\>\s*\n)+/, '')
      .replace(/\n(?:\>\s*)+$/, '')
  }
  if (tag === 'pre') {
    const codeEl = node.querySelector('code')
    const cls = codeEl?.getAttribute('class') ?? ''
    const langMatch = /(?:language|lang)-([\w+-]+)/.exec(cls)
    const lang = langMatch ? langMatch[1] : ''
    const code = (codeEl ?? node).textContent ?? ''
    return `\`\`\`${lang}\n${code.replace(/\n$/, '')}\n\`\`\``
  }
  if (tag === 'table') return tableMarkdown(node, opts)
  if (tag === 'ul' || tag === 'ol') return listMarkdown(node, opts, tag === 'ol', depth)
  if (tag === 'hr') return '---'
  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag[1])
    return `${'#'.repeat(level)} ${inlineMarkdown(node, opts).trim()}`
  }
  // Paragraph-shaped default: run the inline rules.
  const text = inlineMarkdown(node, opts).trim()
  return text
}

function containerMarkdown(root: Element, opts: Options, depth: number): string {
  let out = ''
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 3) {
      const t = (child.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (t) out += `${t}\n\n`
      continue
    }
    if (child.nodeType !== 1) continue
    const el = child as Element
    const tag = el.tagName.toLowerCase()
    if (DROPPED_TAGS.has(tag)) continue
    if (UNWRAP_TAGS.has(tag)) {
      out += containerMarkdown(el, opts, depth)
      continue
    }
    out += `${blockMarkdown(el, opts, depth)}\n\n`
  }
  return out
}

function tidy(md: string): string {
  return md
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function htmlToMarkdown(html: string, opts: Options): string {
  if (typeof DOMParser === 'undefined') return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return tidy(containerMarkdown(doc.body, opts, 0))
}

export function HtmlToMarkdownTool() {
  const [input, setInput] = useState(SAMPLE_HTML)
  const [bullets, setBullets] = useState<Options['bullets']>('-')
  const [underscore, setUnderscore] = useState(false)
  const [keepImages, setKeepImages] = useState(true)
  const [copied, setCopied] = useState(false)
  const [fileNote, setFileNote] = useState<string | null>(null)

  const opts: Options = { bullets, emphasis: underscore ? 'underscore' : 'asterisk', keepImages }

  // The conversion runs after mount: DOMParser exists only in the browser, so
  // the SSR render and the first client render both show the same idle text,
  // and the live output fills in the moment the page is interactive.
  const [output, setOutput] = useState<{ text: string; error: string | null }>({ text: '', error: null })
  useEffect(() => {
    try {
      setOutput({ text: htmlToMarkdown(input, opts), error: null })
    } catch {
      setOutput({ text: '', error: 'That HTML could not be parsed. Check for unclosed tags and try again.' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, bullets, underscore, keepImages])

  const onFiles = (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (file.size > 2_000_000) {
      setFileNote(`${file.name} is ${formatBytes(file.size)}; the paste path is the honest route above 2 MB.`)
      return
    }
    file.text().then((t) => {
      setInput(t)
      setFileNote(`Loaded ${file.name} (${formatBytes(file.size)}).`)
    })
  }

  const copy = () => {
    copyWithFeedback(output.text).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  const download = () => {
    const blob = new Blob([output.text], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'converted.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  const words = output.text ? output.text.split(/\s+/).filter(Boolean).length : 0
  const lines = output.text ? output.text.split('\n').length : 0

  return (
    <div className="space-y-6">
      <DropZone
        onFiles={onFiles}
        accept=".html,.htm,text/html"
        multiple={false}
        title="Drop an .html file"
        hint="Read and converted in this tab — up to 2 MB, larger files go through the paste box"
        compact
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label htmlFor="htm-in">HTML in</Label>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <div className="flex items-center gap-2">
              <Switch id="htm-img" checked={keepImages} onCheckedChange={setKeepImages} />
              <Label htmlFor="htm-img">Keep images</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="htm-em" checked={underscore} onCheckedChange={setUnderscore} />
              <Label htmlFor="htm-em">Underscore emphasis</Label>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="htm-b" className="text-sm font-normal text-muted-foreground">
                Bullets
              </Label>
              <select
                id="htm-b"
                value={bullets}
                onChange={(e) => setBullets(e.target.value as Options['bullets'])}
                className="h-9 rounded-lg border bg-card px-3 text-sm"
              >
                <option value="-">- dash</option>
                <option value="*">* star</option>
                <option value="+">+ plus</option>
              </select>
            </div>
          </div>
        </div>
        <textarea
          id="htm-in"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={8}
          spellCheck={false}
          className="w-full rounded-xl border bg-card p-3 font-mono text-[13px] leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          placeholder="<h1>Paste HTML here</h1>"
        />
        {fileNote && <p className="text-[13px] text-muted-foreground">{fileNote}</p>}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label htmlFor="htm-out">Markdown out</Label>
          <p className="text-[13px] tabular-nums text-muted-foreground">
            <span className="inline-flex flex-wrap gap-x-4">
              <span>{output.text.length.toLocaleString('en-US')} chars</span>
              <span>{words.toLocaleString('en-US')} words</span>
              <span>{lines.toLocaleString('en-US')} lines</span>
            </span>
          </p>
        </div>
        <textarea
          id="htm-out"
          readOnly
          value={output.error ?? output.text}
          rows={10}
          spellCheck={false}
          aria-live="polite"
          className={cn(
            'w-full rounded-xl border bg-muted/30 p-3 font-mono text-[13px] leading-relaxed',
            output.error && 'text-destructive',
          )}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" className="h-11 sm:h-9" onClick={copy} disabled={!output.text}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            Copy Markdown
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={download} disabled={!output.text}>
            Download .md
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={() => setInput(SAMPLE_HTML)}>
            Load the sample
          </Button>
        </div>
      </div>

      <PrivacyStrip detail="The parsing runs on this device with the browser's own DOM parser: the markup is read, walked and rewritten as text. Nothing is stored and nothing is sent." />
    </div>
  )
}
