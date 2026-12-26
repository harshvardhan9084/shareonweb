'use client'

// INI Parser — converts INI text to JSON and regenerates clean INI.
// Everything runs client-side in this tab; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type IniValue = string | { [key: string]: string }

function parseIni(text: string): Record<string, IniValue> {
  const result: Record<string, IniValue> = {}
  let currentSection = ''

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';') || line.startsWith('#')) continue

    const sectionMatch = line.match(/^\[([^\]]+)\]$/)
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim()
      result[currentSection] = result[currentSection] ?? {}
      continue
    }

    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue

    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }

    if (currentSection) {
      ;(result[currentSection] as Record<string, string>)[key] = value
    } else {
      result[key] = value
    }
  }

  return result
}

function jsonToIni(data: Record<string, IniValue>): string {
  const lines: string[] = []

  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      lines.push(`${key}=${value}`)
    } else {
      lines.push(`[${key}]`)
      for (const [subKey, subValue] of Object.entries(value)) {
        lines.push(`${subKey}=${subValue}`)
      }
      lines.push('')
    }
  }

  return lines.join('\n').trim()
}

export function IniParserTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'json' | 'ini'>('json')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('ini-parser', { mode: 'json' as 'json' | 'ini' })

  const parsed = useMemo(() => {
    if (!input.trim()) return null
    try {
      return parseIni(input)
    } catch {
      toast.error('Could not parse INI input.')
      return null
    }
  }, [input])

  const output = useMemo(() => {
    if (!parsed) return ''
    return mode === 'json' ? JSON.stringify(parsed, null, 2) : jsonToIni(parsed)
  }, [parsed, mode])

  const handleModeChange = useCallback(
    (next: string) => {
      const m = (next === 'ini' ? 'ini' : 'json') as 'json' | 'ini'
      setMode(m)
      settings.mode = m
    },
    [settings]
  )

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet.')
      return
    }
    const ext = mode === 'json' ? 'json' : 'ini'
    const content = mode === 'json' ? output : output
    downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), safeFilename(`ini-output.${ext}`))
  }, [output, mode])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ini-input">INI input</Label>
        <Textarea
          id="ini-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="; Paste your INI here...\n[server]\nhost=localhost\nport=8080"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="space-y-2 min-w-[200px]">
          <Label htmlFor="output-mode">Output format</Label>
          <Select value={mode} onValueChange={handleModeChange}>
            <SelectTrigger id="output-mode" className="min-h-11 w-full">
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="ini">Clean INI</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end gap-2">
          <Button onClick={handleCopy} className="min-h-11" variant="outline" disabled={!output}>
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button onClick={handleDownload} className="min-h-11" variant="outline" disabled={!output}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          <Button onClick={handleClear} className="min-h-11" variant="ghost" aria-label="Clear input">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {output && (
        <div className="space-y-2">
          <Label htmlFor="ini-output">Result</Label>
          <pre
            id="ini-output"
            className="max-h-80 overflow-auto rounded-md border border-border bg-background p-3 text-sm font-mono whitespace-pre-wrap"
          >
            {output}
          </pre>
        </div>
      )}
    </div>
  )
}
