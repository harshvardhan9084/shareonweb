'use client'

// Party Planner — organizes guests, budget, food, and tasks for any event.
// Everything is computed in the browser; no data ever leaves this device.

import { useCallback, useState } from 'react'
import { Download, Plus, Trash2, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Guest { id: number; name: string; attending: boolean }
interface BudgetItem { id: number; name: string; amount: number }
interface FoodItem { id: number; name: string; qty: number; cost: number }
interface Task { id: number; title: string; done: boolean }

export function PartyPlannerTool() {
  const [settings, setSettings] = useToolSettings('party-planner', { eventName: 'My Party' })
  const [guests, setGuests] = useState<Guest[]>([])
  const [guestName, setGuestName] = useState('')
  const [budget, setBudget] = useState<BudgetItem[]>([])
  const [budgetName, setBudgetName] = useState('')
  const [budgetAmount, setBudgetAmount] = useState('')
  const [food, setFood] = useState<FoodItem[]>([])
  const [foodName, setFoodName] = useState('')
  const [foodQty, setFoodQty] = useState('')
  const [foodCost, setFoodCost] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskTitle, setTaskTitle] = useState('')
  const [tab, setTab] = useState<'guests' | 'budget' | 'food' | 'tasks'>('guests')

  const addGuest = useCallback(() => {
    if (!guestName.trim()) { toast.error('Enter a guest name.'); return }
    setGuests((g) => [...g, { id: Date.now(), name: guestName.trim(), attending: true }])
    setGuestName('')
  }, [guestName])

  const addBudget = useCallback(() => {
    const amt = parseFloat(budgetAmount)
    if (!budgetName.trim() || isNaN(amt) || amt < 0) { toast.error('Enter a valid item and amount.'); return }
    setBudget((b) => [...b, { id: Date.now(), name: budgetName.trim(), amount: amt }])
    setBudgetName('')
    setBudgetAmount('')
  }, [budgetName, budgetAmount])

  const addFood = useCallback(() => {
    const q = parseInt(foodQty)
    const c = parseFloat(foodCost)
    if (!foodName.trim() || isNaN(q) || q < 1 || isNaN(c) || c < 0) { toast.error('Enter a valid food item, quantity, and cost.'); return }
    setFood((f) => [...f, { id: Date.now(), name: foodName.trim(), qty: q, cost: c }])
    setFoodName('')
    setFoodQty('')
    setFoodCost('')
  }, [foodName, foodQty, foodCost])

  const addTask = useCallback(() => {
    if (!taskTitle.trim()) { toast.error('Enter a task description.'); return }
    setTasks((t) => [...t, { id: Date.now(), title: taskTitle.trim(), done: false }])
    setTaskTitle('')
  }, [taskTitle])

  const totalBudget = budget.reduce((s, b) => s + b.amount, 0)
  const totalFood = food.reduce((s, f) => s + f.cost * f.qty, 0)
  const totalSpent = totalBudget + totalFood
  const attendingCount = guests.filter((g) => g.attending).length
  const doneTasks = tasks.filter((t) => t.done).length

  const buildPlan = useCallback(() => {
    const lines = [
      `${settings.eventName} — Party Plan`,
      '='.repeat(Math.max(settings.eventName.length + 12, 1)),
      '',
      `Guests (${attendingCount} attending of ${guests.length} invited):`,
      ...guests.map((g) => `  ${g.attending ? '[x]' : '[ ]'} ${g.name}`),
      '',
      `Budget (total $${totalBudget.toFixed(2)}):`,
      ...budget.map((b) => `  ${b.name}: $${b.amount.toFixed(2)}`),
      '',
      `Food (total $${totalFood.toFixed(2)}):`,
      ...food.map((f) => `  ${f.name}: ${f.qty} × $${f.cost.toFixed(2)} = $${(f.qty * f.cost).toFixed(2)}`),
      '',
      `Tasks (${doneTasks}/${tasks.length} done):`,
      ...tasks.map((t) => `  ${t.done ? '[x]' : '[ ]'} ${t.title}`),
      '',
      `Total spent: $${totalSpent.toFixed(2)}`,
    ]
    return lines.join('\n')
  }, [settings.eventName, guests, budget, food, tasks, attendingCount, totalBudget, totalFood, totalSpent, doneTasks])

  const downloadPlan = useCallback(() => {
    const plan = buildPlan()
    const blob = new Blob([plan], { type: 'text/plain;charset=utf-8' })
    const base = settings.eventName.trim() || 'party'
    downloadBlob(blob, safeFilename(`${base.toLowerCase().replace(/\s+/g, '-')}-plan.txt`))
  }, [buildPlan, settings.eventName])

  const tabs = [
    { id: 'guests' as const, label: 'Guests' },
    { id: 'budget' as const, label: 'Budget' },
    { id: 'food' as const, label: 'Food' },
    { id: 'tasks' as const, label: 'Tasks' },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="event-name">Event name</Label>
        <Input id="event-name" value={settings.eventName} onChange={(e) => setSettings({ eventName: e.target.value })} className="min-h-11" />
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'default' : 'outline'} size="sm" className="min-h-11" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'guests' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input placeholder="Guest name" value={guestName} onChange={(e) => setGuestName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addGuest()} className="min-h-11" aria-label="Guest name" />
            <Button onClick={addGuest} className="min-h-11"><Plus className="h-4 w-4" /> Add</Button>
          </div>
          {guests.length === 0 && <p className="text-sm text-muted-foreground">No guests yet.</p>}
          {guests.map((g) => (
            <div key={g.id} className="flex items-center gap-2">
              <Checkbox id={`guest-${g.id}`} checked={g.attending} onCheckedChange={(v) => setGuests((gs) => gs.map((x) => x.id === g.id ? { ...x, attending: !!v } : x))} className="h-5 w-5" />
              <Label htmlFor={`guest-${g.id}`} className="flex-1">{g.name}</Label>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setGuests((gs) => gs.filter((x) => x.id !== g.id))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}

      {tab === 'budget' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input placeholder="Item" value={budgetName} onChange={(e) => setBudgetName(e.target.value)} className="min-h-11" aria-label="Budget item" />
            <Input type="number" min="0" step="0.01" placeholder="Amount" value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addBudget()} className="min-h-11" aria-label="Budget amount" />
            <Button onClick={addBudget} className="min-h-11"><Plus className="h-4 w-4" /> Add</Button>
          </div>
          <p className="text-sm text-muted-foreground">Total budget: ${totalBudget.toFixed(2)}</p>
          {budget.map((b) => (
            <div key={b.id} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{b.name}</span>
              <span className="text-sm font-medium">${b.amount.toFixed(2)}</span>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setBudget((bs) => bs.filter((x) => x.id !== b.id))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          {budget.length === 0 && <p className="text-sm text-muted-foreground">No budget items yet.</p>}
        </div>
      )}

      {tab === 'food' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input placeholder="Food item" value={foodName} onChange={(e) => setFoodName(e.target.value)} className="min-h-11" aria-label="Food item" />
            <Input type="number" min="1" placeholder="Qty" value={foodQty} onChange={(e) => setFoodQty(e.target.value)} className="min-h-11" aria-label="Quantity" />
            <Input type="number" min="0" step="0.01" placeholder="Cost" value={foodCost} onChange={(e) => setFoodCost(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFood()} className="min-h-11" aria-label="Cost" />
            <Button onClick={addFood} className="min-h-11"><Plus className="h-4 w-4" /> Add</Button>
          </div>
          <p className="text-sm text-muted-foreground">Total food cost: ${totalFood.toFixed(2)}</p>
          {food.map((f) => (
            <div key={f.id} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{f.name} × {f.qty}</span>
              <span className="text-sm font-medium">${(f.cost * f.qty).toFixed(2)}</span>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setFood((fs) => fs.filter((x) => x.id !== f.id))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          {food.length === 0 && <p className="text-sm text-muted-foreground">No food items yet.</p>}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input placeholder="Task description" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} className="min-h-11" aria-label="Task description" />
            <Button onClick={addTask} className="min-h-11"><Plus className="h-4 w-4" /> Add</Button>
          </div>
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-2">
              <Checkbox id={`task-${t.id}`} checked={t.done} onCheckedChange={(v) => setTasks((ts) => ts.map((x) => x.id === t.id ? { ...x, done: !!v } : x))} className="h-5 w-5" />
              <Label htmlFor={`task-${t.id}`} className="flex-1">{t.title}</Label>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          {tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks yet.</p>}
        </div>
      )}

      <div className="rounded-md border bg-background p-4">
        <h3 className="text-sm font-semibold">Summary</h3>
        <p className="text-sm text-muted-foreground">{attendingCount} attending · ${totalSpent.toFixed(2)} total · {doneTasks}/{tasks.length} tasks done</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(buildPlan())}><Check className="h-4 w-4" /> Copy plan</Button>
        <Button className="min-h-11 flex-1" onClick={downloadPlan}><Download className="h-4 w-4" /> Download plan</Button>
      </div>
    </div>
  )
}
