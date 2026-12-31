'use client'

// Camp Menu Planner — plan meals for a camping trip, generate a shopping list,
// estimate calories, and export to CSV or PDF. All computation happens on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, DownloadAllButton, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { campers: 4, days: 3 }

interface Meal {
  id: string
  name: string
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  weightOz: number
  calories: number
  vegetarian: boolean
  vegan: boolean
  glutenFree: boolean
}

const PRESETS: Meal[] = [
  { id: 'b1', name: 'Oatmeal with berries', type: 'breakfast', weightOz: 4, calories: 300, vegetarian: true, vegan: true, glutenFree: true },
  { id: 'b2', name: 'Scrambled eggs & toast', type: 'breakfast', weightOz: 6, calories: 400, vegetarian: true, vegan: false, glutenFree: false },
  { id: 'b3', name: 'Pancakes with syrup', type: 'breakfast', weightOz: 7, calories: 500, vegetarian: true, vegan: false, glutenFree: false },
  { id: 'l1', name: 'Turkey & cheese wraps', type: 'lunch', weightOz: 8, calories: 550, vegetarian: false, vegan: false, glutenFree: false },
  { id: 'l2', name: 'Hummus & veggie pita', type: 'lunch', weightOz: 7, calories: 450, vegetarian: true, vegan: true, glutenFree: false },
  { id: 'l3', name: 'Tuna salad kit', type: 'lunch', weightOz: 6, calories: 400, vegetarian: false, vegan: false, glutenFree: true },
  { id: 'd1', name: 'Chili with rice', type: 'dinner', weightOz: 10, calories: 600, vegetarian: true, vegan: true, glutenFree: true },
  { id: 'd2', name: 'Pasta with tomato sauce', type: 'dinner', weightOz: 9, calories: 550, vegetarian: true, vegan: true, glutenFree: false },
  { id: 'd3', name: 'Chicken & veggie foil pack', type: 'dinner', weightOz: 11, calories: 650, vegetarian: false, vegan: false, glutenFree: true },
  { id: 's1', name: 'Trail mix', type: 'snack', weightOz: 3, calories: 200, vegetarian: true, vegan: true, glutenFree: true },
  { id: 's2', name: 'Granola bar', type: 'snack', weightOz: 2, calories: 150, vegetarian: true, vegan: true, glutenFree: false },
  { id: 's3', name: 'Beef jerky', type: 'snack', weightOz: 2, calories: 120, vegetarian: false, vegan: false, glutenFree: true },
]

