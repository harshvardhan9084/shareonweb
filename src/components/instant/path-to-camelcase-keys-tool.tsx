'use client'

// Path to CamelCase Keys — converts nested JSON keys from snake_case, kebab-case,
// or dot notation into camelCase. Runs entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {}

function toCamelCase(key: string): string {
  const parts = key.split(/[_.\-\s]+/)
  if (parts.length === 1) return key
  return parts[0] + parts.slice(1).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('')
}

function convertKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => convertKeys(item))
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value)) {
      const newKey = /^\d+$/.test(key) ? key : toCamelCase(key)
      result[newKey] = convertKeys(val)
    }
    return result
  }
  return value
}

export function PathToCamelcaseKeysTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [settings, set] = useToolSettings('path-to-camelcase-keys', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      setError('')
      setOutput('')
      toast.error('Paste a JSON object or key paths first.')
      return
    }

    try {
      const parsed = JSON.parse(input)
      const converted = convertKeys(parsed)
      setOutput(JSON.stringify(converted, null, 2))
      setError('')
    } catch {
      const lines = input.split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length > 0 && lines.every((l) => !l.includes('{') && !l.includes('}'))) {
        const converted = lines.map((line) => {
          const parts = line.split('.')
          return parts.map((p) => /^\d+$/.test(p) ? p : toCamelCase(p)).join('.')
        })
        setOutput(converted.join('\n'))
        setError('')
      } else {
        setError('Invalid JSON — check your syntax.')
        setOutput('')
        toast.error('Invalid JSON input.')
      }
    }
  }, [input])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([output], { type: 'application/json' })
    downloadBlob(blob, 'camelcase-keys.json')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'{\n  "first_name": "Ada",\n  "user_profile": {\n    "email_address": "ada@example.com"\n  }\n}'}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setInput(''); setOutput(''); setError('') }}
        />
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">{error}</p>
      )}
      {output && (
        <div className="space-y-2">
          <Label htmlFor="json-output">CamelCase output</Label>
          <Textarea
            id="json-output"
            value={output}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => copyWithFeedback(output)} className="min-h-11">
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              Download .json
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}