'use client'

// Max Rep Estimator — estimates one-rep max from weight and reps using
// Epley and Brzycki formulas, saves lift history, and generates shareable
// summaries. All data stays in this browser via localStorage.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { exercise: 'Bench Press' }

const EXERCISES = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Barbell Row', 'Pull-up', 'Other']

interface LiftRecord {
  date: string
  weight: number
  reps: number
  epley: number
  brzycki: number
}

function computeEpley(weight: number, reps: number): number {
  return weight * (1 + reps / 30)
}

function computeBrzycki(weight: number, reps: number): number {
  return weight * (36 / (37 - reps))
}

const STORAGE_KEY = 'kontivo-max-rep-estimator-v1'
// Older builds saved the history under a bare key; kept as a read-only
// fallback so existing lift logs survive the move to the versioned key.
const LEGACY_KEY = 'max-rep-history'
const MAX_LIFTS = 100

function parseLift(value: unknown): LiftRecord | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const l = value as Record<string, unknown>
  if (typeof l.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(l.date) || Number.isNaN(new Date(`${l.date}T00:00:00`).getTime())) return null
  if (typeof l.weight !== 'number' || !Number.isFinite(l.weight) || l.weight <= 0 || l.weight > 10000) return null
  if (typeof l.reps !== 'number' || !Number.isInteger(l.reps) || l.reps < 1 || l.reps > 36) return null
  if (typeof l.epley !== 'number' || !Number.isFinite(l.epley) || l.epley < 0) return null
  if (typeof l.brzycki !== 'number' || !Number.isFinite(l.brzycki) || l.brzycki < 0) return null
  return { date: l.date, weight: l.weight, reps: l.reps, epley: l.epley, brzycki: l.brzycki }
}

/** Read the lift history back, the house way: exercise names must be ones
 *  the tool offers, every lift must be a real dated set inside the same
 *  bounds the form enforces, and each log keeps only its newest 100 sets. */
function loadStored(): Record<string, LiftRecord[]> | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const history: Record<string, LiftRecord[]> = {}
    for (const [exercise, lifts] of Object.entries(parsed).slice(0, EXERCISES.length)) {
      if (!EXERCISES.includes(exercise) || !Array.isArray(lifts)) continue
      const valid = lifts.map(parseLift).filter((l): l is LiftRecord => l !== null).slice(-MAX_LIFTS)
      if (valid.length > 0) history[exercise] = valid
    }
    return history
  } catch {
    return null
  }
}

