'use client'

// Text Filler Adder — fills placeholder tokens in a template with user-provided
// text. All processing happens in the browser via plain string operations.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'double-curly' }

export function TextFillerAdderTool() {
  const [template, setTemplate] = useState('')
  const [customToken, setCustomToken] = useState('')
  const [values, setValues] = useState<Record<string, string>>({})
  const [settings, set] = useToolSettings('text-filler-adder', DEFAULTS)

  const tokenFormat = useMemo(() => {
    if (settings.format === 'custom') {
      return customToken.trim() || '{{token}}'
    }
    return settings.format === 'double-square' ? '[[token]]' : '{{token}}'
  }, [settings.format, customToken])

  const placeholderRegex = useMemo(() => {
    const token = tokenFormat.replace('token', '([\\w\\s-]+)')
    return new RegExp(token, 'g')
  }, [tokenFormat])

  const placeholders = useMemo(() => {
    if (!template) return []
    const found: string[] = []
    const re = new RegExp(placeholderRegex.source, 'g')
    let m
    while ((m = re.exec(template)) !== null) {
      const name = m[1].trim()
      if (name && !found.includes(name)) found.push(name)
    }
    return found
  }, [template, placeholderRegex])

  const missing = useMemo(() => placeholders.filter((p) => !values[p]?.trim()), [placeholders, values])

  const result = useMemo(() => {
    if (!template) return ''
    const re = new RegExp(placeholderRegex.source, 'g')
    return template.replace(re, (match, name) => {
      const v = values[name.trim()]?.trim()
      return v || match
    })
  }, [template, placeholderRegex, values])

  // Prune values for placeholders that no longer exist in the template. The
  // previous-placeholders bookkeeping lets this adjust state during render
  // instead of in an effect.
  const [prunedFor, setPrunedFor] = useState<string[] | null>(null)
  if (prunedFor !== placeholders) {
    setPrunedFor(placeholders)
    const valid = Object.fromEntries(Object.entries(values).filter(([k]) => placeholders.includes(k)))
    if (JSON.stringify(valid) !== JSON.stringify(values)) setValues(valid)
  }

  const setValue = useCallback((name: string, v: string) => {
    setValues((prev) => ({ ...prev, [name]: v }))
  }, [])

  const handleDownload = useCallback(() => {
    if (!result.trim()) {
      toast.error('Paste a template first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'filled-template.txt')
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result.trim()) {
      toast.error('Paste a template first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your template and values are processed in this tab and never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="template">Template</Label>
        <textarea
          id="template"
          className="min-h-28 w-full rounded-md border bg-background px-3 py-2 text-sm"
          placeholder="Paste your template here, e.g. Hello {{name}}, welcome to {{city}}!"
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="format">Token format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="format" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="double-curly">{"{{token}}"} — double curly braces</SelectItem>
            <SelectItem value="double-square">{"[[token]]"} — double square brackets</SelectItem>
            <SelectItem value="custom">Custom token</SelectItem>
          </SelectContent>
        </Select>
        {settings.format === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-token">Custom token pattern</Label>
            <Input
              id="custom-token"
              className="min-h-11"
              placeholder="e.g. <token> or %token%"
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Use the word token in place of the slot name.</p>
          </div>
        )}
      </div>

      {placeholders.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Fill in values</h3>
          {placeholders.map((p) => (
            <div key={p} className="space-y-2">
              <Label htmlFor={`val-${p}`}>{p}</Label>
              <Input
                id={`val-${p}`}
                className="min-h-11"
                value={values[p] || ''}
                onChange={(e) => setValue(p, e.target.value)}
                placeholder={`Enter value for ${p}`}
              />
            </div>
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <p className="font-medium">Missing placeholders:</p>
          <ul className="mt-1 list-disc pl-5">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {template && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Preview</h3>
          <div className="rounded-md border bg-background p-4 text-sm whitespace-pre-wrap break-words">
            {result || <span className="text-muted-foreground">Fill in values to see the result.</span>}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">Copy</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
