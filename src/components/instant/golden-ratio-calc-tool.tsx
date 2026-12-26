'use client'

// Golden Ratio Calculator — applies the golden ratio (1.618) to layouts and type.
// All math happens locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function GoldenRatioCalcTool() {
  const [base, setBase] = useState('100')
  const [mode, setMode] = useState<'multiply' | 'divide'>('multiply')
  const settings = useToolSettings('sow-golden-ratio-settings-v1', {
    decimals: 3,
  })

  const phi = 1.61803398875

  const compute = useCallback(() => {
    const n = parseFloat(base)
    if (base.trim() === '' || isNaN(n) || n <= 0) {
      toast.error('Enter a positive number first.')
      return null
    }
    const factor = mode === 'multiply' ? phi : 1 / phi
    const larger = n * factor
    const smaller = n / factor
    const dec = Math.min(settings.decimals, 10)
    return {
      larger: larger.toFixed(dec),
      smaller: smaller.toFixed(dec),
      ratio: phi.toFixed(dec),
    }
  }, [base, mode, settings.decimals])

  const result = compute()

  const download = useCallback(() => {
    if (!result) return
    const text = `Golden Ratio Calculation\nBase: ${base}\nMode: ${mode === 'multiply' ? 'Multiply' : 'Divide'}\nPhi: ${result.ratio}\nLarger: ${result.larger}\nSmaller: ${result.smaller}\n`
    downloadBlob(
      new Blob([text], { type: 'text/plain' }),
      safeFilename('golden-ratio', 'txt'),
    )
  }, [result, base, mode])

  const clear = useCallback(() => {
    setBase('')
    toast.info('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is transmitted." />

      <div className="space-y-2">
        <Label htmlFor="base">Base number</Label>
        <Input
          id="base"
          type="number"
          min="0.01"
          step="any"
          value={base}
          onChange={(e) => setBase(e.target.value)}
          placeholder="e.g. 100"
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={mode === 'multiply' ? 'default' : 'outline'}
          className="min-h-11 flex-1 sm:flex-none"
          onClick={() => setMode('multiply')}
        >
          Multiply
        </Button>
        <Button
          variant={mode === 'divide' ? 'default' : 'outline'}
          className="min-h-11 flex-1 sm:flex-none"
          onClick={() => setMode('divide')}
        >
          Divide
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Golden larger</p>
              <p className="mt-1 text-lg font-semibold">{result.larger}</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 min-h-11 w-full"
                onClick={() => copyWithFeedback(result.larger)}
              >
                <Copy className="mr-1 h-4 w-4" /> Copy
              </Button>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Golden smaller</p>
              <p className="mt-1 text-lg font-semibold">{result.smaller}</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 min-h-11 w-full"
                onClick={() => copyWithFeedback(result.smaller)}
              >
                <Copy className="mr-1 h-4 w-4" /> Copy
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={download}
            >
              <Download className="mr-1 h-4 w-4" /> Download
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={clear}
            >
              <Trash2 className="mr-1 h-4 w-4" /> Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
