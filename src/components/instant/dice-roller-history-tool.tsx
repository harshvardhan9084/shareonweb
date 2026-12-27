'use client'

// Dice Roll History — roll up to 10 dice of any type, see totals, and keep a
// session log with copy/CSV/clear. Uses the browser's crypto API for randomness;
// everything stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DICE_TYPES = [
  { label: 'd2', value: 2 },
  { label: 'd4', value: 4 },
  { label: 'd6', value: 6 },
  { label: 'd8', value: 8 },
  { label: 'd10', value: 10 },
  { label: 'd12', value: 12 },
  { label: 'd20', value: 20 },
  { label: 'd100', value: 100 },
]

const DEFAULTS = {
  count: 2,
  dieType: 6,
}

type RollEntry = {
  id: number
  count: number
  dieType: number
  results: number[]
  total: number
  timestamp: string
}

type Preset = {
  name: string
  count: number
  dieType: number
}

let nextId = 1

function rollDie(sides: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return (buf[0] % sides) + 1
}

export function DiceRollerHistoryTool() {
  const [settings, set] = useToolSettings('dice-roller-history', DEFAULTS)
  const [history, setHistory] = useState<RollEntry[]>([])
  const [presets, setPresets] = useState<Preset[]>([])
  const [presetName, setPresetName] = useState('')
  const [selectedPreset, setSelectedPreset] = useState('')

  const roll = useCallback(() => {
    const count = Math.max(1, Math.min(10, settings.count))
    const results = Array.from({ length: count }, () => rollDie(settings.dieType))
    const total = results.reduce((a, b) => a + b, 0)
    const entry: RollEntry = {
      id: nextId++,
      count,
      dieType: settings.dieType,
      results,
      total,
      timestamp: new Date().toLocaleTimeString(),
    }
    setHistory((h) => [entry, ...h])
  }, [settings.count, settings.dieType])

  const copyRoll = useCallback((entry: RollEntry) => {
    const text = `${entry.count}d${entry.dieType}: ${entry.results.join(' + ')} = ${entry.total} (${entry.timestamp})`
    copyWithFeedback(text)
  }, [])

  const downloadCsv = useCallback(() => {
    if (history.length === 0) {
      toast.error('No rolls to download yet.')
      return
    }
    const header = 'Roll,Die,Results,Total,Time\n'
    const rows = history
      .map(
        (e) =>
          `${e.id},${e.count}d${e.dieType},"${e.results.join(' + ')}",${e.total},${e.timestamp}`
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('dice-history.csv'))
  }, [history])

  const savePreset = useCallback(() => {
    const name = presetName.trim()
    if (!name) {
      toast.error('Give the preset a name.')
      return
    }
    setPresets((p) => [
      ...p.filter((x) => x.name !== name),
      { name, count: settings.count, dieType: settings.dieType },
    ])
    setPresetName('')
    toast.success('Preset saved.')
  }, [presetName, settings.count, settings.dieType])

  const applyPreset = useCallback(() => {
    const preset = presets.find((p) => p.name === selectedPreset)
    if (!preset) return
    set({ count: preset.count, dieType: preset.dieType })
    toast.success(`Applied "${preset.name}".`)
  }, [presets, selectedPreset, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Rolls are generated in this tab with the browser's crypto API — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="dice-count">Number of dice (1–10)</Label>
        <Input
          id="dice-count"
          type="number"
          min={1}
          max={10}
          value={settings.count}
          onChange={(e) => set({ count: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="dice-type">Die type</Label>
        <Select value={String(settings.dieType)} onValueChange={(v) => set({ dieType: Number(v) })}>
          <SelectTrigger id="dice-type" className="min-h-11 w-full">
            <span>d{settings.dieType}</span>
          </SelectTrigger>
          <SelectContent>
            {DICE_TYPES.map((d) => (
              <SelectItem key={d.value} value={String(d.value)}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={roll} className="min-h-11 flex-1">
          Roll {settings.count}d{settings.dieType}
        </Button>
      </div>

      <div className="rounded-lg border p-3 space-y-3">
        <h3 className="font-medium text-sm">Presets</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={selectedPreset} onValueChange={setSelectedPreset}>
            <SelectTrigger className="min-h-11 flex-1">
              <span>{selectedPreset ? selectedPreset : 'Choose a preset'}</span>
            </SelectTrigger>
            <SelectContent>
              {presets.length === 0 && (
                <SelectItem value="none" disabled>
                  No presets yet
                </SelectItem>
              )}
              {presets.map((p) => (
                <SelectItem key={p.name} value={p.name}>
                  {p.name} ({p.count}d{p.dieType})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={applyPreset} className="min-h-11" disabled={!selectedPreset}>
            Apply
          </Button>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder="Preset name (e.g. attack roll)"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Button variant="outline" onClick={savePreset} className="min-h-11">
            Save current as preset
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium text-sm">History ({history.length})</h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadCsv} className="min-h-11">
            Download CSV
          </Button>
          <TwoStepClear
            question="Clear all rolls from history?"
            onErase={() => setHistory([])}
            confirmLabel="Sure?"
          />
        </div>
      </div>

      <div className="space-y-2">
        {history.length === 0 && (
          <p className="text-sm text-muted-foreground">No rolls yet. Hit the Roll button.</p>
        )}
        {history.map((entry) => (
          <div key={entry.id} className="rounded-md border p-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-sm">
                {entry.count}d{entry.dieType} — {entry.total}
              </span>
              <span className="text-xs text-muted-foreground">{entry.timestamp}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm">{entry.results.join(' + ')}</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyRoll(entry)}>
                Copy
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}