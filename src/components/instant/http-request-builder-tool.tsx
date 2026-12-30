'use client'

// HTTP Request Builder — composes a fetch() call from user input and
// generates a ready-to-paste async/await snippet. All parsing and
// generation happens in the browser; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  method: 'GET',
  url: 'https://api.example.com/users',
  body: '{\n  "name": "Ada",\n  "role": "admin"\n}'
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

interface HeaderRow {
  key: string
  value: string
}

function isValidJson(text: string): boolean {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

export function HttpRequestBuilderTool() {
  const [settings, set] = useToolSettings('http-request-builder', DEFAULTS)
  const [headers, setHeaders] = useState<HeaderRow[]>([{ key: 'Content-Type', value: 'application/json' }])

  const parsedUrl = useMemo(() => {
    try {
      return new URL(settings.url)
    } catch {
      return null
    }
  }, [settings.url])

  const queryPreview = useMemo(() => {
    if (!parsedUrl) return '(invalid URL)'
    const params = new URLSearchParams(parsedUrl.search)
    return params.toString() ? `?${params.toString()}` : '(no query string)'
  }, [parsedUrl])

  const bodyInvalid = useMemo(() => {
    if (!settings.body.trim()) return false
    return !isValidJson(settings.body)
  }, [settings.body])

  const generateSnippet = useCallback((): string => {
    const method = settings.method
    const url = settings.url.trim()

    const headerLines = headers
      .filter((h) => h.key.trim() && h.value.trim())
      .map((h) => `    '${h.key.trim()}': '${h.value.trim()}'`)
      .join(',\n')

    const hasBody = ['POST', 'PUT', 'PATCH'].includes(method) && settings.body.trim()
    const bodyLine = hasBody ? `    body: JSON.stringify(${settings.body.trim()}),\n` : ''

    return `async function makeRequest() {\n  try {\n    const res = await fetch('${url}', {\n      method: '${method}',\n${headerLines ? `    headers: {\n${headerLines}\n    },\n` : ''}${bodyLine}    });\n\n    if (!res.ok) {\n      throw new Error('HTTP error ' + res.status + '!');\n    }\n\n    const data = await res.json();\n    console.log(data);\n    return data;\n  } catch (error) {\n    console.error('Request failed:', error);\n    throw error;\n  }\n}`
  }, [settings.method, settings.url, settings.body, headers])

  const snippet = useMemo(() => generateSnippet(), [generateSnippet])

  const updateHeader = useCallback((index: number, field: 'key' | 'value', value: string) => {
    setHeaders((prev) => prev.map((h, i) => (i === index ? { ...h, [field]: value } : h)))
  }, [])

  const addHeader = useCallback(() => {
    setHeaders((prev) => [...prev, { key: '', value: '' }])
  }, [])

  const removeHeader = useCallback((index: number) => {
    setHeaders((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleCopy = useCallback(() => {
    if (!settings.url.trim()) {
      toast.error('Please enter a URL first.')
      return
    }
    if (!parsedUrl) {
      toast.error('Please enter a valid URL.')
      return
    }
    if (bodyInvalid) {
      toast.error('Fix invalid JSON before copying.')
      return
    }
    copyWithFeedback(snippet)
  }, [settings.url, parsedUrl, bodyInvalid, snippet])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your URL, headers, and body never leave your device." />

      {/* Method + URL */}
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <div className="space-y-2">
            <Label htmlFor="method-select">Method</Label>
            <Select value={settings.method} onValueChange={(v) => set({ method: v })}>
              <SelectTrigger id="method-select" className="min-h-11 w-full">
                <span>{settings.method}</span>
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="url-input">URL</Label>
            <Input
              id="url-input"
              value={settings.url}
              onChange={(e) => set({ url: e.target.value })}
              placeholder="https://api.example.com/data"
              className="min-h-11 font-mono"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Serialized: <code className="font-mono">{queryPreview}</code>
        </p>
      </div>

      {/* Headers */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Headers</Label>
          <Button variant="outline" size="sm" onClick={addHeader} className="min-h-11">
            <Plus className="size-4" /> Add
          </Button>
        </div>
        {headers.map((header, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_44px]">
            <Input
              value={header.key}
              onChange={(e) => updateHeader(i, 'key', e.target.value)}
              placeholder="Header name"
              className="min-h-11 font-mono"
              aria-label={`Header ${i + 1} name`}
            />
            <Input
              value={header.value}
              onChange={(e) => updateHeader(i, 'value', e.target.value)}
              placeholder="Value"
              className="min-h-11 font-mono"
              aria-label={`Header ${i + 1} value`}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeHeader(i)}
              className="min-h-11 min-w-11"
              aria-label={`Remove header ${i + 1}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>

      {/* JSON Body */}
      <div className="space-y-2">
        <Label htmlFor="body-textarea">JSON Body (optional)</Label>
        <Textarea
          id="body-textarea"
          value={settings.body}
          onChange={(e) => set({ body: e.target.value })}
          rows={6}
          placeholder='{\n  "key": "value"\n}'
          className={`min-h-32 font-mono text-sm ${bodyInvalid ? 'border-red-500 text-red-600 focus-visible:ring-red-500' : ''}`}
        />
        {bodyInvalid && (
          <p className="text-xs text-red-600">Invalid JSON syntax — fix it to generate a valid snippet.</p>
        )}
      </div>

      {/* Generated Snippet */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="snippet-output">Generated fetch() snippet</Label>
          <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">
            Copy
          </Button>
        </div>
        <pre
          id="snippet-output"
          className="max-h-72 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed"
        >
          <code>{snippet}</code>
        </pre>
      </div>
    </div>
  )
}
