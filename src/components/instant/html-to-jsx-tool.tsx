'use client'

// HTML to JSX — converts HTML attributes to JSX equivalents (class → className,
// for → htmlFor, style string → object, void elements self-close, boolean attrs).
// All conversion happens in this tab via the DOM parser and plain JS.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
])

const BOOLEAN_ATTRS = new Set([
  'allowfullscreen', 'async', 'autofocus', 'autoplay', 'checked',
  'controls', 'default', 'defer', 'disabled', 'formnovalidate',
  'hidden', 'inert', 'ismap', 'itemscope', 'loop', 'multiple',
  'muted', 'nomodule', 'novalidate', 'open', 'playsinline',
  'readonly', 'required', 'reversed', 'selected',
])

const ATTR_RENAMES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  minlength: 'minLength',
  autocomplete: 'autoComplete',
  autofocus: 'autoFocus',
  autoplay: 'autoPlay',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  contenteditable: 'contentEditable',
  crossorigin: 'crossOrigin',
  datetime: 'dateTime',
  enctype: 'encType',
  formaction: 'formAction',
  formmethod: 'formMethod',
  formnovalidate: 'formNoValidate',
  formtarget: 'formTarget',
  frameborder: 'frameBorder',
  inputmode: 'inputMode',
  max: 'max',
  min: 'min',
  multiple: 'multiple',
  novalidate: 'noValidate',
  playsinline: 'playsInline',
  radiogroup: 'radioGroup',
  spellcheck: 'spellCheck',
  srclang: 'srcLang',
  usemap: 'useMap',
  allowfullscreen: 'allowFullScreen',
  cellpadding: 'cellPadding',
  cellspacing: 'cellSpacing',
  charoff: 'charOff',
  classid: 'classID',
  cite: 'cite',
  contextmenu: 'contextMenu',
  controls: 'controls',
  default: 'default',
  dir: 'dir',
  draggable: 'draggable',
  dropzone: 'dropZone',
  form: 'form',
  headers: 'headers',
  hreflang: 'hrefLang',
  keytype: 'keyType',
  label: 'label',
  list: 'list',
  loop: 'loop',
  manifest: 'manifest',
  method: 'method',
  nonce: 'nonce',
  optimum: 'optimum',
  pattern: 'pattern',
  ping: 'ping',
  poster: 'poster',
  preload: 'preload',
  rel: 'rel',
  sandbox: 'sandbox',
  scoped: 'scoped',
  seamless: 'seamless',
  shape: 'shape',
  sizes: 'sizes',
  span: 'span',
  src: 'src',
  srcset: 'srcSet',
  start: 'start',
  step: 'step',
  summary: 'summary',
  target: 'target',
  type: 'type',
  valuetype: 'valueType',
  wrap: 'wrap',
}

function styleStringToObject(style: string): string {
  const props = style
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((decl) => {
      const idx = decl.indexOf(':')
      if (idx === -1) return ''
      const prop = decl.slice(0, idx).trim()
      const value = decl.slice(idx + 1).trim()
      const camel = prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      const key = /^-?\d/.test(value) ? `'${camel}'` : camel
      return `${key}: '${value.replace(/'/g, "\\'")}'`
    })
    .filter(Boolean)
  return `{ ${props.join(', ')} }`
}

function convertElement(el: Element, depth: number): string {
  const tag = el.tagName.toLowerCase()
  const indent = '  '.repeat(depth)
  const isVoid = VOID_ELEMENTS.has(tag)

  const attrs = Array.from(el.attributes).map((attr) => {
    const name = attr.name.toLowerCase()
    const renamed = ATTR_RENAMES[name] ?? name
    const value = attr.value

    if (name === 'style') {
      return ` style=${styleStringToObject(value)}`
    }
    if (BOOLEAN_ATTRS.has(name)) {
      return value === '' || value === name ? ` ${renamed}` : ` ${renamed}={${value}}`
    }
    return ` ${renamed}="${value.replace(/"/g, '&quot;')}"`
  })

  const attrsStr = attrs.join('')
  const children = Array.from(el.children)

  if (isVoid || children.length === 0) {
    const selfClose = isVoid || attrsStr.length > 0 ? ' />' : '></' + tag + '>'
    return `${indent}<${tag}${attrsStr}${selfClose}`
  }

  const inner = children.map((child) => convertElement(child, depth + 1)).join('\n')
  const text = el.childNodes
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ')

  const content = text
    ? `${indent}  ${text.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))}\n${inner}`
    : inner

  return `${indent}<${tag}${attrsStr}>\n${content}\n${indent}</${tag}>`
}

export function HtmlToJsxTool() {
  const [html, setHtml] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('html-to-jsx', { pretty: true })

  const result = useMemo(() => {
    if (!html.trim()) return ''
    try {
      const doc = new DOMParser().parseFromString(html.trim(), 'text/html')
      const body = doc.body
      if (!body || body.children.length === 0) return ''
      const parts = Array.from(body.children).map((el) => convertElement(el, 0))
      return settings.pretty ? parts.join('\n\n') : parts.join('')
    } catch {
      toast.error('Could not parse that HTML. Please check the markup.')
      return ''
    }
  }, [html, settings.pretty])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename('html-to-jsx.jsx'))
  }, [result])

  const handleClear = useCallback(() => {
    setHtml('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your HTML never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="html-input">HTML input</Label>
        <Textarea
          id="html-input"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder="<div class='box' style='color: red; margin: 10px'>Hello</div>"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center space-x-2">
          <Switch
            id="pretty-format"
            checked={settings.pretty}
            onCheckedChange={(v) => setSettings('pretty', v)}
          />
          <Label htmlFor="pretty-format">Pretty format</Label>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>JSX output</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
