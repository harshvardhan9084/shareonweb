'use client'

// Flat Viewing Sheet — score and rank apartments you've viewed with weighted criteria
// and radar charts. All calculations run on-device; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  weightRent: 3,
  weightCommute: 3,
  weightSunlight: 2,
  weightNoise: 2,
  weightStorage: 2,
  weightLandlord: 2,
}

const CRITERIA = [
  { key: 'rent', label: 'Rent', color: '#ef4444' },
  { key: 'commute', label: 'Commute', color: '#3b82f6' },
  { key: 'sunlight', label: 'Sunlight', color: '#f59e0b' },
  { key: 'noise', label: 'Noise', color: '#8b5cf6' },
  { key: 'storage', label: 'Storage', color: '#10b981' },
  { key: 'landlord', label: 'Landlord', color: '#ec4899' },
] as const

interface Flat {
  id: number
  name: string
  scores: Record<string, number>
}

function RadarChart({ scores }: { scores: Record<string, number> }) {
  const size = 160
  const center = size / 2
  const radius = 60
  const points = CRITERIA.map((c, i) => {
    const angle = (Math.PI * 2 * i) / CRITERIA.length - Math.PI / 2
    const value = (scores[c.key] ?? 3) / 5
    return {
      x: center + radius * value * Math.cos(angle),
      y: center + radius * value * Math.sin(angle),
    }
  })
  const polygon = points.map((p) => `${p.x},${p.y}`).join(' ')
  const grid = [0.25, 0.5, 0.75, 1].map((f) => {
    const pts = CRITERIA.map((_, i) => {
      const angle = (Math.PI * 2 * i) / CRITERIA.length - Math.PI / 2
      return `${center + radius * f * Math.cos(angle)},${center + radius * f * Math.sin(angle)}`
    }).join(' ')
    return <polygon key={f} points={pts} fill="none" stroke="currentColor" strokeWidth="0.5" className="text-muted-foreground/30" />
  })
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      {grid}
      {CRITERIA.map((c, i) => {
        const angle = (Math.PI * 2 * i) / CRITERIA.length - Math.PI / 2
        const x = center + radius * Math.cos(angle)
        const y = center + radius * Math.sin(angle)
        return (
          <g key={c.key}>
            <line x1={center} y1={center} x2={x} y2={y} stroke="currentColor" strokeWidth="0.5" className="text-muted-foreground/30" />
            <text x={center + (radius + 18) * Math.cos(angle)} y={center + (radius + 18) * Math.sin(angle)} textAnchor="middle" dominantBaseline="middle" fontSize="10" className="fill-muted-foreground">
              {c.label}
            </text>
          </g>
        )
      })}
      <polygon points={polygon} fill={CRITERIA[0].color} fillOpacity="0.15" stroke={CRITERIA[0].color} strokeWidth="2" />
    </svg>
  )
}

