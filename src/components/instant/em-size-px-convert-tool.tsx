'use client'

// Em to PX Converter — converts em, rem, and percentage values to pixels
// based on a configurable base font size. Everything is computed locally
// with plain browser APIs; no data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { baseSize: 16 }

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

function parseNumber(s: string): number | null {
  const t = s.trim()
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function fmt(n: number): string {
  return (Math.round(n * 10000) / 10000).toString()
}

export function EmSizePxConvertTool() {
  const [settings, set] = useToolSettings('em-size-px-convert', DEFAULTS)

  const [em, setEm] = useState('')
  const [rem, setRem] = useState('')
  const [pct, setPct] = useState('')

  const base = clamp(settings.baseSize, 1, 200)

  const emNum = parseNumber(em)
  const remNum = parseNumber(rem)
  const pctNum = parseNumber(pct)

  const rows = useMemo(() => {
    const out: { unit: string; value: string; px: string }[] = []

    if (emNum !== null) {
      const px = emNum * base
      out.push({
        unit: 'em',
        value: em.trim(),
        px: fmt(px),
      })
      out.push({
        unit: 'rem',
        value: fmt(emNum),
        px: fmt(px),
      })
      out.push({
        unit: '%',
        value: fmt(emNum * 100),
        px: fmt(px),
      })
    }

    if (remNum !== null && emNum === null) {
      const px = remNum * base
      out.push({
        unit: 'rem',
        value: rem.trim(),
        px: fmt(px),
      })
      out.push({
        unit: 'em',
        value: fmt(remNum),
        px: fmt(px),
      })
      out.push({
        unit: '%',
        value: fmt(remNum * 100),
        px: fmt(px),
      })
    }

    if (pctNum !== null && emNum === null && remNum === null) {
      const px = (pctNum / 100) * base
      out.push({
        unit: '%',
        value: pct.trim(),
        px: fmt(px),
      })
      out.push({
        unit: 'em',
        value: fmt(pctNum / 100),
        px: fmt(px),
      })
      out.push({
        unit: 'rem',
        value: fmt(pctNum / 100),
        px: fmt(px),
      })
    }

    return out
  }, [emNum, remNum, pctNum, em, rem, pct, base])

  const copyTsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Enter a value in at least one unit first.')
      return
    }
    const header = 'Unit\tValue\tPixels'
    const body = rows.map((r) => `${r.unit}\t${r.value}\t${r.px}`).join('\n')
    void copyWithFeedback(`${header}\n${body}`)
  }, [rows])

  const handleBaseChange = useCallback(
    (v: string) => {
      const n = Number(v)
      if (Number.isFinite(n) && n >= 1) {
        set({ baseSize: Math.min(n, 200) })
      }
    },
    [set],
  )

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversions happen in your browser. Your values never leave this device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="em-input">Em value</Label>
          <Input
            id="em-input"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 1.5"
            value={em}
            onChange={(e) => {
              setEm(e.target.value)
              if (e.target.value) {
                setRem('')
                setPct('')
              }
            }}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="rem-input">Rem value</Label>
          <Input
            id="rem-input"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 2"
            value={rem}
            onChange={(e) => {
              setRem(e.target.value)
              if (e.target.value) {
                setEm('')
                setPct('')
              }
            }}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pct-input">Percentage value</Label>
          <Input
            id="pct-input"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 150"
            value={pct}
            onChange={(e) => {
              setPct(e.target.value)
              if (e.target.value) {
                setEm('')
                setRem('')
              }
            }}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="base-select">Base font size</Label>
          <Select value={String(base)} onValueChange={handleBaseChange}>
            <SelectTrigger id="base-select" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[12, 14, 16, 18, 20, 24].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}px
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Pixels</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground">
                  Enter a value in any unit to see conversions.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{r.unit}</TableCell>
                  <TableCell>{r.value}</TableCell>
                  <TableCell>{r.px}px</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={copyTsv} variant="outline" className="min-h-11 flex-1">
          Copy table as TSV
        </Button>
      </div>
    </div>
  )
}
