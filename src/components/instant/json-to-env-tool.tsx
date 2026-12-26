'use client'

// JSON to ENV — Flattens nested JSON into .env-style KEY=value lines.
// All parsing and flattening happens locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonToEnvTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('json-to-env-settings-v1', { prefix: '' })

  const flatten = useCallback((obj: Record<string, unknown>, prefix = ''): Record<string, string> => {
    const out: Record<string, string> = {}
    for (const [key, val] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key
      if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
        Object.assign(out, flatten(val as Record<string, unknown>, fullKey))
      } else {
        out[fullKey] = typeof val === 'string' ? val : JSON.stringify(val)
      }
    }
    return out
  }, [])

  const result = useMemo(() => {
    if (!value.trim()) return ''
    try {
      const parsed = JSON.parse(value)
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Must be an object')
      }
      const flat = flatten(parsed as Record<string, unknown>)
      const lines = Object.entries(flat).map(([k, v]) => {
        const prefixed = settings.prefix ? `${settings.prefix}${k}` : k
        return `${prefixed}=${v}`
      })
      return lines.join('\n')
    } catch {
      return ''
    }
  }, [value, settings.prefix, flatten])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter valid JSON first.')
      return
    }
    downloadBlob(result, safeFilename('converted.env'), 'text/plain')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='{"name": "Alice", "db": {"host": "localhost", "port": 5432}}'
          className="min-h-40 font-mono text-sm"
          aria-describedby="json-hint"
        />
        <p id="json-hint" className="text-xs text-muted-foreground">Paste or type JSON — nested keys become dot notation.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="env-prefix">Key prefix (optional)</Label>
        <input
          id="env-prefix"
          type="text"
          value={settings.prefix}
          onChange={(e) => settings.set({ prefix: e.target.value })}
          placeholder="APP_"
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            if (!result) {
              toast.error('Enter valid JSON first.')
              return
            }
            copyWithFeedback(result)
          }}
          className="min-h-11"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download .env
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setValue('')
            toast.success('Cleared input.')
          }}
          className="min-h-11"
          aria-label="Clear input"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="env-output">Output</Label>
          {result && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
              <Check className="h-3 w-3" />
              Ready
            </span>
          )}
        </div>
        <Textarea
          id="env-output"
          readOnly
          value={result}
          placeholder="Converted KEY=value lines appear here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
    </div>
  )
}