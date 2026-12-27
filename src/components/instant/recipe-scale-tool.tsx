'use client'

// Recipe Scaler — scale recipe ingredients by servings or factor, entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { mode: 'servings' as 'servings' | 'factor', targetServings: 2, factor: 2 }

function parseAmount(raw: string): number | null {
  const t = raw.trim()
  if (!t) return null
  const fracMatch = t.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (fracMatch) {
    return parseInt(fracMatch[1]) + parseInt(fracMatch[2]) / parseInt(fracMatch[3])
  }
  const simpleFrac = t.match(/^(\d+)\/(\d+)$/)
  if (simpleFrac) {
    return parseInt(simpleFrac[1]) / parseInt(simpleFrac[2])
  }
  const rangeMatch = t.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/)
  if (rangeMatch) {
    return (parseFloat(rangeMatch[1]) + parseFloat(rangeMatch[2])) / 2
  }
  const num = parseFloat(t)
  return isNaN(num) ? null : num
}

function formatAmount(n: number): string {
  if (Number.isInteger(n)) return String(n)
  const rounded = Math.round(n * 100) / 100
  return String(rounded)
}

function scaleLine(line: string, scale: number): string {
  const match = line.match(/^(\S+)(\s+.*)?$/)
  if (!match) return line
  const amount = parseAmount(match[1])
  if (amount === null) return line
  const scaled = amount * scale
  const newAmount = formatAmount(scaled)
  const rest = match[2] ?? ''
  return `${newAmount}${rest}`
}

export function RecipeScaleTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('recipe-scale', DEFAULTS)

  const scaleFactor = useMemo(() => {
    return settings.mode === 'servings' ? settings.targetServings : settings.factor
  }, [settings.mode, settings.targetServings, settings.factor])

  const run = useCallback(() => {
    const lines = input.split('\n').filter(l => l.trim())
    if (lines.length === 0) {
      toast.error('Add at least one ingredient first.')
      return
    }
    if (scaleFactor <= 0) {
      toast.error('Scale must be greater than zero.')
      return
    }
    const scaled = lines.map(l => scaleLine(l, scaleFactor)).join('\n')
    setOutput(scaled)
    toast.success('Recipe scaled!')
  }, [input, scaleFactor])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain' })
    downloadBlob(blob, 'scaled-recipe.txt')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scaling math happens in this tab — your recipe never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="recipe-input">Ingredients (one per line)</Label>
        <Textarea
          id="recipe-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="2 cups flour\n1 tsp salt\n1/2 cup sugar"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="scale-mode">Scale by</Label>
          <Select
            value={settings.mode}
            onValueChange={v => set({ mode: v as 'servings' | 'factor' })}
          >
            <SelectTrigger id="scale-mode" className="min-h-11">
              <span>{settings.mode === 'servings' ? 'Servings' : 'Factor'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="servings">Servings</SelectItem>
              <SelectItem value="factor">Factor</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'servings' ? (
          <div className="space-y-2">
            <Label htmlFor="target-servings">New servings</Label>
            <Input
              id="target-servings"
              type="number"
              min="1"
              step="1"
              value={settings.targetServings}
              onChange={e => set({ targetServings: parseInt(e.target.value) || 1 })}
              className="min-h-11"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="scale-factor">Multiply by</Label>
            <Input
              id="scale-factor"
              type="number"
              min="0.1"
              step="0.1"
              value={settings.factor}
              onChange={e => set({ factor: parseFloat(e.target.value) || 1 })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Scale recipe</Button>
        <TwoStepClear
          question="Clear the current recipe?"
          onErase={() => { setInput(''); setOutput('') }}
        />
      </div>

      {output && (
        <div className="space-y-2">
          <Label htmlFor="recipe-output">Scaled ingredients</Label>
          <Textarea
            id="recipe-output"
            readOnly
            value={output}
            className="min-h-32"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
