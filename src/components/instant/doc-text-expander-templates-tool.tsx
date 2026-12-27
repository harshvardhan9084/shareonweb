'use client'

// Text Expander Templates — Build a library of abbreviations and expand them
// instantly in any text. All processing happens in the browser; nothing is
// sent to any server.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  templates: JSON.stringify([
    { abbr: 'brb', phrase: 'be right back' },
    { abbr: 'idk', phrase: 'I do not know' },
    { abbr: 'imo', phrase: 'in my opinion' },
    { abbr: 'asap', phrase: 'as soon as possible' },
    { abbr: 'fyi', phrase: 'for your information' }
  ])
}

interface TemplatePair {
  abbr: string
  phrase: string
}

export function DocTextExpanderTemplatesTool() {
  const [settings, set] = useToolSettings('doc-text-expander-templates', DEFAULTS)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [abbr, setAbbr] = useState('')
  const [phrase, setPhrase] = useState('')
  const [jsonText, setJsonText] = useState(settings.templates)

  const templates: TemplatePair[] = useMemo(() => {
    try {
      const parsed = JSON.parse(settings.templates)
      if (!Array.isArray(parsed)) return []
      return parsed.filter((t): t is TemplatePair =>
        typeof t === 'object' && t !== null && typeof t.abbr === 'string' && typeof t.phrase === 'string'
      )
    } catch {
      return []
    }
  }, [settings.templates])

  const applyTemplates = useCallback((text: string) => {
    let result = text
    for (const t of templates) {
      if (!t.abbr) continue
      const escaped = t.abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(`\\b${escaped}\\b`, 'g')
      result = result.replace(regex, t.phrase)
    }
    return result
  }, [templates])

  const runExpand = useCallback(() => {
    if (!input.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    setOutput(applyTemplates(input))
    setExpanded(true)
  }, [input, applyTemplates])

  const addTemplate = useCallback(() => {
    const ab = abbr.trim()
    const ph = phrase.trim()
    if (!ab || !ph) {
      toast.error('Both abbreviation and phrase are required.')
      return
    }
    if (templates.some(t => t.abbr === ab)) {
      toast.error('That abbreviation already exists.')
      return
    }
    const next = [...templates, { abbr: ab, phrase: ph }]
    set({ templates: JSON.stringify(next) })
    setJsonText(JSON.stringify(next, null, 2))
    setAbbr('')
    setPhrase('')
    toast.success('Template added.')
  }, [abbr, phrase, templates, set])

  const removeTemplate = useCallback((index: number) => {
    const next = templates.filter((_, i) => i !== index)
    set({ templates: JSON.stringify(next) })
    setJsonText(JSON.stringify(next, null, 2))
  }, [templates, set])

  const importJson = useCallback(() => {
    try {
      const parsed = JSON.parse(jsonText)
      if (!Array.isArray(parsed)) throw new Error('not array')
      const valid = parsed.filter((t): t is TemplatePair =>
        typeof t === 'object' && t !== null && typeof t.abbr === 'string' && typeof t.phrase === 'string'
      )
      set({ templates: JSON.stringify(valid) })
      setJsonText(JSON.stringify(valid, null, 2))
      toast.success(`Imported ${valid.length} templates.`)
    } catch {
      toast.error('Invalid JSON. Expected an array of {abbr, phrase} objects.')
    }
  }, [jsonText, set])

  const exportJson = useCallback(() => {
    const blob = new Blob([settings.templates], { type: 'application/json' })
    downloadBlob(blob, safeFilename('text-expander-templates.json'))
  }, [settings.templates])

  const downloadTxt = useCallback(() => {
    if (!output) {
      toast.error('Expand some text first.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('expanded-text.txt'))
  }, [output])

  // Keep JSON editor in sync when templates change externally
  useEffect(() => {
    setJsonText(settings.templates)
  }, [settings.templates])

  const diffSegments = useMemo(() => {
    if (!expanded) return []
    const a = input.split(/\s+/)
    const b = output.split(/\s+/)
    const segments: { text: string; changed: boolean }[] = []
    const max = Math.max(a.length, b.length)
    for (let i = 0; i < max; i++) {
      const wa = a[i] ?? ''
      const wb = b[i] ?? ''
      segments.push({ text: wb, changed: wa !== wb })
    }
    return segments
  }, [input, output, expanded])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your text and templates never leave this device." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expander-input">Your text</Label>
            <Textarea
              id="expander-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type or paste text with abbreviations like brb, idk, asap..."
              className="min-h-32"
            />
          </div>
          <Button onClick={runExpand} className="min-h-11 w-full sm:w-auto">
            Expand
          </Button>
        </div>

        <div className="space-y-4">
          <Label>Expanded text</Label>
          {expanded ? (
            <div className="rounded-md border border-border bg-background p-3 min-h-32">
              <div className="flex flex-wrap gap-1">
                {diffSegments.map((seg, i) => (
                  <span
                    key={i}
                    className={seg.changed ? 'rounded bg-yellow-100 px-0.5 font-medium dark:bg-yellow-900/40' : ''}
                  >
                    {seg.text}{' '}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border p-3 min-h-32 text-sm text-muted-foreground">
              Expanded text will appear here with changes highlighted.
            </div>
          )}
          {expanded && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  navigator.clipboard.writeText(output)
                  toast.success('Copied to clipboard.')
                }}
              >
                Copy
              </Button>
              <Button variant="outline" className="min-h-11" onClick={downloadTxt}>
                Download .txt
              </Button>
            </div>
          )}
        </div>
      </div>

      <Separator />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 pt-6">
            <h3 className="text-sm font-semibold">Add template</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="abbr-input">Abbreviation</Label>
                <Input
                  id="abbr-input"
                  value={abbr}
                  onChange={(e) => setAbbr(e.target.value)}
                  placeholder="brb"
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phrase-input">Full phrase</Label>
                <Input
                  id="phrase-input"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  placeholder="be right back"
                  className="min-h-11"
                />
              </div>
            </div>
            <Button onClick={addTemplate} className="min-h-11 w-full sm:w-auto">
              Add template
            </Button>
            <div className="flex flex-wrap gap-2 pt-2">
              {templates.map((t, i) => (
                <Badge key={i} variant="secondary" className="gap-2 py-1.5 pl-3 pr-1.5 text-sm">
                  {t.abbr} → {t.phrase}
                  <button
                    onClick={() => removeTemplate(i)}
                    className="rounded-full p-1 hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Remove ${t.abbr}`}
                  >
                    ×
                  </button>
                </Badge>
              ))}
              {templates.length === 0 && (
                <p className="text-sm text-muted-foreground">No templates yet — add one above.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <h3 className="text-sm font-semibold">Import / Export JSON</h3>
            <div className="space-y-2">
              <Label htmlFor="json-editor">Template set (JSON)</Label>
              <Textarea
                id="json-editor"
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="min-h-40 font-mono text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={importJson}>
                Import
              </Button>
              <Button variant="outline" className="min-h-11" onClick={exportJson}>
                Export
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
