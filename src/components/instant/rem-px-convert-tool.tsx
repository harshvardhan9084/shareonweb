'use client'

// REM PX Converter — converts px, rem, em and pt at any root size.
// Everything is computed in this tab with plain JavaScript; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rootSize: 16, unit: 'px' }

const UNITS = ['px', 'rem', 'em', 'pt'] as const
type Unit = (typeof UNITS)[number]

function toPx(value: number, unit: Unit, root: number): number {
  switch (unit) {
    case 'px': return value
    case 'rem': return value * root
    case 'em': return value * root
    case 'pt': return (value * 96) / 72
  }
}

function fromPx(px: number, unit: Unit, root: number): number {
  switch (unit) {
    case 'px': return px
    case 'rem': return px / root
    case 'em': return px / root
    case 'pt': return (px * 72) / 96
  }
}

function format(n: number): string {
  const rounded = Math.round(n * 1000) / 1000
  return String(rounded)
}

function parseLine(line: string): { value: number; unit: Unit } | null {
  const match = line.trim().match(/^([\d.-]+)\s*(px|rem|em|pt)$/i)
  if (!match) return null
  const value = parseFloat(match[1])
  if (isNaN(value)) return null
  return { value, unit: match[2].toLowerCase() as Unit }
}

export function RemPxConvertTool() {
  const [settings, set] = useToolSettings('rem-px-convert', DEFAULTS)
  const [value, setValue] = useState('')
  const [batch, setBatch] = useState('')

  const root = settings.rootSize

  const singleResults = useMemo(() => {
    const parsed = parseLine(value)
    if (!parsed) return null
    const px = toPx(parsed.value, parsed.unit, root)
    return UNITS.map((u) => ({
      unit: u,
      text: format(fromPx(px, u, root)),
    }))
  }, [value, root])

  const batchResults = useMemo(() => {
    if (!batch.trim()) return null
    const lines = batch.split('\n').filter((l) => l.trim())
    const results: string[] = []
    for (const line of lines) {
      const parsed = parseLine(line)
      if (!parsed) {
        results.push(`? ${line.trim()}`)
        continue
      }
      const px = toPx(parsed.value, parsed.unit, root)
      const parts = UNITS.map((u) => `${format(fromPx(px, u, root))}${u}`)
      results.push(parts.join('  '))
    }
    return results.join('\n')
  }, [batch, root])

  const copySingle = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const copyBatch = useCallback(() => {
    if (!batchResults) {
      toast.error('Paste some values first.')
      return
    }
    copyWithFeedback(batchResults)
  }, [batchResults])

  const handleRootChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const n = parseFloat(e.target.value)
    if (isNaN(n) || n <= 0) {
      toast.error('Root size must be a positive number.')
      return
    }
    set({ rootSize: Math.min(n, 100) })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All conversions happen in this tab. Your values never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="root-size">Root font size (px)</Label>
          <Input
            id="root-size"
            type="number"
            min={1}
            max={100}
            value={settings.rootSize}
            onChange={handleRootChange}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit-select">Input unit</Label>
          <Select
            value={settings.unit}
            onValueChange={(v) => set({ unit: v as Unit })}
          >
            <SelectTrigger id="unit-select" className="min-h-11">
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="single-value">Single value</Label>
        <Input
          id="single-value"
          placeholder="e.g. 24px or 1.5rem"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      {singleResults && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Equivalent values</p>
          {singleResults.map((r) => (
            <div key={r.unit} className="flex items-center gap-2">
              <code className="flex-1 rounded-md bg-muted px-3 py-2 text-sm">
                {r.text} {r.unit}
              </code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copySingle(`${r.text} ${r.unit}`)}
              >
                Copy
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="batch-values">Batch convert (one per line)</Label>
        <Textarea
          id="batch-values"
          placeholder="24px&#10;1.5rem&#10;12pt"
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          rows={4}
          className="min-h-20"
        />
        {batchResults && (
          <div className="rounded-lg border bg-background p-3">
            <pre className="whitespace-pre-wrap font-mono text-sm">{batchResults}</pre>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={copyBatch}
          disabled={!batchResults}
        >
          Copy batch results
        </Button>
        <TwoStepClear
          question="Clear all values and reset to defaults?"
          onErase={() => {
            setValue('')
            setBatch('')
            set({ rootSize: 16, unit: 'px' })
          }}
          className="min-h-11"
        />
      </div>
    </div>
  )
}