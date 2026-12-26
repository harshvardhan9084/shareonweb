'use client'

// Recipe Scaler — scales recipe ingredients by servings or a factor.
// All arithmetic is done locally in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RecipeScaleTool() {
  const [ingredients, setIngredients] = useState('')
  const [originalServings, setOriginalServings] = useState('4')
  const [targetServings, setTargetServings] = useState('8')
  const [factor, setFactor] = useState('2')
  const [mode, setMode] = useState<'servings' | 'factor'>('servings')
  const [settings, setSettings] = useToolSettings('recipe-scale', { mode: 'servings' as 'servings' | 'factor' })

  const currentMode = settings.mode

  const scaleFactor = useMemo(() => {
    if (currentMode === 'factor') {
      const f = parseFloat(factor)
      return isFinite(f) && f > 0 ? f : 0
    }
    const orig = parseFloat(originalServings)
    const target = parseFloat(targetServings)
    if (!isFinite(orig) || !isFinite(target) || orig <= 0) return 0
    return target / orig
  }, [currentMode, factor, originalServings, targetServings])

  const parseAmount = useCallback((s: string): number | null => {
    const cleaned = s.replace(/,/g, '.')
    const parts = cleaned.split(/\s+/)
    let total = 0
    for (const part of parts) {
      if (!part) continue
      if (part.includes('/')) {
        const [num, den] = part.split('/')
        if (!num || !den) return null
        const n = parseFloat(num)
        const d = parseFloat(den)
        if (!isFinite(n) || !isFinite(d) || d === 0) return null
        total += n / d
      } else {
        const n = parseFloat(part)
        if (!isFinite(n)) return null
        total += n
      }
    }
    return total
  }, [])

  const formatAmount = useCallback((n: number): string => {
    if (!isFinite(n)) return ''
    if (Number.isInteger(n)) return n.toString()
    const rounded = Math.round(n * 100) / 100
    return rounded.toString()
  }, [])

  const scaled = useMemo(() => {
    if (scaleFactor <= 0) return ''
    const lines = ingredients.split('\n')
    const output: string[] = []
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line) {
        output.push('')
        continue
      }
      const match = line.match(/^([\d.,/\s]+?)([a-zA-Z%].*)$/)
      if (!match) {
        output.push(line)
        continue
      }
      const amountStr = match[1].trim()
      const rest = match[2].trim()
      if (!amountStr) {
        output.push(line)
        continue
      }
      const amount = parseAmount(amountStr)
      if (amount === null) {
        output.push(line)
        continue
      }
      const scaledAmount = amount * scaleFactor
      const formatted = formatAmount(scaledAmount)
      output.push(formatted ? `${formatted} ${rest}` : line)
    }
    return output.join('\n')
  }, [ingredients, scaleFactor, parseAmount, formatAmount])

  const handleCopy = useCallback(() => {
    if (!scaled.trim()) {
      toast.error('Add some ingredients first.')
      return
    }
    copyWithFeedback(scaled)
  }, [scaled])

  const handleDownload = useCallback(() => {
    if (!scaled.trim()) {
      toast.error('Add some ingredients first.')
      return
    }
    const blob = new Blob([scaled], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('scaled-recipe.txt'))
  }, [scaled])

  const handleClear = useCallback(() => {
    setIngredients('')
    setOriginalServings('4')
    setTargetServings('8')
    setFactor('2')
    setMode('servings')
    toast.success('Cleared.')
  }, [])

  const handleModeChange = useCallback((v: string) => {
    const next = v as 'servings' | 'factor'
    setMode(next)
    setSettings({ mode: next })
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <Tabs value={currentMode} onValueChange={handleModeChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="servings" className="min-h-11">Servings</TabsTrigger>
          <TabsTrigger value="factor" className="min-h-11">Factor</TabsTrigger>
        </TabsList>
        <TabsContent value="servings" className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="orig-servings">Original servings</Label>
              <Input
                id="orig-servings"
                type="number"
                min="1"
                step="1"
                value={originalServings}
                onChange={(e) => setOriginalServings(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target-servings">Target servings</Label>
              <Input
                id="target-servings"
                type="number"
                min="1"
                step="1"
                value={targetServings}
                onChange={(e) => setTargetServings(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="factor" className="space-y-2">
          <div className="space-y-2">
            <Label htmlFor="scale-factor">Scale factor</Label>
            <Input
              id="scale-factor"
              type="number"
              min="0.1"
              step="0.1"
              value={factor}
              onChange={(e) => setFactor(e.target.value)}
              className="min-h-11"
            />
          </div>
        </TabsContent>
      </Tabs>
      <div className="space-y-2">
        <Label htmlFor="ingredients">Ingredients (one per line)</Label>
        <Textarea
          id="ingredients"
          placeholder="2 cups flour\n1 tsp salt\n3 eggs"
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          className="min-h-40"
        />
      </div>
      {scaled && scaleFactor > 0 && (
        <div className="space-y-2">
          <Label>Scaled recipe</Label>
          <div className="rounded-md border p-3 text-sm whitespace-pre-wrap break-words bg-background">
            {scaled}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
      <Button onClick={handleClear} variant="ghost" className="min-h-11 w-full sm:w-auto">
        <Trash2 className="mr-2 h-4 w-4" /> Clear all
      </Button>
    </div>
  )
}