export function MaxRepEstimatorTool() {
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [result, setResult] = useState<{ epley: number; brzycki: number; min: number; max: number } | null>(null)
  const [history, setHistory] = useState<Record<string, LiftRecord[]>>({})
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)
  const [settings, set] = useToolSettings('max-rep-estimator', DEFAULTS)

  // Load once after mount, via the house deferred probe: the first render
  // shows an empty history on both server and client, and saved lifts land
  // a tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setHistory(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the whole history once the deferred load has landed; before
  // that, a save would echo the empty first render back down into storage.
  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [history, loaded])

  const calculate = useCallback(() => {
    const w = parseFloat(weight)
    const r = parseInt(reps, 10)
    if (!w || w <= 0 || !isFinite(w)) {
      toast.error('Enter a valid weight.')
      return
    }
    if (!r || r < 1 || r > 36 || !isFinite(r)) {
      toast.error('Reps must be between 1 and 36.')
      return
    }
    if (w > 10000) {
      toast.error('Weight looks too high. Check your input.')
      return
    }
    const epley = computeEpley(w, r)
    const brzycki = computeBrzycki(w, r)
    const min = Math.min(epley, brzycki)
    const max = Math.max(epley, brzycki)
    setResult({ epley, brzycki, min, max })
  }, [weight, reps])

  const saveLift = useCallback(() => {
    if (!result) {
      toast.error('Calculate first before saving.')
      return
    }
    const record: LiftRecord = {
      date: new Date().toISOString().split('T')[0],
      weight: parseFloat(weight),
      reps: parseInt(reps, 10),
      epley: result.epley,
      brzycki: result.brzycki,
    }
    const key = settings.exercise
    const updated = {
      ...history,
      [key]: [...(history[key] || []), record],
    }
    setHistory(updated)
    toast.success('Lift saved to history.')
  }, [result, weight, reps, history, settings.exercise])

  const shareSummary = useCallback(() => {
    if (!result) {
      toast.error('Calculate first before sharing.')
      return
    }
    const pct = (p: number) => Math.round(result.max * (p / 100))
    const lines = [
      `Max Rep Estimator — ${settings.exercise}`,
      `Lifted: ${weight} kg × ${reps} reps`,
      `Estimated 1RM range: ${Math.round(result.min)}–${Math.round(result.max)} kg`,
      `Epley: ${Math.round(result.epley)} kg | Brzycki: ${Math.round(result.brzycki)} kg`,
      `Training targets:`,
      `  3 reps: ${pct(93)} kg (93%)`,
      `  5 reps: ${pct(87)} kg (87%)`,
      `  8 reps: ${pct(80)} kg (80%)`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [result, weight, reps, settings.exercise])

  const clearHistory = useCallback(() => {
    skipSaveRef.current = true
    setHistory({})
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* storage blocked; the in-memory clear still happens */
    }
    toast.success('History cleared.')
  }, [])

  const recentLifts = history[settings.exercise] || []
  const latest = recentLifts[recentLifts.length - 1]

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your lift data stays in this browser's local storage. Nothing is sent anywhere." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="exercise-select">Exercise</Label>
            <Select value={settings.exercise} onValueChange={(v) => set({ exercise: v })}>
              <SelectTrigger id="exercise-select" className="min-h-11">
                <SelectValue placeholder="Select exercise" />
              </SelectTrigger>
              <SelectContent>
                {EXERCISES.map((ex) => (
                  <SelectItem key={ex} value={ex}>{ex}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="weight-input">Weight (kg)</Label>
              <Input
                id="weight-input"
                type="number"
                min="1"
                placeholder="e.g. 80"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reps-input">Reps</Label>
              <Input
                id="reps-input"
                type="number"
                min="1"
                max="36"
                placeholder="e.g. 5"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={calculate} className="min-h-11 flex-1">Calculate 1RM</Button>
            <Button onClick={saveLift} variant="outline" className="min-h-11 flex-1">Save Lift</Button>
            <Button onClick={shareSummary} variant="secondary" className="min-h-11 flex-1">Share Summary</Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h3 className="text-lg font-semibold">Estimated 1RM</h3>
            <p className="text-2xl font-bold">
              {Math.round(result.min)}–{Math.round(result.max)} kg
            </p>
            <p className="text-sm text-muted-foreground">
              Epley: {Math.round(result.epley)} kg · Brzycki: {Math.round(result.brzycki)} kg
            </p>
            <div className="rounded-md border bg-muted p-3 text-sm">
              <p className="font-medium mb-2">Training percentages:</p>
              <p>3 reps: {Math.round(result.max * 0.93)} kg (93%)</p>
              <p>5 reps: {Math.round(result.max * 0.87)} kg (87%)</p>
              <p>8 reps: {Math.round(result.max * 0.8)} kg (80%)</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Lift History — {settings.exercise}</h3>
            <TwoStepClear question="Clear all lift history?" onErase={clearHistory} />
          </div>
          {recentLifts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No lifts saved yet for {settings.exercise}.</p>
          ) : (
            <div className="space-y-2">
              {recentLifts.slice(-5).reverse().map((lift, i) => (
                <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                  <span>{lift.date}</span>
                  <span>{lift.weight} kg × {lift.reps}</span>
                  <span className="font-medium">{Math.round(lift.epley)}–{Math.round(lift.brzycki)} kg</span>
                </div>
              ))}
            </div>
          )}
          {latest && (
            <p className="text-xs text-muted-foreground">
              Latest estimated 1RM: {Math.round(latest.epley)}–{Math.round(latest.brzycki)} kg
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}