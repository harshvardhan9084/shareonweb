'use client'

// String Escaper — escapes plain text into literal syntax for JavaScript,
// JSON, Python, or SQL. All processing happens on-device using plain
// browser string APIs, so nothing ever leaves this tab.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  language: 'javascript',
  quote: 'double',
  escapeNewlines: true,
}

const LANGUAGE_LABELS: Record<string, string> = {
  javascript: 'JavaScript',
  json: 'JSON',
  python: 'Python',
  sql: 'SQL',
}

function escapeJavaScript(input: string, quote: string, escapeNewlines: boolean): string {
  let out = ''
  for (const ch of input) {
    switch (ch) {
      case '\\': out += '\\\\'; break
      case '\'': out += quote === 'single' ? '\\\'' : ch; break
      case '"': out += quote === 'double' ? '\\"' : ch; break
      case '\n': out += escapeNewlines ? '\\n' : ch; break
      case '\r': out += escapeNewlines ? '\\r' : ch; break
      case '\t': out += escapeNewlines ? '\\t' : ch; break
      case '\b': out += '\\b'; break
      case '\f': out += '\\f'; break
      case '\v': out += '\\v'; break
      case '\0': out += '\\0'; break
      default: out += ch
    }
  }
  const q = quote === 'single' ? '\'' : quote === 'backtick' ? '`' : '"'
  return q + out + q
}

function escapeJson(input: string, escapeNewlines: boolean): string {
  let out = ''
  for (const ch of input) {
    switch (ch) {
      case '"': out += '\\"'; break
      case '\\': out += '\\\\'; break
      case '\n': out += escapeNewlines ? '\\n' : ch; break
      case '\r': out += escapeNewlines ? '\\r' : ch; break
      case '\t': out += escapeNewlines ? '\\t' : ch; break
      case '\b': out += '\\b'; break
      case '\f': out += '\\f'; break
      default: out += ch
    }
  }
  return '"' + out + '"'
}

function escapePython(input: string, escapeNewlines: boolean): string {
  let out = ''
  for (const ch of input) {
    switch (ch) {
      case '\\': out += '\\\\'; break
      case '\'': out += '\\\''; break
      case '"': out += '\\"'; break
      case '\n': out += escapeNewlines ? '\\n' : ch; break
      case '\r': out += escapeNewlines ? '\\r' : ch; break
      case '\t': out += escapeNewlines ? '\\t' : ch; break
      case '\b': out += '\\b'; break
      case '\f': out += '\\f'; break
      case '\v': out += '\\v'; break
      case '\0': out += '\\0'; break
      default: out += ch
    }
  }
  return '\'' + out + '\''
}

function escapeSql(input: string, escapeNewlines: boolean): string {
  let out = ''
  for (const ch of input) {
    switch (ch) {
      case '\'': out += '\\\''; break
      case '\\': out += '\\\\'; break
      case '\n': out += escapeNewlines ? '\\n' : ch; break
      case '\r': out += escapeNewlines ? '\\r' : ch; break
      case '\t': out += escapeNewlines ? '\\t' : ch; break
      default: out += ch
    }
  }
  return '\'' + out + '\''
}

export function StringEscaperTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('string-escaper', DEFAULTS)

  const result = useMemo(() => {
    if (!value) return ''
    if (settings.language === 'python') return escapePython(value, settings.escapeNewlines)
    if (settings.language === 'sql') return escapeSql(value, settings.escapeNewlines)
    if (settings.language === 'json') return escapeJson(value, settings.escapeNewlines)
    return escapeJavaScript(value, settings.quote, settings.escapeNewlines)
  }, [value, settings.language, settings.quote, settings.escapeNewlines])

  const handleCopy = async () => {
    if (!result) {
      toast.error('Enter some text first.')
      return
    }
    await copyWithFeedback(result)
  }

  const handleDownload = () => {
    if (!result) {
      toast.error('Enter some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    const ext = settings.language === 'python' ? 'py' : settings.language === 'sql' ? 'sql' : settings.language === 'json' ? 'json' : 'js'
    const filename = `escaped-string.${ext}`
    downloadBlob(blob, filename)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab via plain browser string processing. No text leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="language-select">Language</Label>
          <Select value={settings.language} onValueChange={(v) => set({ language: v })}>
            <SelectTrigger id="language-select" className="min-h-11">
              <SelectValue placeholder="Choose language" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(LANGUAGE_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {settings.language === 'javascript' && (
          <div className="space-y-2">
            <Label htmlFor="quote-select">Quote style</Label>
            <Select value={settings.quote} onValueChange={(v) => set({ quote: v })}>
              <SelectTrigger id="quote-select" className="min-h-11">
                <SelectValue placeholder="Quote style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="single">Single (')</SelectItem>
                <SelectItem value="double">Double (")</SelectItem>
                <SelectItem value="backtick">Backtick (`)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="source-text">Plain text</Label>
        <Textarea
          id="source-text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type the string to escape…"
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          Copy result
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download
        </Button>
        <TwoStepClear
          question="Clear the input text?"
          onErase={() => { setValue('') }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Escaped result</Label>
          <code className="block max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md border bg-background p-3 text-sm">
            {result}
          </code>
        </div>
      )}
    </div>
  )
}