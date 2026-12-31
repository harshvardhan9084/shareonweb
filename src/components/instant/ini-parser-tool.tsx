'use client'

// INI Parser — parse INI files into JSON and regenerate clean INI.
// Everything runs in this tab; input never leaves your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { output: 'json' }

function parseIni(text: string): Record<string, Record<string, string>> {
  const result: Record<string, Record<string, string>> = {}
  let section = ''
  const lines = text.split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';') || line.startsWith('#')) continue
    const sectionMatch = line.match(/^\[([^\]]+)\]$/)
    if (sectionMatch) {
      section = sectionMatch[1].trim()
      if (!result[section]) result[section] = {}
      continue
    }
    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue
    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    const dest = section ? result[section] : result['']
    if (!dest) result[''] = {}
    const target = section ? result[section] : result['']
    target[key] = value
  }
  return result
}

function iniToJson(text: string): string {
  const parsed = parseIni(text)
  return JSON.stringify(parsed, null, 2)
}

function jsonToIni(text: string): string {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON input')
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('JSON must be an object')
  }
  const obj = data as Record<string, unknown>
  const lines: string[] = []
  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      lines.push(`[${key}]`)
      const sub = value as Record<string, unknown>
      for (const [k, v] of Object.entries(sub)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          lines.push(`${k}=${v}`)
        }
      }
    } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      lines.push(`${key}=${value}`)
    }
  }
  return lines.join('\n')
}

function generateIni(text: string): string {
  const parsed = parseIni(text)
  const lines: string[] = []
  for (const [section, entries] of Object.entries(parsed)) {
    if (section) lines.push(`[${section}]`)
    for (const [key, value] of Object.entries(entries)) {
      lines.push(`${key}=${value}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

export function IniParserTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('ini-parser', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste or type some INI or JSON first.')
      setOutput('')
      return
    }
    try {
      const result =
        settings.output === 'json'
          ? (trimmed.startsWith('{') ? JSON.stringify(JSON.parse(trimmed), null, 2) : iniToJson(trimmed))
          : (trimmed.startsWith('{') ? jsonToIni(trimmed) : generateIni(trimmed))
      setOutput(result)
      if (!result) toast.error('No parseable content found.')
    } catch {
      toast.error(settings.output === 'json' ? 'Could not parse INI input.' : 'Could not generate INI from JSON.')
      setOutput('')
    }
  }, [input, settings.output])

  const downloadFile = useCallback(() => {
    if (!output) return
    const ext = settings.output === 'json' ? 'json' : 'ini'
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ini-output.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }, [output, settings.output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ini-input">Input INI or JSON</Label>
        <Textarea
          id="ini-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="[section]\nkey = value\n; comment"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="output-format">Output format</Label>
        <Select value={settings.output} onValueChange={(v) => set({ output: v })}>
          <SelectTrigger id="output-format" className="min-h-11">
            <span>{settings.output === 'json' ? 'JSON' : 'INI'}</span>
          </SelectTrigger>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 flex-1">Convert</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setInput(''); setOutput('') }}
        />
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="ini-output">Result</Label>
          <Textarea
            id="ini-output"
            value={output}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(output)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={downloadFile}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}