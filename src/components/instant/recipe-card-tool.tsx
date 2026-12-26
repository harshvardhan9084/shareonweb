'use client'

// Recipe Card Maker — formats recipes into clean cards with scaled servings.
// All processing happens on-device; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RecipeCardTool() {
  const [title, setTitle] = useState('Classic Pancakes')
  const [ingredients, setIngredients] = useState('2 cups flour\n2 tbsp sugar\n1 tbsp baking powder\n1/2 tsp salt\n1 3/4 cups milk\n2 eggs\n3 tbsp melted butter')
  const [steps, setSteps] = useState('Whisk dry ingredients.\nAdd wet ingredients and stir until just combined.\nCook on a hot griddle until golden on both sides.')
  const [settings, setSettings] = useToolSettings('recipe-card', { defaultServings: 4 })
  const [servings, setServings] = useState(settings.defaultServings)

  const parseIngredient = useCallback((line: string): number => {
    const match = line.match(/^\s*([\d.\/]+)\s*(.*)$/)
    if (!match) return 0
    const numStr = match[1]
    if (numStr.includes('/')) {
      const parts = numStr.split('/')
      return parseFloat(parts[0]) / parseFloat(parts[1])
    }
    return parseFloat(numStr)
  }, [])

  const scaleIngredient = useCallback((line: string, ratio: number): string => {
    const match = line.match(/^(\s*)([\d.\/]+)(\s*)(.*)$/)
    if (!match) return line
    const original = parseIngredient(line)
    if (!original) return line
    const scaled = original * ratio
    const formatted = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(2).replace(/\.?0+$/, '')
    return `${match[1]}${formatted}${match[3]}${match[4]}`
  }, [parseIngredient])

  const buildCard = useCallback((): string => {
    const ratio = servings / settings.defaultServings
    const scaledIngredients = ingredients
      .split('\n')
      .map((line) => scaleIngredient(line, ratio))
      .join('\n')
    return `${title}\n\nServings: ${servings}\n\nIngredients:\n${scaledIngredients}\n\nSteps:\n${steps}`
  }, [title, ingredients, steps, servings, settings.defaultServings, scaleIngredient])

  const handleCopy = useCallback(() => {
    if (!title.trim() || !ingredients.trim() || !steps.trim()) {
      toast.error('Fill in title, ingredients, and steps first.')
      return
    }
    copyWithFeedback(buildCard())
  }, [title, ingredients, steps, buildCard])

  const handleDownload = useCallback(() => {
    if (!title.trim() || !ingredients.trim() || !steps.trim()) {
      toast.error('Fill in title, ingredients, and steps first.')
      return
    }
    const blob = new Blob([buildCard()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${safeFilename(title)}.txt`)
  }, [title, ingredients, steps, buildCard])

  const adjustServings = useCallback((delta: number) => {
    setServings((prev) => Math.max(1, Math.min(24, prev + delta)))
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your recipe never leaves your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipe-title">Recipe Title</Label>
            <Input
              id="recipe-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Classic Pancakes"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipe-ingredients">Ingredients (one per line)</Label>
            <Textarea
              id="recipe-ingredients"
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="2 cups flour"
              className="min-h-40"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipe-steps">Steps (one per line)</Label>
            <Textarea
              id="recipe-steps"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Whisk dry ingredients."
              className="min-h-32"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Label htmlFor="servings">Servings</Label>
            <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => adjustServings(-1)} aria-label="Decrease servings">
              <Minus className="h-4 w-4" />
            </Button>
            <span id="servings" className="min-w-8 text-center text-lg font-semibold">{servings}</span>
            <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => adjustServings(1)} aria-label="Increase servings">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-background p-4">
            <h3 className="text-lg font-semibold">{title || 'Untitled Recipe'}</h3>
            <p className="mt-1 text-sm text-muted-foreground">Servings: {servings}</p>
            <div className="mt-3">
              <p className="text-sm font-medium">Ingredients</p>
              <ul className="mt-1 space-y-1 text-sm">
                {ingredients.split('\n').filter(Boolean).map((line, i) => (
                  <li key={i}>{scaleIngredient(line, servings / settings.defaultServings)}</li>
                ))}
              </ul>
            </div>
            <div className="mt-3">
              <p className="text-sm font-medium">Steps</p>
              <ol className="mt-1 space-y-1 text-sm">
                {steps.split('\n').filter(Boolean).map((step, i) => (
                  <li key={i}>{i + 1}. {step}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
