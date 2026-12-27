'use client'

// Cosmetic Compatibility Check — analyzes two product types (and optional
// ingredient lists) for common incompatibilities like oil-under-water,
// silicone layering issues, and pH mismatches. All logic runs locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { typeA: 'water-based-primer', typeB: 'silicone-based-foundation' }

const PRODUCT_TYPES = [
  { id: 'water-based-primer', label: 'Water-based primer', base: 'water', texture: 'light' },
  { id: 'silicone-based-primer', label: 'Silicone-based primer', base: 'silicone', texture: 'silky' },
  { id: 'oil-based-moisturizer', label: 'Oil-based moisturizer', base: 'oil', texture: 'rich' },
  { id: 'water-based-moisturizer', label: 'Water-based moisturizer', base: 'water', texture: 'light' },
  { id: 'silicone-based-foundation', label: 'Silicone-based foundation', base: 'silicone', texture: 'silky' },
  { id: 'water-based-foundation', label: 'Water-based foundation', base: 'water', texture: 'light' },
  { id: 'oil-based-foundation', label: 'Oil-based foundation', base: 'oil', texture: 'rich' },
  { id: 'powder-foundation', label: 'Powder foundation', base: 'powder', texture: 'dry' },
  { id: 'cream-blush', label: 'Cream blush', base: 'cream', texture: 'creamy' },
  { id: 'powder-blush', label: 'Powder blush', base: 'powder', texture: 'dry' },
  { id: 'gel-serum', label: 'Gel serum', base: 'gel', texture: 'light' },
  { id: 'cream-serum', label: 'Cream serum', base: 'cream', texture: 'creamy' },
]

const INGREDIENT_KEYWORDS = {
  oil: ['oil', 'butter', 'ester', 'squalane'],
  silicone: ['silicone', 'dimethicone', 'cyclomethicone', 'siloxane'],
  water: ['water', 'aqua', 'hydrosol'],
  acid: ['acid', 'aha', 'bha', 'glycolic', 'salicylic', 'lactic'],
  alcohol: ['alcohol', 'ethanol', 'denatured'],
}

function detectBase(ingredients: string): string {
  const lower = ingredients.toLowerCase()
  for (const [key, words] of Object.entries(INGREDIENT_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) return key
  }
  return 'unknown'
}

