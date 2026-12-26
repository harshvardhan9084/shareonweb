'use client'

// Log to JSON — parses common log formats (Apache/Nginx combined, key=value,
// JSON lines) into structured JSON objects. All parsing happens with plain
// browser APIs in this tab; no log data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileJson } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type LogFormat = 'auto' | 'apache' | 'kv' | 'json'

interface ParsedLine {
  ok: boolean
  value?: Record<string, string>
  error?: string
}

function parseApache(line: string): Record<string, string> | null {
  // Combined log format:
  // host - user [date] "request" status bytes "referer" "user-agent"
  const re =
    /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]*)" (\d{3}) (\S+) "([^"]*)" "([^"]*)"$/
  const m = line.match(re)
  if (!m) return null
  return {
    host: m[1],
    ident: m[2],
    user: m[3],
    time: m[4],
    request: m[5],
    status: m[6],
    size: m[7],
    referer: m[8],
    userAgent: m[9],
  }
}

function parseKV(line: string): Record<string, string> | null {
  const out: Record<string, string> = {}
  // Match key=value where value may be quoted.
  const re = /(\w+)=("[^"]*"|'[^']*'|\S+)/g
  let m: RegExpExecArray | null
  let count = 0
  while ((m = re.exec(line)) !== null) {
    out[m[1]] = m[2].replace(/^["']|["']$/g, '')
    count++
  }
  return count > 0 ? out : null
}

function parseJSONLine(line: string): Record<string, string> | null {
  try {
    const obj = JSON.parse(line)
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      const flat: Record<string, string> = {}
      for (const [k, v] of Object.entries(obj)) {
        flat[k] = typeof v === 'string' ? v : JSON.stringify(v)
      }
      return flat
    }
    return null
  } catch {
    return null
  }
}

function parseLine(line: string, format: LogFormat): ParsedLine {
  const trimmed = line.trim()
  if (!trimmed) return { ok: false, error: 'empty' }
  if (format === 'apache') {
    const r = parseApache(trimmed)
    return r ? { ok: true, value: r } : { ok: false, error: 'Apache pattern mismatch' }
  }
  if (format === 'kv') {
    const r = parseKV(trimmed)
    return r ? { ok: true, value: r } : { ok: false, error: 'No key=value pairs found' }
  }
  if (format === 'json') {
    const r = parseJSONLine(trimmed)
    return r ? { ok: true, value: r } : { ok: false, error: 'Invalid JSON object' }
  }
  // auto
  const apache = parseApache(trimmed)
  if (apache) return { ok: true, value: apache }
  const kv = parseKV(trimmed)
  if (kv) return { ok: true, value: kv }
  const json = parseJSONLine(trimmed)
  if (json) return { ok: true, value: json }
  return { ok: false, error: 'Could not detect format' }
}

export function LogToJsonTool() {
  const [value, setValue] = useState('')
  const [format, setFormat] = useState<LogFormat>('auto')
  const [preview, setPreview] = useState('')
  const [settings, setSettings] = useToolSettings('log-to-json', {
    format: 'auto' as LogFormat,
  })

  const parsed = useMemo(() => {
    if (!value.trim()) {
      setPreview('')
      return []
    }
    const lines = value.split(/\r?\n/)
    const results = lines.map((l) => parseLine(l, settings.format))
    const okLines = results.filter((r) => r.ok && r.value)
    const out = okLines.map((r) => JSON.stringify(r.value))
    setPreview(out.join('\n'))
    return results
  }, [value, settings.format])

  const errorCount = parsed.filter((r) => !r.ok && r.error !== 'empty').length

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some log lines first.')
      return
    }
    if (errorCount > 0) {
      toast.warning(`${errorCount} line(s) could not be parsed.`)
    }
    if (!preview) {
      toast.error('No parseable lines found.')
    }
  }, [value, preview, errorCount])

  const download = useCallback(() => {
    if (!preview) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([preview], { type: 'application/json' })
    downloadBlob(blob, safeFilename('logs.json'))
  }, [preview])

  const handleFormatChange = useCallback(
    (v: string) => {
      const f = v as LogFormat
      setFormat(f)
      settings.format = f
    },
    [settings],
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your logs never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="log-input">Log lines</Label>
        <Textarea
          id="log-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={"127.0.0.1 - frank [10/Oct/2000:13:55:36 -0700] \"GET /apache_pb.gif HTTP/1.0\" 200 2326 \"http://www.example.com/start.html\" \"Mozilla/4.08 [en] (Win98; I ;Nav)\"\nuser_id=42 action=login status=ok\n{\"event\":\"click\",\"page\":\"/home\"}"}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="format-select">Format</Label>
        <Select value={format} onValueChange={handleFormatChange}>
          <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Auto-detect" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto-detect</SelectItem>
            <SelectItem value="apache">Apache/Nginx combined</SelectItem>
            <SelectItem value="kv">key=value</SelectItem>
            <SelectItem value="json">JSON lines</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <FileJson className="mr-2 h-4 w-4" />
        Parse logs
      </Button>

      {preview && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>JSON output</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(preview)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={download}
              >
                <Download className="mr-1 h-4 w-4" />
                Download
              </Button>
              <TwoStepClear
                onConfirm={() => {
                  setValue('')
                  setPreview('')
                }}
              />
            </div>
          </div>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm">
            {preview}
          </pre>
        </div>
      )}

      {errorCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {errorCount} line(s) could not be parsed. Check your input and format.
        </p>
      )}
    </div>
  )
}