export function HouseViewingComparisonSheetTool() {
  const [settings, set] = useToolSettings('house-viewing-comparison-sheet', DEFAULTS)
  const [flats, setFlats] = useState<Flat[]>([])
  const [name, setName] = useState('')
  const [scores, setScores] = useState<Record<string, number>>({ rent: 3, commute: 3, sunlight: 3, noise: 3, storage: 3, landlord: 3 })

  const addFlat = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a flat name first.')
      return
    }
    if (trimmed.length > 60) {
      toast.error('Flat name is too long (max 60 characters).')
      return
    }
    setFlats((prev) => [...prev, { id: Date.now(), name: trimmed, scores: { ...scores } }])
    setName('')
    setScores({ rent: 3, commute: 3, sunlight: 3, noise: 3, storage: 3, landlord: 3 })
  }, [name, scores])

  const removeFlat = useCallback((id: number) => {
    setFlats((prev) => prev.filter((f) => f.id !== id))
  }, [])

  const updateScore = useCallback((flatId: number, key: string, value: number) => {
    setFlats((prev) => prev.map((f) => (f.id === flatId ? { ...f, scores: { ...f.scores, [key]: value } } : f)))
  }, [])

  const weightedAverage = useCallback(
    (flat: Flat) => {
      const weights = {
        rent: settings.weightRent,
        commute: settings.weightCommute,
        sunlight: settings.weightSunlight,
        noise: settings.weightNoise,
        storage: settings.weightStorage,
        landlord: settings.weightLandlord,
      }
      const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0)
      if (totalWeight === 0) return 0
      const sum = CRITERIA.reduce((acc, c) => acc + (flat.scores[c.key] ?? 3) * weights[c.key], 0)
      return sum / totalWeight
    },
    [settings]
  )

  const ranked = useCallback(() => {
    return [...flats].sort((a, b) => weightedAverage(b) - weightedAverage(a))
  }, [flats, weightedAverage])

  const downloadCSV = useCallback(() => {
    if (flats.length === 0) {
      toast.error('Add at least one flat first.')
      return
    }
    const header = ['Flat', ...CRITERIA.map((c) => c.label), 'Weighted Average']
    const rows = flats.map((f) => [f.name, ...CRITERIA.map((c) => f.scores[c.key] ?? 3), weightedAverage(f).toFixed(2)])
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'flat-viewing-sheet.csv')
    toast.success('CSV downloaded.')
  }, [flats, weightedAverage])

  const copyRanked = useCallback(() => {
    if (flats.length === 0) {
      toast.error('Add at least one flat first.')
      return
    }
    const lines = ranked().map((f, i) => `${i + 1}. ${f.name} — ${weightedAverage(f).toFixed(2)}`)
    copyWithFeedback(lines.join('\n'))
  }, [flats, ranked, weightedAverage])

  const weightFields = [
    { key: 'weightRent', label: 'Rent' },
    { key: 'weightCommute', label: 'Commute' },
    { key: 'weightSunlight', label: 'Sunlight' },
    { key: 'weightNoise', label: 'Noise' },
    { key: 'weightStorage', label: 'Storage' },
    { key: 'weightLandlord', label: 'Landlord' },
  ] as const

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All scores and weights are processed in this browser tab — nothing is uploaded." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add a flat</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="flat-name">Flat name</Label>
            <Input id="flat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 2B Riverside" className="min-h-11" onKeyDown={(e) => { if (e.key === 'Enter') addFlat() }} />
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {CRITERIA.map((c) => (
              <div key={c.key} className="space-y-2">
                <Label htmlFor={`score-${c.key}`}>{c.label}</Label>
                <Select value={String(scores[c.key])} onValueChange={(v) => setScores((prev) => ({ ...prev, [c.key]: Number(v) }))}>
                  <SelectTrigger id={`score-${c.key}`} className="min-h-11 w-full">
                    <span>{scores[c.key]}</span>
                  </SelectTrigger>
                </Select>
              </div>
            ))}
          </div>
          <Button onClick={addFlat} className="min-h-11 w-full sm:w-auto">Add flat</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Weights</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {weightFields.map((w) => (
            <div key={w.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{w.label}</Label>
                <span className="text-sm text-muted-foreground">{settings[w.key]}</span>
              </div>
              <Slider min={1} max={5} step={1} value={[settings[w.key]]} onValueChange={(v) => set({ [w.key]: v[0] })} className="py-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {flats.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={downloadCSV}>Download CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={copyRanked}>Copy ranked list</Button>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ranked comparison</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {ranked().map((flat, i) => {
                const avg = weightedAverage(flat)
                const isWinner = i === 0 && flats.length > 1
                return (
                  <div key={flat.id} className={cn('rounded-lg border p-4 space-y-4', isWinner && 'border-primary bg-primary/5')}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground">#{i + 1}</span>
                        <h3 className="font-semibold">{flat.name}</h3>
                        {isWinner && <Badge>Winner</Badge>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">{avg.toFixed(2)}</span>
                        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeFlat(flat.id)}>Remove</Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {CRITERIA.map((c) => (
                        <div key={c.key} className="space-y-1">
                          <Label htmlFor={`${flat.id}-${c.key}`} className="text-xs text-muted-foreground">{c.label}</Label>
                          <Select value={String(flat.scores[c.key] ?? 3)} onValueChange={(v) => updateScore(flat.id, c.key, Number(v))}>
                            <SelectTrigger id={`${flat.id}-${c.key}`} className="min-h-11 w-full">
                              <span>{flat.scores[c.key] ?? 3}</span>
                            </SelectTrigger>
                          </Select>
                        </div>
                      ))}
                    </div>
                    <RadarChart scores={flat.scores} />
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
