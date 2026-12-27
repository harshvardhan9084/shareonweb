'use client'

// Patch Test Guide — generates a personalized patch test protocol from an ingredient list.
// Runs fully on-device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { skinType: 'normal' }

const HIGH_RISK = ['parfum', 'fragrance', 'alcohol', 'denatured alcohol', 'essential oil', 'citrus', 'linalool', 'limonene', 'citral', 'eugenol', 'cinnamal', 'benzyl alcohol', 'cetearyl alcohol', 'sodium lauryl sulfate', 'sls', 'sodium laureth sulfate', 'sles', 'retinol', 'retinoid', 'aha', 'alpha hydroxy acid', 'glycolic acid', 'lactic acid', 'bha', 'salicylic acid', 'benzoyl peroxide', 'vitamin c', 'ascorbic acid', 'niacinamide', 'peptide']

const ALLERGENS = ['parfum', 'fragrance', 'linalool', 'limonene', 'citral', 'eugenol', 'cinnamal', 'coumarin', 'geraniol', 'hydroxycitronellal', 'isoeugenol', 'amyl cinnamal', 'benzyl benzoate', 'benzyl salicylate', 'hexyl cinnamal', 'methyl 2-octynoate', 'citronellol', 'farnesol', 'benzyl cinnamate', 'anise alcohol', 'cinnamyl alcohol']

const COMEDOGENIC = ['coconut oil', 'cocoa butter', 'shea butter', 'isopropyl myristate', 'isopropyl palmitate', 'lanolin', 'acetylated lanolin', 'myristic acid', 'palmitic acid', 'stearic acid', 'oleic acid', 'linoleic acid', 'sodium lauryl sulfate', 'dimethicone', 'cyclomethicone', 'cetyl alcohol', 'stearyl alcohol', 'lauric acid', 'caprylic acid', 'decyl oleate', 'octyl stearate', 'isostearyl isostearate', 'myristyl myristate', 'cetyl palmitate']

const CATEGORY_MAP: { label: string; keywords: string[]; days: number; hours: string }[] = [
  { label: 'Actives', keywords: ['retinol', 'retinoid', 'aha', 'glycolic acid', 'lactic acid', 'bha', 'salicylic acid', 'benzoyl peroxide', 'vitamin c', 'ascorbic acid', 'niacinamide', 'peptide'], days: 2, hours: '24–48h' },
  { label: 'Fragrances', keywords: ['parfum', 'fragrance', 'essential oil', 'linalool', 'limonene', 'citral', 'eugenol', 'cinnamal', 'citrus'], days: 1, hours: '24h' },
  { label: 'Preservatives', keywords: ['phenoxyethanol', 'paraben', 'methylparaben', 'propylparaben', 'sorbic acid', 'potassium sorbate', 'benzoic acid', 'sodium benzoate', 'diazolidinyl urea', 'imidazolidinyl urea', 'quaternium-15', 'formaldehyde', 'methylisothiazolinone', 'methylchloroisothiazolinone'], days: 1, hours: '24h' },
]

function classifyIngredient(ing: string): { highRisk: boolean; allergen: boolean; comedogenic: boolean; category?: string } {
  const lower = ing.toLowerCase().trim()
  const highRisk = HIGH_RISK.some((k) => lower.includes(k))
  const allergen = ALLERGENS.some((k) => lower.includes(k))
  const comedogenic = COMEDOGENIC.some((k) => lower.includes(k))
  const cat = CATEGORY_MAP.find((c) => c.keywords.some((k) => lower.includes(k)))
  return { highRisk, allergen, comedogenic, category: cat?.label }
}

interface ProtocolItem {
  ingredient: string
  highRisk: boolean
  allergen: boolean
  comedogenic: boolean
  category?: string
  area: string
  duration: string
  startDate: string
  endDate: string
  checked: boolean
}

const AREAS: Record<string, string> = {
  sensitive: 'inner forearm near the elbow',
  normal: 'jawline or behind the ear',
  oily: 'jawline (avoid T-zone)',
  combination: 'inner forearm or jawline',
}

const SKIN_NOTES: Record<string, string> = {
  sensitive: 'Use the gentlest area and wait the full 48h.',
  normal: 'You can use the jawline for a reliable read.',
  oily: 'Avoid the T-zone; the jawline is more representative.',
  combination: 'Either area works; keep it consistent across tests.',
}

