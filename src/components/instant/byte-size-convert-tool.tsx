'use client'

// Byte Size Converter — converts between bytes, KB, MiB, GB with binary or decimal bases.
// Everything is computed locally with plain arithmetic; no network or server involvement.

import { useCallback, useMemo, useState } from 'react'
import { Binary, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = ['B', 'KB', 'KiB', 'MB', 'MiB', 'GB', 'GiB'] as const

type Unit = (typeof UNITS)[number]

const FACTORS: Record<Unit, number> = {
  B: 0,
  KB: 1,
  KiB: 1,
  MB: 2,
  MiB: 2,
  GB: 3,
  GiB: 3,
}

const BASE: Record<Unit, number> = {
  B: 1000,
  KB: 1000,
  KiB: 1024,
  MB: 1000,
  MiB: 1024,
  GB: 1000,
  GiB: 1024,
}

export function ByteSizeConvertTool() {
  const [value, setValue] = useState('')
  const [fromUnit, setFromUnit] = useState<Unit>('KB')
  const [toUnit, setToUnit] = useState<Unit>('MB')
  const [settings, setSettings] = useToolSettings('byte-size-convert', { binary: false })

  const result = useMemo(() => {
    const num = Number(value)
    if (!value || Number.isNaN(num) || num < 0) return null
    const fromBase = settings.binary && fromUnit !== 'B' ? 1024 : BASE[fromUnit]
    const toBase = settings.binary && toUnit !== 'B' ? 1024 : BASE[toUnit]
    const bytes = num * Math.pow(fromBase, FACTORS[fromUnit])
    return bytes / Math.pow(toBase, FACTORS[toUnit])
  }, [value, fromUnit, toUnit, settings.binary])

  const handleConvert = useCallback(() => {
    if (!value.trim()) {
      toast.error('Enter a number first.')
      return
    }
    const num = Number(value)
    if (Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
      toast.error('Enter a valid positive number.')
      return
    }
    if (result === null) {
      toast.error('Could not compute.')
      return
    }
    toast.success('Converted!')
  }, [value, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="byte-value">Value</Label>
        <Input
          id="byte-value"
          type="number"
          min="0"
          step="any"
          placeholder="e.g. 1024"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="from-unit">From</Label>
          <Select value={fromUnit} onValueChange={(v) => setFromUnit(v as Unit)}>
            <SelectTrigger id="from-unit" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="to-unit">To</Label>
          <Select value={toUnit} onValueChange={(v) => setToUnit(v as Unit)}>
            <SelectTrigger id="to-unit" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-md border p-3">
        <div className="flex items-center gap-2">
          <Binary className="h-4 w-4 text-muted-foreground" />
          <Label htmlFor="binary-toggle" className="text-sm font-normal">Use binary base</Label>
        </div>
        <Switch
          id="binary-toggle"
          checked={settings.binary}
          onCheckedChange={(v) => setSettings(v)}
          className="min-h-11 min-w-11"
        />
      </div>
      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">Convert</Button>
      {result !== null && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {value} {fromUnit} = {result.toLocaleString(undefined, { maximumFractionDigits: 6 })} {toUnit}
          </code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${value} ${fromUnit} = ${result.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${toUnit}`)}>
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
        </div>
      )}
    </div>
  )
}
