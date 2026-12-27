'use client'

// Log to JSON — parses common log formats (Apache combined, key=value,
// timestamped messages) into structured JSON lines. All parsing happens
// locally in the browser using plain string and regex operations.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { format: 'apache' }

const FORMATS = [
  { value: 'apache', label: 'Apache combined' },
  { value: 'keyvalue', label: 'key=value pairs' },
  { value: 'timestamp', label: 'Timestamped message' },
]

function parseApache(line: string): Record<string, string | number | null> | null {
  const re = /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]+)" (\d{3}) (\d+|-) "([^"]*)" "([^"]*)"$/
  const m = line.match(re)
  if (!m) return null
  const [ip, ident, user, time, request, status, bytes, referer, ua] = m.slice(1)
  return {
    ip,
    ident: ident === '-' ? null : ident,
    user: user === '-' ? null : user,
    time,
    request,
    status: Number(status),
    bytes: bytes === '-' ? null : Number(bytes),
    referer: referer || null,
    userAgent: ua || null,
  }
}

function parseKeyValue(line: string): Record<string, string> | null {
  const re = /(\w+)=("[^"]*"|\S+)/g
  const out: Record<string, string> = {}
  let m
  let found = false
  while ((m = re.exec(line)) !== null) {
    found = true
    out[m[1]] = m[2].replace(/^"|"$/g, '')
  }
  return found ? out : null
}

function parseTimestamp(line: string): Record<string, string> | null {
  const re = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?) (.*)$/
  const m = line.match(re)
  if (!m) return null
  return { timestamp: m[1], message: m[2] }
}

export function LogToJsonTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('log-to-json', DEFAULTS)

  const parseLine = useCallback((line: string): Record<string, string | number | null> | null => {
    switch (settings.format) {
      case 'apache': return parseApache(line)
      case 'keyvalue': return parseKeyValue(line)
      case 'timestamp': return parseTimestamp(line)
      default: return null
    }
  }, [settings.format])

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some log lines first.')
      setResult('')
      return
    }
    const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const parsed = lines.map(parseLine)
    const invalid = parsed.filter(p => p === null).length
    if (invalid === lines.length) {
      toast.error('No lines matched the selected format.')
      setResult('')
      return
    }
    const valid = parsed.filter((p): p is Record<string, string | number | null> => p !== null)
    const json = valid.map(obj => JSON.stringify(obj))
    setResult(json.join('\n'))
    if (invalid > 0) {
      toast.warning(`${invalid} line(s) skipped — didn't match format.`)
    } else {
      toast.success(`Parsed ${valid.length} line(s).`)
    }
  }, [input, parseLine])

  const outputBlob = useMemo(() => {
    if (!result) return null
    return new Blob([result], { type: 'application/json' })
  }, [result])

  const handleDownload = useCallback(() => {
    if (!outputBlob) return
    downloadBlob(outputBlob, 'logs.json')
  }, [outputBlob])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing happens in this tab. Your logs never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="log-format">Log format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="log-format" className="min-h-11 w-full sm:w-auto">
            <SelectValue placeholder="Choose format" />
          </SelectTrigger>
          <SelectContent>
            {FORMATS.map(f => (
              <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="log-input">Log lines</Label>
        <Textarea
          id="log-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste log lines here — one per line…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Parse to JSON</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 font-mono text-xs">{result}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download .json
            </Button>
            {outputBlob && (
              <DownloadAllButton files={[{ name: 'logs.json', blob: outputBlob }]} archiveName="logs.zip" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
