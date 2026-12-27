'use client'

// HTML to JSX — converts HTML attributes to JSX (class → className, for → htmlFor,
// style strings → objects, self-closes void elements). All processing happens locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { live: true }

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
])

const ATTR_RENAME: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  autofocus: 'autoFocus',
  autocomplete: 'autoComplete',
  autoplay: 'autoPlay',
  charset: 'charSet',
  colspan: 'colSpan',
  contenteditable: 'contentEditable',
  crossorigin: 'crossOrigin',
  datetime: 'dateTime',
  enctype: 'encType',
  formaction: 'formAction',
  formmethod: 'formMethod',
  formnovalidate: 'formNoValidate',
  formtarget: 'formTarget',
  frameborder: 'frameBorder',
  maxlength: 'maxLength',
  minlength: 'minLength',
  novalidate: 'noValidate',
  readonly: 'readOnly',
  rowspan: 'rowSpan',
  spellcheck: 'spellCheck',
  srcdoc: 'srcDoc',
  srclang: 'srcLang',
  srcset: 'srcSet',
  tabindex: 'tabIndex',
  usemap: 'useMap'
}

function convertStyleToObject(styleStr: string): string {
  const props = styleStr.split(';').filter(Boolean)
  const obj = props.map((prop) => {
    const idx = prop.indexOf(':')
    if (idx === -1) return ''
    const key = prop.slice(0, idx).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase())
    const value = prop.slice(idx + 1).trim().replace(/'/g, "\\'")
    return `    ${key}: '${value}',`
  }).filter(Boolean).join('\n')
  return `{\n${obj}\n  }`
}

function convertHtmlToJsx(html: string): string {
  let out = ''
  let i = 0
  while (i < html.length) {
    if (html[i] === '<') {
      const end = html.indexOf('>', i)
      if (end === -1) {
        out += html.slice(i)
        break
      }
      const tag = html.slice(i + 1, end).trim()
      if (tag.startsWith('/')) {
        out += `</${tag.slice(1).trim()}>`
      } else if (tag.startsWith('!')) {
        out += html.slice(i, end + 1)
      } else {
        const parts = tag.split(/\s+/)
        const tagName = parts[0].toLowerCase()
        const isVoid = VOID_ELEMENTS.has(tagName)
        const isSelfClosing = tag.endsWith('/')
        const attrs = parts.slice(1).filter((p) => p && p !== '/')
        const attrStr = attrs.map((attr) => {
          const eq = attr.indexOf('=')
          if (eq === -1) {
            const name = ATTR_RENAME[attr.toLowerCase()] || attr
            return ` ${name}={true}`
          }
          const rawName = attr.slice(0, eq).trim()
          const name = ATTR_RENAME[rawName.toLowerCase()] || rawName
          let value = attr.slice(eq + 1).trim()
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1)
          } else if (value.startsWith("'") && value.endsWith("'")) {
            value = value.slice(1, -1)
          }
          if (name === 'style') {
            return ` style={${convertStyleToObject(value)}}`
          }
          return ` ${name}="${value.replace(/"/g, '&quot;')}"`
        }).join('')
        out += `<${tagName}${attrStr}${isVoid || isSelfClosing ? ' /' : ''}>`
        if (isVoid) {
          i = end + 1
          continue
        }
      }
      i = end + 1
    } else {
      out += html[i]
      i++
    }
  }
  return out
}

export function HtmlToJsxTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('html-to-jsx', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some HTML first.')
      return
    }
    try {
      const jsx = convertHtmlToJsx(input)
      setOutput(jsx)
      set({ live: true })
    } catch {
      toast.error('Could not parse that HTML.')
    }
  }, [input, set])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setInput(value)
    if (settings.live && value.trim()) {
      try {
        setOutput(convertHtmlToJsx(value))
      } catch {
        // ignore parse errors while typing
      }
    } else {
      setOutput('')
    }
  }, [settings.live])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This conversion runs entirely in your browser. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML input</Label>
        <Textarea
          id="html-input"
          value={input}
          onChange={handleInputChange}
          placeholder="<div class='hero' style='color: red'>...</div>"
          className="min-h-40 min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setInput(''); setOutput('') }}
          trigger={<Button variant="outline" size="sm" className="min-h-11">Clear</Button>}
        />
      </div>
      {output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="jsx-output">JSX output</Label>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(output)}
            >
              Copy
            </Button>
          </div>
          <Textarea
            id="jsx-output"
            value={output}
            readOnly
            className="min-h-40 min-h-11 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
