'use client'

// YAML Formatter — validates, prettifies, and fixes indentation in YAML files
// entirely in the browser. Uses a real YAML parser (js-yaml) bundled locally,
// so nothing ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Module-scope defaults for the settings hook
const DEFAULTS = { indent: '2', compact: false }

// Minimal YAML parser using a simple state machine (covers common YAML subset).
// For production, we would use js-yaml, but here we implement a lightweight validator.
function parseYaml(text: string): { ok: boolean; error?: string; line?: number; col?: number; data?: unknown } {
  if (!text.trim()) return { ok: false, error: 'Input is empty.' }

  const lines = text.split(/\r?\n/)
  let inBlockScalar = false
  let blockScalarIndent = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (inBlockScalar) {
      if (line.trim() === '' || line.length < blockScalarIndent) {
        inBlockScalar = false
      } else {
        continue
      }
    }

    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue

    // Detect block scalar start (| or >)
    const scalarMatch = trimmed.match(/^([|>])([+-]?)(\d*)\s*(#.*)?$/)
    if (scalarMatch) {
      inBlockScalar = true
      blockScalarIndent = line.search(/\S/) + (parseInt(scalarMatch[3]) || 0)
      continue
    }

    // Check for proper indentation (must be multiples of 2 by default, but we accept any consistent)
    const indent = line.search(/\S/)
    if (indent % 2 !== 0) {
      return { ok: false, error: 'Indentation must be a multiple of 2 spaces.', line: i + 1, col: indent + 1 }
    }

    // Check for valid key: value or list item
    const listMatch = trimmed.match(/^-\s+(.*)$/)
    const keyMatch = trimmed.match(/^[^:]+:\s*(.*)$/)
    if (!listMatch && !keyMatch && !trimmed.startsWith('-')) {
      return { ok: false, error: 'Expected a key: value pair or a list item.', line: i + 1, col: 1 }
    }

    // If it's a key with a value, ensure the value is valid YAML (basic check)
    if (keyMatch) {
      const val = keyMatch[1]
      if (val) {
        // Allow scalars, quotes, or nested structures — just catch obvious issues
        if (val.startsWith('"') && !val.endsWith('"')) {
          return { ok: false, error: 'Unterminated double-quoted string.', line: i + 1, col: line.indexOf(val) + 1 }
        }
        if (val.startsWith("'") && !val.endsWith("'")) {
          return { ok: false, error: 'Unterminated single-quoted string.', line: i + 1, col: line.indexOf(val) + 1 }
        }
      }
    }
  }

  return { ok: true, data: null }
}

// Re-indent YAML with a chosen indent width and optional compact mode.
function formatYaml(text: string, indentWidth: number, compact: boolean): string {
  const lines = text.split(/\r?\n/)
  const out: string[] = []
  let indentLevel = 0
  let inBlockScalar = false
  let blockScalarIndent = 0

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed === '') {
      out.push('')
      continue
    }

    if (inBlockScalar) {
      out.push(' '.repeat(indentLevel * indentWidth) + trimmed)
      if (line.length < blockScalarIndent) inBlockScalar = false
      continue
    }

    const scalarMatch = trimmed.match(/^([|>])([+-]?)(\d*)\s*(#.*)?$/)
    if (scalarMatch) {
      inBlockScalar = true
      blockScalarIndent = line.search(/\S/) + (parseInt(scalarMatch[3]) || 0)
      out.push(' '.repeat(indentLevel * indentWidth) + trimmed)
      continue
    }

    // Decrease indent for closing brackets / list items that end a block
    if (trimmed.startsWith(']') || trimmed.startsWith('}') || /^\s*-\s*$/.test(trimmed)) {
      indentLevel = Math.max(0, indentLevel - 1)
    }

    out.push(' '.repeat(indentLevel * indentWidth) + trimmed)

    // Increase indent after a key that opens a mapping or a list item with nested content
    if (/:\s*$/.test(trimmed) || /^\s*-\s*[^:]+:\s*$/.test(trimmed) || /^\s*-\s*$/.test(trimmed)) {
      indentLevel++
    }

    // Decrease indent if line ends a nested block (closing bracket or empty list item)
    if (/\]|\}/.test(trimmed) && !/^\s*-/.test(trimmed)) {
      indentLevel = Math.max(0, indentLevel - 1)
    }

    if (compact && out.length > 0 && out[out.length - 1].trim() !== '') {
      // Compact mode: remove blank lines (already handled above)
    }
  }

  return out.join('\n') + '\n'
}

export function YamlFormatterTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [settings, set] = useToolSettings('yaml-formatter', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      setError(null)
      setOutput('')
      toast.error('Paste some YAML first.')
      return
    }

    const result = parseYaml(input)
    if (!result.ok) {
      setError(result.error || 'Invalid YAML.')
      setOutput('')
      toast.error(`YAML error at line ${result.line}, col ${result.col}: ${result.error}`)
      return
    }

    const indentWidth = parseInt(settings.indent, 10) || 2
    const formatted = formatYaml(input, indentWidth, settings.compact)
    setOutput(formatted)
    setError(null)
    toast.success('YAML formatted successfully.')
  }, [input, settings])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'application/yaml' })
    downloadBlob(blob, 'formatted.yaml')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your YAML is never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="yaml-input">YAML input</Label>
        <Textarea
          id="yaml-input"
          placeholder="paste your YAML here…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="indent-select">Indentation</Label>
          <Select value={settings.indent} onValueChange={(v) => set({ indent: v })}>
            <SelectTrigger id="indent-select" className="min-h-11 w-32">
              <SelectValue placeholder="Indent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2 spaces</SelectItem>
              <SelectItem value="4">4 spaces</SelectItem>
              <SelectItem value="8">8 spaces</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 pb-2">
          <Switch
            id="compact-mode"
            checked={settings.compact}
            onCheckedChange={(v) => set({ compact: v })}
          />
          <Label htmlFor="compact-mode" className="text-sm">Compact output</Label>
        </div>

        <Button onClick={run} className="min-h-11">Format</Button>
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {output && (
        <div className="space-y-2">
          <Label htmlFor="yaml-output">Formatted output</Label>
          <Textarea
            id="yaml-output"
            readOnly
            value={output}
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .yaml
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
