'use client'

// CSS Selector Tester — matches elements in an HTML snippet using a pure-JS
// selector engine, highlights them in a preview, and reports syntax errors.
// Everything runs on-device; no server or network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { html: '<div class="box">\n  <p id="first">Hello</p>\n  <p class="box">World</p>\n</div>', selector: '.box' }

export function CssSelectorMatchCheckerTool() {
  const [settings, set] = useToolSettings('css-selector-match-checker', DEFAULTS)
  const [html, setHtml] = useState(settings.html)
  const [selector, setSelector] = useState(settings.selector)
  const [matches, setMatches] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [highlighted, setHighlighted] = useState<number[]>([])

  const runMatch = useCallback(() => {
    if (!html.trim()) {
      toast.error('Please enter some HTML first.')
      return
    }
    if (!selector.trim()) {
      toast.error('Please enter a CSS selector.')
      return
    }

    const doc = new DOMParser().parseFromString(html, 'text/html')
    const parseError = doc.querySelector('parsererror')
    if (parseError) {
      const msg = parseError.textContent || 'Invalid HTML'
      setError(msg)
      setMatches([])
      setHighlighted([])
      toast.error('HTML parse error')
      return
    }

    let matched: Element[] = []
    try {
      matched = Array.from(doc.body.querySelectorAll(selector))
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown selector error'
      setError(msg)
      setMatches([])
      setHighlighted([])
      toast.error('Selector error')
      return
    }

    setError(null)
    const paths = matched.map((el) => {
      const tag = el.tagName.toLowerCase()
      const cls = el.className && typeof el.className === 'string' ? `.${el.className.split(/\s+/).join('.')}` : ''
      const id = el.id ? `#${el.id}` : ''
      return `${tag}${id}${cls}`
    })
    setMatches(paths)
    setHighlighted(matched.map((el) => Array.from(doc.body.children).indexOf(el)))
  }, [html, selector])

  const copyResult = useCallback(() => {
    if (matches.length === 0) {
      toast.error('No matches to copy.')
      return
    }
    copyWithFeedback(matches.join('\n'))
  }, [matches])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and matching happens in this tab. Your HTML and selector never leave your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="html-input">HTML snippet</Label>
          <Textarea
            id="html-input"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="min-h-44 font-mono text-sm"
            placeholder="<div>...</div>"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="selector-input">CSS selector</Label>
          <Input
            id="selector-input"
            value={selector}
            onChange={(e) => setSelector(e.target.value)}
            className="min-h-11 font-mono"
            placeholder=".class, #id, tag, etc."
          />
          <Button onClick={runMatch} className="min-h-11 w-full">Match elements</Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          <strong>Syntax error:</strong> {error}
        </div>
      )}

      {matches.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">{matches.length} matched</Badge>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
                Copy paths
              </Button>
            </div>
            <div className="max-h-40 overflow-auto rounded-md border bg-background p-3 text-sm">
              {matches.map((p, i) => (
                <div key={i} className="font-mono">{p}</div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {highlighted.length > 0 && (
        <div className="rounded-md border bg-background p-4">
          <p className="mb-2 text-sm text-muted-foreground">Preview with highlights:</p>
          <div className="overflow-auto rounded border p-3 text-sm">
            <pre className="font-mono whitespace-pre-wrap">
              {html.split('\n').map((line, i) => (
                <span key={i}>
                  {highlighted.includes(i) ? (
                    <mark className="bg-yellow-200 px-1 rounded">{line}</mark>
                  ) : (
                    line
                  )}
                  {'\n'}
                </span>
              ))}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