export function CampMenuPlannerTool() {
  const [settings, set] = useToolSettings('camp-menu-planner', DEFAULTS)
  const [customMeals, setCustomMeals] = useState<Meal[]>([])
  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [filters, setFilters] = useState({ vegetarian: false, vegan: false, glutenFree: false })
  const [customName, setCustomName] = useState('')
  const [customType, setCustomType] = useState<Meal['type']>('snack')
  const [customWeight, setCustomWeight] = useState('3')
  const [customCalories, setCustomCalories] = useState('150')

  const allMeals = useMemo(() => [...PRESETS, ...customMeals], [customMeals])

  const filteredMeals = useMemo(() => {
    return allMeals.filter(m => {
      if (filters.vegetarian && !m.vegetarian) return false
      if (filters.vegan && !m.vegan) return false
      if (filters.glutenFree && !m.glutenFree) return false
      return true
    })
  }, [allMeals, filters])

  const addCustomMeal = useCallback(() => {
    if (!customName.trim()) {
      toast.error('Give your item a name.')
      return
    }
    const weight = parseFloat(customWeight)
    const calories = parseInt(customCalories, 10)
    if (!weight || weight <= 0 || !calories || calories <= 0) {
      toast.error('Weight and calories must be positive numbers.')
      return
    }
    const meal: Meal = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      type: customType,
      weightOz: weight,
      calories,
      vegetarian: true,
      vegan: true,
      glutenFree: true,
    }
    setCustomMeals(prev => [...prev, meal])
    setCustomName('')
    setCustomWeight('3')
    setCustomCalories('150')
    toast.success('Custom item added.')
  }, [customName, customType, customWeight, customCalories])

  const toggleMeal = useCallback((day: number, mealId: string) => {
    setSelected(prev => {
      const dayKey = String(day)
      const current = prev[dayKey] || []
      const next = current.includes(mealId) ? current.filter(id => id !== mealId) : [...current, mealId]
      return { ...prev, [dayKey]: next }
    })
  }, [])

  const selectedMeals = useMemo(() => {
    const result: Record<number, Meal[]> = {}
    for (let d = 1; d <= settings.days; d++) {
      const ids = selected[String(d)] || []
      result[d] = ids.map(id => allMeals.find(m => m.id === id)).filter(Boolean) as Meal[]
    }
    return result
  }, [selected, allMeals, settings.days])

  const totals = useMemo(() => {
    let totalWeightOz = 0
    let totalCalories = 0
    const perType: Record<string, { weight: number; calories: number }> = {
      breakfast: { weight: 0, calories: 0 },
      lunch: { weight: 0, calories: 0 },
      dinner: { weight: 0, calories: 0 },
      snack: { weight: 0, calories: 0 },
    }
    for (let d = 1; d <= settings.days; d++) {
      for (const meal of selectedMeals[d] || []) {
        totalWeightOz += meal.weightOz
        totalCalories += meal.calories
        perType[meal.type].weight += meal.weightOz
        perType[meal.type].calories += meal.calories
      }
    }
    const perPersonLbs = (totalWeightOz * settings.days) / (16 * settings.campers)
    return { totalWeightOz, totalCalories, perType, perPersonLbs }
  }, [selectedMeals, settings.days, settings.campers])

  const shoppingList = useMemo(() => {
    const map = new Map<string, { name: string; weightOz: number; calories: number }>()
    for (let d = 1; d <= settings.days; d++) {
      for (const meal of selectedMeals[d] || []) {
        const existing = map.get(meal.id)
        if (existing) {
          existing.weightOz += meal.weightOz
          existing.calories += meal.calories
        } else {
          map.set(meal.id, { name: meal.name, weightOz: meal.weightOz, calories: meal.calories })
        }
      }
    }
    return Array.from(map.values())
  }, [selectedMeals, settings.days])

  const exportCsv = useCallback(() => {
    if (shoppingList.length === 0) {
      toast.error('Add some meals first.')
      return
    }
    const rows = [
      ['Item', 'Total Weight (oz)', 'Total Calories'],
      ...shoppingList.map(item => [item.name, String(item.weightOz), String(item.calories)]),
    ]
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('camp-menu-shopping-list.csv'))
  }, [shoppingList])

  const exportPdf = useCallback(() => {
    if (shoppingList.length === 0) {
      toast.error('Add some meals first.')
      return
    }
    const lines = [
      'Camp Menu Plan',
      `Campers: ${settings.campers} | Days: ${settings.days}`,
      '',
      'SHOPPING LIST',
      ...shoppingList.map(i => `- ${i.name} (${i.weightOz} oz, ${i.calories} cal)`),
      '',
      'TOTALS',
      `Total weight: ${(totals.totalWeightOz / 16).toFixed(1)} lbs (${formatBytes(totals.totalWeightOz * 28.3495)})`,
      `Total calories: ${totals.totalCalories}`,
      `Weight per person: ${totals.perPersonLbs.toFixed(1)} lbs`,
    ]
    if (totals.perPersonLbs > 30) {
      lines.push('', '⚠ WARNING: Pack weight exceeds 30 lbs per person!')
    }
    const html = `<html><body><pre>${lines.map(l => l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join('\n')}</pre></body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, safeFilename('camp-menu-plan.pdf'))
  }, [shoppingList, totals, settings])

  const menuItems = useMemo(() => {
    const items: { day: number; meal: Meal }[] = []
    for (let d = 1; d <= settings.days; d++) {
      for (const meal of selectedMeals[d] || []) {
        items.push({ day: d, meal })
      }
    }
    return items
  }, [selectedMeals, settings.days])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your menu and data never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="campers">Number of campers</Label>
          <Input
            id="campers"
            type="number"
            min={1}
            max={50}
            value={settings.campers}
            onChange={(e) => set({ campers: Math.max(1, parseInt(e.target.value, 10) || 1) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days">Number of days</Label>
          <Input
            id="days"
            type="number"
            min={1}
            max={30}
            value={settings.days}
            onChange={(e) => set({ days: Math.max(1, parseInt(e.target.value, 10) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <Separator />

      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.vegetarian}
            onCheckedChange={(v) => setFilters(f => ({ ...f, vegetarian: !!v }))}
          />
          Vegetarian
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.vegan}
            onCheckedChange={(v) => setFilters(f => ({ ...f, vegan: !!v }))}
          />
          Vegan
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.glutenFree}
            onCheckedChange={(v) => setFilters(f => ({ ...f, glutenFree: !!v }))}
          />
          Gluten-free
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add custom item</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="custom-name">Item name</Label>
              <Input
                id="custom-name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Instant coffee"
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="custom-type">Type</Label>
                <Select value={customType} onValueChange={(v) => setCustomType(v as Meal['type'])}>
                  <SelectTrigger id="custom-type" className="min-h-11">
                    <span>{customType}</span>
                  </SelectTrigger>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="custom-weight">Weight (oz)</Label>
                <Input
                  id="custom-weight"
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={customWeight}
                  onChange={(e) => setCustomWeight(e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="custom-calories">Calories</Label>
                <Input
                  id="custom-calories"
                  type="number"
                  min={1}
                  step={1}
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  className="min-h-11"
                />
              </div>
            </div>
            <Button onClick={addCustomMeal} className="min-h-11 w-full">Add item</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Available meals</CardTitle>
          </CardHeader>
          <CardContent className="max-h-80 space-y-2 overflow-y-auto">
            {filteredMeals.map(meal => (
              <div key={meal.id} className="flex items-center justify-between gap-2 rounded-md border p-2">
                <div>
                  <p className="text-sm font-medium">{meal.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {meal.type} · {meal.weightOz} oz · {meal.calories} cal
                  </p>
                </div>
                <div className="flex gap-1">
                  {meal.vegetarian && <Badge variant="secondary">V</Badge>}
                  {meal.vegan && <Badge variant="secondary">VG</Badge>}
                  {meal.glutenFree && <Badge variant="secondary">GF</Badge>}
                </div>
              </div>
            ))}
            {filteredMeals.length === 0 && (
              <p className="text-sm text-muted-foreground">No meals match the current filters.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Day-by-day menu</h2>
          <TwoStepClear
            question="Clear the entire menu?"
            onErase={() => setSelected({})}
            trigger={<Button variant="outline" className="min-h-11">Clear menu</Button>}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: settings.days }, (_, i) => i + 1).map(day => (
            <Card key={day}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Day {day}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <div className="flex flex-wrap gap-1">
                  {filteredMeals.filter(m => m.type === 'breakfast').map(m => (
                    <button
                      key={m.id}
                      onClick={() => toggleMeal(day, m.id)}
                      className={`min-h-11 rounded-md border px-2 py-1 text-xs transition-colors ${
                        (selected[String(day)] || []).includes(m.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'hover:bg-accent'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {filteredMeals.filter(m => m.type === 'lunch').map(m => (
                    <button
                      key={m.id}
                      onClick={() => toggleMeal(day, m.id)}
                      className={`min-h-11 rounded-md border px-2 py-1 text-xs transition-colors ${
                        (selected[String(day)] || []).includes(m.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'hover:bg-accent'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {filteredMeals.filter(m => m.type === 'dinner').map(m => (
                    <button
                      key={m.id}
                      onClick={() => toggleMeal(day, m.id)}
                      className={`min-h-11 rounded-md border px-2 py-1 text-xs transition-colors ${
                        (selected[String(day)] || []).includes(m.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'hover:bg-accent'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {filteredMeals.filter(m => m.type === 'snack').map(m => (
                    <button
                      key={m.id}
                      onClick={() => toggleMeal(day, m.id)}
                      className={`min-h-11 rounded-md border px-2 py-1 text-xs transition-colors ${
                        (selected[String(day)] || []).includes(m.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'hover:bg-accent'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {menuItems.length > 0 && (
        <>
          <Separator />
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Shopping list</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Items</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {shoppingList.map(item => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <span>{item.name}</span>
                      <span className="text-muted-foreground">
                        {item.weightOz} oz · {item.calories} cal
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Totals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Total weight</span>
                    <span className="font-medium">{(totals.totalWeightOz / 16).toFixed(1)} lbs</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total calories</span>
                    <span className="font-medium">{totals.totalCalories.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Weight per person</span>
                    <span className="font-medium">{totals.perPersonLbs.toFixed(1)} lbs</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Breakfast</span>
                    <span>{totals.perType.breakfast.weight} oz</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lunch</span>
                    <span>{totals.perType.lunch.weight} oz</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dinner</span>
                    <span>{totals.perType.dinner.weight} oz</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Snacks</span>
                    <span>{totals.perType.snack.weight} oz</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {totals.perPersonLbs > 30 && (
              <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                ⚠ Warning: Total consumable weight exceeds 30 lbs per person ({totals.perPersonLbs.toFixed(1)} lbs/person). Consider lighter meal options.
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button onClick={exportCsv} className="min-h-11">Export CSV</Button>
              <Button onClick={exportPdf} variant="outline" className="min-h-11">Export PDF</Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}