export function SkincarePatchTestGuideTool() {
  const [ingredientsText, setIngredientsText] = useState('')
  const [protocol, setProtocol] = useState<ProtocolItem[]>([])
  const [settings, set] = useToolSettings('skincare-patch-test-guide', DEFAULTS)

  const ingredients = useMemo(
    () => ingredientsText.split(/[,\n;]/).map((s) => s.trim()).filter(Boolean),
    [ingredientsText]
  )

  const run = useCallback(() => {
    if (!ingredients.length) {
      toast.error('Paste an ingredient list first.')
      return
    }
    const today = new Date()
    const items: ProtocolItem[] = ingredients.map((ing, i) => {
      const info = classifyIngredient(ing)
      const cat = CATEGORY_MAP.find((c) => c.label === info.category)
      const days = cat ? cat.days : 1
      const start = new Date(today)
      start.setDate(start.getDate() + i)
      const end = new Date(start)
      end.setDate(end.getDate() + days)
      return {
        ingredient: ing,
        highRisk: info.highRisk,
        allergen: info.allergen,
        comedogenic: info.comedogenic,
        category: info.category,
        area: AREAS[settings.skinType] ?? AREAS.normal,
        duration: cat ? cat.hours : '24–48h',
        startDate: start.toLocaleDateString(),
        endDate: end.toLocaleDateString(),
        checked: false,
      }
    })
    setProtocol(items)
  }, [ingredients, settings.skinType])

  const toggleItem = useCallback((index: number) => {
    setProtocol((prev) => prev.map((item, i) => (i === index ? { ...item, checked: !item.checked } : item)))
  }, [])

  const printChecklist = useCallback(() => {
    if (!protocol.length) {
      toast.error('Generate a protocol first.')
      return
    }
    const content = protocol.map((p) => `[${p.checked ? 'x' : ' '}] ${p.ingredient} — ${p.area} (${p.duration}) ${p.startDate} → ${p.endDate}`).join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('patch-test-checklist.txt'))
  }, [protocol])

  const copyProtocol = useCallback(() => {
    if (!protocol.length) {
      toast.error('Generate a protocol first.')
      return
    }
    const content = protocol.map((p) => `[${p.checked ? 'x' : ' '}] ${p.ingredient} — ${p.area} (${p.duration}) ${p.startDate} → ${p.endDate}`).join('\n')
    copyWithFeedback(content)
  }, [protocol])

  const riskCount = useMemo(() => protocol.filter((p) => p.highRisk || p.allergen || p.comedogenic).length, [protocol])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your ingredient list never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ingredients">Ingredient list</Label>
        <Textarea
          id="ingredients"
          value={ingredientsText}
          onChange={(e) => setIngredientsText(e.target.value)}
          placeholder="e.g. Water, Glycerin, Niacinamide, Fragrance, Phenoxyethanol"
          className="min-h-32 min-h-11"
        />
        <p className="text-xs text-muted-foreground">Separate ingredients with commas or line breaks.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="skin-type">Skin type</Label>
        <Select value={settings.skinType} onValueChange={(v) => set({ skinType: v })}>
          <SelectTrigger id="skin-type" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select skin type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sensitive">Sensitive</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="oily">Oily</SelectItem>
            <SelectItem value="combination">Combination</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate protocol</Button>
      {protocol.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{protocol.length} ingredients</Badge>
              {riskCount > 0 && <Badge variant="destructive">{riskCount} flagged</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">{SKIN_NOTES[settings.skinType]}</p>
            <Separator />
            <div className="space-y-3">
              {protocol.map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-md border p-3">
                  <Checkbox
                    checked={item.checked}
                    onCheckedChange={() => toggleItem(i)}
                    aria-label={`Mark ${item.ingredient} as tested`}
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{item.ingredient}</span>
                      {item.category && <Badge variant="outline">{item.category}</Badge>}
                      {item.highRisk && <Badge variant="destructive">High risk</Badge>}
                      {item.allergen && <Badge variant="secondary">Allergen</Badge>}
                      {item.comedogenic && <Badge variant="secondary">Comedogenic</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">Test on {item.area} — {item.duration}</p>
                    <p className="text-xs text-muted-foreground">{item.startDate} → {item.endDate}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={copyProtocol} className="min-h-11">Copy protocols</Button>
              <Button variant="outline" onClick={printChecklist} className="min-h-11">Download checklist</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}