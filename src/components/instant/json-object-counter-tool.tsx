'use client'

// JSON Object Counter — parses a JSON document, counts every value type at
// every depth, shows a depth histogram, and lists the top 10 keys.
// All parsing happens in this tab with the browser's native JSON.parse.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {}

interface Counts {
  objects: number
  arrays: number
  strings: number
  numbers: number
  booleans: number
  nulls: number
}

interface DepthCount {
  depth: number
  objects: number
  arrays: number
  strings: number
  numbers: number
  booleans: number
  nulls: number
}

interface KeyCount {
  key: string
  count: number
}

interface Result {
  totals: Counts
  depths: DepthCount[]
  topKeys: KeyCount[]
}

interface ParseError {
  line: number
  column: number
  message: string
}

function countValue(value: unknown, depth: number, counts: Counts, depths: DepthCount[], keys: Map<string, number>): void {
  while (depths.length <= depth) {
    depths.push({ depth: depths.length, objects: 0, arrays: 0, strings: 0, numbers: 0, booleans: 0, nulls: 0 })
  }
  const d = depths[depth]

  if (value === null) {
    counts.nulls++
    d.nulls++
  } else if (Array.isArray(value)) {
    counts.arrays++
    d.arrays++
    for (const item of value) {
      countValue(item, depth + 1, counts, depths, keys)
    }
  } else if (typeof value === 'object') {
    counts.objects++
    d.objects++
    for (const [key, val] of Object.entries(value)) {
      keys.set(key, (keys.get(key) ?? 0) + 1)
      countValue(val, depth + 1, counts, depths, keys)
    }
  } else if (typeof value === 'string') {
    counts.strings++
    d.strings++
  } else if (typeof value === 'number') {
    counts.numbers++
    d.numbers++
  } else if (typeof value === 'boolean') {
    counts.booleans++
    d.booleans++
  }
}

function parseJson(text: string): { ok: true; result: Result } | { ok: false; error: ParseError } {
  try {
    const data = JSON.parse(text)
    const counts: Counts = { objects: 0, arrays: 0, strings: 0, numbers: 0, booleans: 0, nulls: 0 }
    const depths: DepthCount[] = []
    const keys = new Map<string, number>()
    countValue(data, 0, counts, depths, keys)
    const topKeys = Array.from(keys.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
    return { ok: true, result: { totals: counts, depths, topKeys } }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON'
    const posMatch = message.match(/position (\d+)/)
    let line = 1
    let column = 1
    if (posMatch) {
      const pos = Number(posMatch[1])
      const before = text.slice(0, pos)
      const lines = before.split('\n')
      line = lines.length
      column = lines[lines.length - 1].length + 1
    }
    return { ok: false, error: { line, column, message } }
  }
}

function formatSummary(result: Result): string {
  const t = result.totals
  const lines = [
    `JSON Object Counter Summary`,
    `Objects: ${t.objects}`,
    `Arrays: ${t.arrays}`,
    `Strings: ${t.strings}`,
    `Numbers: ${t.numbers}`,
    `Booleans: ${t.booleans}`,
    `Nulls: ${t.nulls}`,
    `Max depth: ${result.depths.length - 1}`,
    `Top keys:`,
  ]
  for (const k of result.topKeys) {
    lines.push(`  ${k.key}: ${k.count}`)
  }
  return lines.join('\n')
}

export function JsonObjectCounterTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [parseError, setParseError] = useState<ParseError | null>(null)

  const run = useCallback(() => {
    const text = value.trim()
    if (!text) {
      toast.error('Paste some JSON first.')
      return
    }
    const parsed = parseJson(text)
    if (parsed.ok) {
      setResult(parsed.result)
      setParseError(null)
      toast.success('JSON parsed successfully.')
    } else {
      setResult(null)
      setParseError(parsed.error)
      toast.error(`Invalid JSON at line ${parsed.error.line}, column ${parsed.error.column}.`)
    }
  }, [value])

  const maxDepth = useMemo(() => {
    if (!result) return 0
    return Math.max(...result.depths.map((d) => d.depth), 0)
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setResult(null)
    setParseError(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your JSON is parsed entirely in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON Document</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='{"user": {"name": "Ada", "age": 36}, "active": true, "tags": ["math", "code"], "meta": null}'
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Count</Button>
        <TwoStepClear
          question="Clear JSON input and results?"
          onErase={handleClear}
        />
      </div>

      {parseError && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Parse Error</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Line <Badge variant="outline">{parseError.line}</Badge> · Column <Badge variant="outline">{parseError.column}</Badge></p>
            <p className="text-muted-foreground">{parseError.message}</p>
          </CardContent>
        </Card>
      )}

      {result && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Per-Type Totals</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Objects</p>
                <p className="text-2xl font-bold">{result.totals.objects}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Arrays</p>
                <p className="text-2xl font-bold">{result.totals.arrays}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Strings</p>
                <p className="text-2xl font-bold">{result.totals.strings}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Numbers</p>
                <p className="text-2xl font-bold">{result.totals.numbers}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Booleans</p>
                <p className="text-2xl font-bold">{result.totals.booleans}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">Nulls</p>
                <p className="text-2xl font-bold">{result.totals.nulls}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Depth Histogram</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {result.depths.map((d) => {
                const total = d.objects + d.arrays + d.strings + d.numbers + d.booleans + d.nulls
                const maxTotal = Math.max(...result.depths.map((x) => x.objects + x.arrays + x.strings + x.numbers + x.booleans + x.nulls), 1)
                const width = (total / maxTotal) * 100
                return (
                  <div key={d.depth} className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Depth {d.depth}</span>
                      <span>{total} values</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top 10 Keys</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {result.topKeys.length === 0 ? (
                <p className="text-sm text-muted-foreground">No keys found.</p>
              ) : (
                result.topKeys.map((k, i) => (
                  <div key={k.key} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                    <span className="font-mono truncate">{k.key}</span>
                    <Badge variant="secondary">{k.count}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(formatSummary(result))}
            >
              Copy Summary
            </Button>
          </div>
        </>
      )}
    </div>
  )
}