export function MakeupSkincarePairingTool() {
  const [settings, set] = useToolSettings('makeup-skincare-pairing', DEFAULTS)
  const [ingredientsA, setIngredientsA] = useState('')
  const [ingredientsB, setIngredientsB] = useState('')
  const [result, setResult] = useState<{ score: number; reasons: string[]; suggestions: string[] } | null>(null)

  const run = useCallback(() => {
    const a = PRODUCT_TYPES.find((p) => p.id === settings.typeA)
    const b = PRODUCT_TYPES.find((p) => p.id === settings.typeB)
    if (!a || !b) {
      toast.error('Select both product types.')
      return
    }

    const reasons: string[] = []
    const suggestions: string[] = []
    let score = 100

    if (a.base === 'oil' && b.base === 'water') {
      score -= 40
      reasons.push('Oil-based products create a barrier that water-based layers cannot penetrate — this causes pilling and poor adhesion.')
      suggestions.push('Use a water-based moisturizer or primer under your water-based foundation.')
    } else if (a.base === 'water' && b.base === 'oil') {
      score -= 30
      reasons.push('Water-based products under oil-based ones may not spread evenly and can separate.')
      suggestions.push('Use an oil-based primer or skip the water layer entirely.')
    } else if (a.base === 'silicone' && b.base === 'water') {
      score -= 20
      reasons.push('Silicone forms a smooth film that water-based products slide off of.')
      suggestions.push('Use a water-based primer instead.')
    } else if (a.base === 'water' && b.base === 'silicone') {
      score -= 15
      reasons.push('Water-based layers under silicone foundations can cause patchiness.')
      suggestions.push('Use a silicone-based primer for a smooth base.')
    } else if (a.base === 'oil' && b.base === 'silicone') {
      score -= 10
      reasons.push('Oil and silicone can both be occlusive, but mixed layers may feel heavy.')
      suggestions.push('Consider a lighter water-based option.')
    } else if (a.base === 'silicone' && b.base === 'oil') {
      score -= 10
      reasons.push('Layering silicone under oil can trap the oil on the surface.')
      suggestions.push('Use them on different days or choose one.')
    }

    if (a.texture === 'rich' && b.texture === 'light') {
      score -= 10
      reasons.push('A rich texture under a light one can overwhelm the lighter product.')
      suggestions.push('Apply the light product first, then the rich one on top.')
    } else if (a.texture === 'dry' && b.texture === 'creamy') {
      score -= 5
      reasons.push('Powder under cream can cling to dry patches.')
      suggestions.push('Apply cream first, then set with powder.')
    }

    const detectedA = ingredientsA.trim() ? detectBase(ingredientsA) : 'unknown'
    const detectedB = ingredientsB.trim() ? detectBase(ingredientsB) : 'unknown'
    if (ingredientsA.trim() && ingredientsB.trim()) {
      if (detectedA === 'acid' && detectedB === 'acid') {
        score -= 15
        reasons.push('Combining two acid-heavy formulas may over-exfoliate and irritate skin.')
        suggestions.push('Use one acid product per routine and alternate days.')
      } else if (detectedA === 'acid' && detectedB === 'alcohol') {
        score -= 20
        reasons.push('Alcohol can strip the skin after acid application, increasing sensitivity.')
        suggestions.push('Avoid alcohol-based products immediately after acids.')
      } else if ((detectedA === 'oil' || detectedA === 'silicone') && detectedB === 'water') {
        score -= 10
        reasons.push('Ingredient analysis confirms a base mismatch.')
      }
    }

    score = Math.max(0, Math.min(100, score))
    if (score >= 80) {
      reasons.push('These products share a compatible base and texture profile.')
    } else if (score >= 50) {
      reasons.push('Some caution is advised — test on a small area first.')
    } else {
      reasons.push('This combination is likely to cause makeup breakdown or skin irritation.')
    }

    if (suggestions.length === 0) {
      suggestions.push('Your current pairing looks solid — no change needed.')
    }

    setResult({ score, reasons, suggestions })
  }, [settings.typeA, settings.typeB, ingredientsA, ingredientsB])

  const copySummary = useCallback(() => {
    if (!result) return
    const text = `Compatibility Score: ${result.score}%\n\nReasons:\n${result.reasons.map((r) => `- ${r}`).join('\n')}\n\nSuggestions:\n${result.suggestions.map((s) => `- ${s}`).join('\n')}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All analysis runs locally in this tab — your ingredient lists never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="type-a">First product</Label>
          <Select value={settings.typeA} onValueChange={(v) => set({ typeA: v })}>
            <SelectTrigger id="type-a" className="min-h-11">
              <SelectValue placeholder="Select first product" />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_TYPES.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            placeholder="Optional: paste ingredients (comma-separated)"
            value={ingredientsA}
            onChange={(e) => setIngredientsA(e.target.value)}
            className="min-h-11"
            aria-label="First product ingredients"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="type-b">Second product</Label>
          <Select value={settings.typeB} onValueChange={(v) => set({ typeB: v })}>
            <SelectTrigger id="type-b" className="min-h-11">
              <SelectValue placeholder="Select second product" />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_TYPES.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            placeholder="Optional: paste ingredients (comma-separated)"
            value={ingredientsB}
            onChange={(e) => setIngredientsB(e.target.value)}
            className="min-h-11"
            aria-label="Second product ingredients"
          />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Check compatibility</Button>
      {result && (
        <Card>
          <CardContent className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Compatibility Score</span>
              <Badge variant={result.score >= 80 ? 'default' : result.score >= 50 ? 'secondary' : 'destructive'}>
                {result.score}%
              </Badge>
            </div>
            <Progress value={result.score} className="h-2" />
            <div className="space-y-2">
              <Label>Why</Label>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {result.reasons.map((r, i) => (
                  <li key={i} className="flex gap-2"><span>•</span>{r}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <Label>Suggested alternatives</Label>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {result.suggestions.map((s, i) => (
                  <li key={i} className="flex gap-2"><span>•</span>{s}</li>
                ))}
              </ul>
            </div>
            <Button variant="outline" className="min-h-11" onClick={copySummary}>Copy summary</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
