'use client'

// REM PX Converter — converts px, rem, em, and pt at any root font size.
// All math is done locally in the browser; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Unit = 'px' | 'rem' | 'em' | 'pt'

const UNITS: Unit[] = ['px', 'rem', 'em', 'pt']

function toPx(value: number, unit: Unit, root: number): number {
  switch (unit) {
    case 'px': return value
    case 'rem': return value * root
    case 'em': return value * root
    case 'pt': return value * (16 / 12)
  }
}

function fromPx(px: number, unit: Unit, root: number): number {
  switch (unit) {
    case 'px': return px
    case 'rem': return px / root
    case 'em': return px / root
    case 'pt': return px * (12 / 16)
  }
}

export function RemPxConvertTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<Unit>('px')
  const [copied, setCopied] = useState<Unit | null>(null)
  const [settings, setSettings] = useToolSettings('rem-px-convert', { root: '16' })

  const root = useMemo(() => {
    const n = parseFloat(settings.root)
    return Number.isFinite(n) && n > 0 ? n : 16
  }, [settings.root])

  const num = useMemo(() => {
    const n = parseFloat(value)
    return Number.isFinite(n) ? n : null
  }, [value])

  const results = useMemo(() => {
    if (num === null) return null
    const px = toPx(num, unit, root)
    const out: Record<Unit, string> = { px: '', rem: '', em: '', pt: '' }
    for (const u of UNITS) {
      const v = fromPx(px, u, root)
      out[u] = Number.isInteger(v) ? String(v) : parseFloat(v.toFixed(4)).toString()
    }
    return out
  }, [num, unit, root])

  const handleCopy = useCallback((u: Unit) => {
    if (!results) return
    copyWithFeedback(results[u])
    setCopied(u)
    setTimeout(() => setCopied(null), 1500)
  }, [results])

  const handleDownload = useCallback(() => {
    if (!results) return
    const lines = UNITS.map(u => `${u}: ${results[u]}`).join('\n')
    const name = safeFilename(`rem-px-${value}${unit}-root-${root}px.txt`)
    downloadBlob(new Blob([lines], { type: 'text/plain' }), name)
    toast.success('Downloaded results.')
  }, [results, value, unit, root])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Cleared.')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="px-value">Value</Label>
          <Input
            id="px-value"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 24"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit-select">Source unit</Label>
          <Select value={unit} onValueChange={(v) => setUnit(v as Unit)}>
            <SelectTrigger id="unit-select" className="min-h-11 w-full">
              <SelectValue placeholder="Unit" />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map(u => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="root-size">Root font size (px)</Label>
        <Input
          id="root-size"
          type="number"
          inputMode="decimal"
          min="1"
          value={settings.root}
          onChange={(e) => setSettings({ root: e.target.value })}
          className="min-h-11 max-w-xs"
        />
        <p className="text-xs text-muted-foreground">Browser default is 16px. Used for rem and em conversions.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => { if (num === null) toast.error('Enter a valid number first.') }}
          className="min-h-11"
          disabled={num === null}
        >
          Convert
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {results && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Results ({value}{unit} at {root}px root)</h3>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {UNITS.map(u => (
              <div key={u} className="flex items-center gap-2 rounded-md border bg-background p-3">
                <span className="w-10 text-sm font-medium text-muted-foreground">{u}</span>
                <code className="flex-1 break-all text-sm">{results[u]}</code>
                <Button variant="outline" size="sm" className="min-h-11 min-w-11" onClick={() => handleCopy(u)} aria-label={`Copy ${u} result`}>
                  {copied === u ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
