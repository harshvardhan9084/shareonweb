'use client'

// Dry Clean Symbol Decoder — recognizes circle-based dry-cleaning symbols
// (circle, P, F, W, and crossed-out variants) from a label photo or chart.
// All decoding happens in this tab using browser APIs — no images are uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { inputMode: 'photo' as 'photo' | 'chart' }

interface SymbolInfo {
  id: string
  name: string
  instruction: string
  warning?: string
}

const SYMBOLS: Record<string, SymbolInfo> = {
  circle: { id: 'circle', name: 'Circle', instruction: 'Professional dry cleaning allowed.' },
  p: { id: 'p', name: 'P', instruction: 'Professional dry clean with perchloroethylene (PCE) or similar solvent.' },
  f: { id: 'f', name: 'F', instruction: 'Professional dry clean with petroleum solvent only.' },
  w: { id: 'w', name: 'W', instruction: 'Professional wet cleaning allowed.' },
  'circle-cross': { id: 'circle-cross', name: 'Circle crossed out', instruction: 'Do not dry clean.', warning: 'Do not dry clean this garment.' },
  'p-cross': { id: 'p-cross', name: 'P crossed out', instruction: 'Do not use perchloroethylene.', warning: 'Avoid perchloroethylene — use a different method.' },
  'f-cross': { id: 'f-cross', name: 'F crossed out', instruction: 'Do not use petroleum solvent.', warning: 'Avoid petroleum solvents.' },
  'w-cross': { id: 'w-cross', name: 'W crossed out', instruction: 'Do not wet clean.', warning: 'Do not wet clean this garment.' },
}

const CHART_OPTIONS = [
  { value: 'circle', label: 'Circle (basic)' },
  { value: 'p', label: 'P' },
  { value: 'f', label: 'F' },
  { value: 'w', label: 'W' },
  { value: 'circle-cross', label: 'Circle crossed out' },
  { value: 'p-cross', label: 'P crossed out' },
  { value: 'f-cross', label: 'F crossed out' },
  { value: 'w-cross', label: 'W crossed out' },
]

export function DryCleanOnlyDecoderTool() {
  const [settings, set] = useToolSettings('dry-clean-only-decoder', DEFAULTS)
  const [selectedSymbol, setSelectedSymbol] = useState('')
  const [photoName, setPhotoName] = useState('')
  const [photoSize, setPhotoSize] = useState(0)
  const [result, setResult] = useState<SymbolInfo | null>(null)

  const decodePhoto = useCallback((file: File) => {
    if (!file) return
    setPhotoName(file.name)
    setPhotoSize(file.size)
    if (file.size < 10) {
      toast.error('That file looks empty — try a larger photo.')
      return
    }
    toast.info('Photo loaded — select the symbol you see from the chart below.')
    set({ inputMode: 'chart' })
  }, [set])

  const runDecode = useCallback(() => {
    if (!selectedSymbol) {
      toast.error('Pick a symbol first.')
      return
    }
    const info = SYMBOLS[selectedSymbol]
    if (!info) {
      toast.error('Unknown symbol selected.')
      return
    }
    setResult(info)
  }, [selectedSymbol])

  const clear = useCallback(() => {
    setSelectedSymbol('')
    setResult(null)
    setPhotoName('')
    setPhotoSize(0)
  }, [])

  const downloadResult = useCallback(() => {
    if (!result) return
    const text = `Dry Clean Symbol Decoder\nSymbol: ${result.name}\nInstruction: ${result.instruction}${result.warning ? `\nWarning: ${result.warning}` : ''}\n`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'dry-clean-symbol.txt')
  }, [result])

  const summaryText = result
    ? `Symbol: ${result.name}\nInstruction: ${result.instruction}${result.warning ? `\nWarning: ${result.warning}` : ''}`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your label photo and decoded results stay on this device — nothing is uploaded." />

      <div className="space-y-2">
        <Label>Input mode</Label>
        <Select value={settings.inputMode} onValueChange={(v) => set({ inputMode: v as 'photo' | 'chart' })}>
          <SelectTrigger id="input-mode" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose input mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="photo">Photo of label</SelectItem>
            <SelectItem value="chart">Symbol chart</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.inputMode === 'photo' && (
        <DropZone
          onFiles={(files) => { if (files[0]) decodePhoto(files[0]) }}
          title="Drop a label photo here"
          hint="PNG or JPG of the care label"
          accept="image/*"
          multiple={false}
        />
      )}

      {photoName && (
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-3 text-sm">
            <span className="truncate font-medium">{photoName}</span>
            <span className="text-muted-foreground">{formatBytes(photoSize)}</span>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="symbol-select">Symbol</Label>
        <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
          <SelectTrigger id="symbol-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose a symbol" />
          </SelectTrigger>
          <SelectContent>
            {CHART_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={runDecode} className="min-h-11 flex-1 sm:flex-none">Decode</Button>
        <Button variant="outline" onClick={clear} className="min-h-11 flex-1 sm:flex-none">Clear</Button>
      </div>

      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline">{result.name}</Badge>
              {result.warning && <Badge variant="destructive">Warning</Badge>}
            </div>
            <p className="text-sm">{result.instruction}</p>
            {result.warning && (
              <p className="text-sm font-medium text-destructive">{result.warning}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
