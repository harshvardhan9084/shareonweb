'use client'

// Mix Ratio Calculator — computes the amount of each component needed for
// a given ratio by volume. Works for fuel, paint, epoxy, etc. All math is
// done locally; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { label: '50:1 (2-stroke)', a: 50, b: 1 },
  { label: '40:1 (2-stroke)', a: 40, b: 1 },
  { label: '25:1 (2-stroke)', a: 25, b: 1 },
  { label: '16:1 (2-stroke)', a: 16, b: 1 },
  { label: '4:1 (paint)', a: 4, b: 1 },
  { label: '2:1 (epoxy)', a: 2, b: 1 },
]

type Mode = 'total' | 'partA'

export function MixRatioTool() {
  const settings = useToolSettings('sow-mix-ratio-settings-v1', {
    presetIndex: 0,
    mode: 'total' as Mode,
    partAName: 'Gas / Resin',
    partBName: 'Oil / Hardener',
    unit: 'ml',
  })

  const [presetIndex, setPresetIndex] = useState(settings.presetIndex)
  const [mode, setMode] = useState<Mode>(settings.mode)
  const [partAName, setPartAName] = useState(settings.partAName)
  const [partBName, setPartBName] = useState(settings.partBName)
  const [unit, setUnit] = useState(settings.unit)
  const [total, setTotal] = useState('1000')
  const [partAAmount, setPartAAmount] = useState('950')
  const [ratioA, setRatioA] = useState('50')
  const [ratioB, setRatioB] = useState('1')

  const saveSettings = useCallback(() => {
    settings.set({ presetIndex, mode, partAName, partBName, unit })
  }, [settings, presetIndex, mode, partAName, partBName, unit])

  const applyPreset = useCallback(
    (i: number) => {
      const p = PRESETS[i]
      if (!p) return
      setPresetIndex(i)
      setRatioA(String(p.a))
      setRatioB(String(p.b))
      saveSettings()
    },
    [saveSettings],
  )

  const result = useMemo(() => {
    const a = parseFloat(ratioA)
    const b = parseFloat(ratioB)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null

    if (mode === 'total') {
      const t = parseFloat(total)
      if (!Number.isFinite(t) || t <= 0) return null
      const partB = (t * b) / (a + b)
      const partA = t - partB
      if (!Number.isFinite(partA) || !Number.isFinite(partB) || partA <= 0 || partB <= 0) return null
      return { partA, partB }
    }

    const pa = parseFloat(partAAmount)
    if (!Number.isFinite(pa) || pa <= 0) return null
    const partB = (pa * b) / a
    if (!Number.isFinite(partB) || partB <= 0) return null
    return { partA: pa, partB }
  }, [mode, total, partAAmount, ratioA, ratioB])

  const copyResult = useCallback(() => {
    if (!result) {
      toast.error('Enter valid numbers to see a recipe.')
      return
    }
    const text = `${partAName}: ${result.partA.toFixed(2)} ${unit}\n${partBName}: ${result.partB.toFixed(2)} ${unit}`
    copyWithFeedback(text)
  }, [result, partAName, partBName, unit])

  const downloadResult = useCallback(() => {
    if (!result) {
      toast.error('Enter valid numbers to see a recipe.')
      return
    }
    const text = `Mix Ratio Recipe\n${partAName}: ${result.partA.toFixed(2)} ${unit}\n${partBName}: ${result.partB.toFixed(2)} ${unit}\nRatio: ${ratioA}:${ratioB}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`mix-recipe-${ratioA}-${ratioB}.txt`))
  }, [result, partAName, partBName, unit, ratioA, ratioB])

  const clearAll = useCallback(() => {
    setTotal('1000')
    setPartAAmount('950')
    setRatioA('50')
    setRatioB('1')
    setPresetIndex(0)
    toast.success('Reset to defaults')
  }, [])

  const handleModeChange = useCallback(
    (m: Mode) => {
      setMode(m)
      saveSettings()
    },
    [saveSettings],
  )

  const handleUnitChange = useCallback(
    (v: string) => {
      setUnit(v)
      saveSettings()
    },
    [saveSettings],
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="preset">Ratio preset</Label>
        <Select
          id="preset"
          value={String(presetIndex)}
          onValueChange={(v) => applyPreset(Number(v))}
          className="min-h-11"
        >
          {PRESETS.map((p, i) => (
            <option key={i} value={String(i)}>{p.label}</option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ratioA">Part A (base) ratio</Label>
          <Input
            id="ratioA"
            type="number"
            min="0.1"
            step="0.1"
            value={ratioA}
            onChange={(e) => setRatioA(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratioB">Part B (additive) ratio</Label>
          <Input
            id="ratioB"
            type="number"
            min="0.1"
            step="0.1"
            value={ratioB}
            onChange={(e) => setRatioB(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Mode</Label>
        <div className="flex gap-2">
          <Button
            variant={mode === 'total' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => handleModeChange('total')}
          >
            Total volume
          </Button>
          <Button
            variant={mode === 'partA' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => handleModeChange('partA')}
          >
            I have Part A
          </Button>
        </div>
      </div>

      {mode === 'total' ? (
        <div className="space-y-2">
          <Label htmlFor="total">Total batch volume ({unit})</Label>
          <Input
            id="total"
            type="number"
            min="0"
            step="1"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            className="min-h-11"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="partAAmount">Amount of {partAName} ({unit})</Label>
          <Input
            id="partAAmount"
            type="number"
            min="0"
            step="1"
            value={partAAmount}
            onChange={(e) => setPartAAmount(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="partAName">Part A name</Label>
          <Input
            id="partAName"
            value={partAName}
            onChange={(e) => setPartAName(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partBName">Part B name</Label>
          <Input
            id="partBName"
            value={partBName}
            onChange={(e) => setPartBName(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit">Unit</Label>
        <Select
          id="unit"
          value={unit}
          onValueChange={handleUnitChange}
          className="min-h-11"
        >
          <option value="ml">ml</option>
          <option value="oz">fl oz</option>
          <option value="L">L</option>
          <option value="gal">gal</option>
          <option value="parts">parts</option>
        </Select>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={clearAll}
          variant="outline"
          className="min-h-11"
          aria-label="Reset all fields"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <Button
          onClick={copyResult}
          variant="outline"
          className="min-h-11 flex-1"
        >
          <Copy className="h-4 w-4 mr-2" /> Copy
        </Button>
        <Button
          onClick={downloadResult}
          variant="outline"
          className="min-h-11 flex-1"
        >
          <Download className="h-4 w-4 mr-2" /> Download
        </Button>
      </div>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-2" role="status" aria-live="polite">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Check className="h-4 w-4 text-green-600" />
            Your mix recipe
          </div>
          <div className="flex justify-between text-sm">
            <span>{partAName}</span>
            <span className="font-mono font-semibold">{result.partA.toFixed(2)} {unit}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>{partBName}</span>
            <span className="font-mono font-semibold">{result.partB.toFixed(2)} {unit}</span>
          </div>
        </div>
      )}
    </div>
  )
}
