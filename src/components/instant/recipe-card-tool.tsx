'use client'

// Recipe Card Maker — formats recipe details into a clean card with scaled
// servings. All processing is done in-browser with plain text parsing.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { servings: '4' }

export function RecipeCardTool() {
  const [title, setTitle] = useState('')
  const [ingredients, setIngredients] = useState('')
  const [steps, setSteps] = useState('')
  const [notes, setNotes] = useState('')
  const [settings, set] = useToolSettings('recipe-card', DEFAULTS)

  const scale = useMemo(() => {
    const target = parseInt(settings.servings, 10)
    const original = parseInt(DEFAULTS.servings, 10)
    return isNaN(target) || target <= 0 || isNaN(original) || original <= 0 ? 1 : target / original
  }, [settings.servings])

  const scaledIngredients = useMemo(() => {
    return ingredients
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^(\d+(?:\.\d+)?)(?:\s*)(.*)$/)
        if (!match) return line
        const amount = parseFloat(match[1]) * scale
        const formatted = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2).replace(/\.?0+$/, '')
        return `${formatted} ${match[2]}`
      })
      .join('\n')
  }, [ingredients, scale])

  const cardText = useMemo(() => {
    if (!title.trim() || !ingredients.trim() || !steps.trim()) return ''
    const lines = [
      title.trim(),
      '',
      `Servings: ${settings.servings}`,
      '',
      'Ingredients:',
      scaledIngredients,
      '',
      'Steps:',
      steps.trim(),
    ]
    if (notes.trim()) lines.push('', 'Notes:', notes.trim())
    return lines.join('\n')
  }, [title, ingredients, steps, notes, scaledIngredients, settings.servings])

  const run = useCallback(() => {
    if (!title.trim()) {
      toast.error('Give your recipe a title first.')
      return
    }
    if (!ingredients.trim()) {
      toast.error('Add at least one ingredient.')
      return
    }
    if (!steps.trim()) {
      toast.error('Write at least one step.')
      return
    }
    toast.success('Recipe card ready — copy or download it.')
  }, [title, ingredients, steps])

  const clearAll = useCallback(() => {
    setTitle('')
    setIngredients('')
    setSteps('')
    setNotes('')
    set({ servings: '4' })
  }, [set])

  const downloadBlob = useCallback(() => {
    const blob = new Blob([cardText], { type: 'text/plain' })
    const filename = `${title.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'recipe'}.txt`
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }, [cardText, title])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="recipe-title">Recipe title</Label>
        <Input id="recipe-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Classic Pancakes" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="recipe-ingredients">Ingredients (one per line)</Label>
        <Textarea id="recipe-ingredients" value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder="2 cups flour\n1 cup milk\n1 egg" className="min-h-28" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="recipe-steps">Steps</Label>
        <Textarea id="recipe-steps" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="Mix dry ingredients.\nAdd wet ingredients.\nCook on medium heat." className="min-h-28" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="recipe-notes">Notes (optional)</Label>
        <Textarea id="recipe-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Serve with maple syrup." className="min-h-20" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="recipe-servings">Servings</Label>
        <Select value={settings.servings} onValueChange={(v) => set({ servings: v })}>
          <SelectTrigger id="recipe-servings" className="min-h-11 w-full">
            <span>{settings.servings}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2</SelectItem>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="6">6</SelectItem>
            <SelectItem value="8">8</SelectItem>
            <SelectItem value="10">10</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate card</Button>
        {cardText && (
          <>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(cardText)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadBlob}>Download .txt</Button>
          </>
        )}
        <TwoStepClear
          question="Clear all fields?"
          onErase={clearAll}
        />
      </div>
      {cardText && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">{cardText}</pre>
        </div>
      )}
    </div>
  )
}