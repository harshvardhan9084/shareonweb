'use client'

// CarBatteryGroupSize — compares BCI battery group sizes by dimensions, terminal
// location, and CCA. All data lives in this file; nothing leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { terminal: 'top', minCCA: 500 }

interface BatteryGroup {
  id: string
  name: string
  l: number
  w: number
  h: number
  terminal: 'top' | 'side'
  cca: number
  vehicles: string[]
}

const GROUPS: BatteryGroup[] = [
  { id: '24', name: 'Group 24', l: 10.25, w: 6.8, h: 8.9, terminal: 'top', cca: 600, vehicles: ['honda accord', 'toyota camry', 'nissan altima'] },
  { id: '35', name: 'Group 35', l: 9.06, w: 6.89, h: 8.86, terminal: 'top', cca: 650, vehicles: ['honda civic', 'toyota corolla', 'subaru outback'] },
  { id: '48', name: 'Group 48', l: 10.94, w: 6.89, h: 7.48, terminal: 'top', cca: 700, vehicles: ['bmw 3 series', 'mercedes c class', 'volkswagen jetta'] },
  { id: '65', name: 'Group 65', l: 12.06, w: 7.5, h: 7.56, terminal: 'top', cca: 800, vehicles: ['ford f150', 'chevy silverado', 'dodge ram'] },
  { id: '78', name: 'Group 78', l: 10.25, w: 7.06, h: 7.69, terminal: 'side', cca: 750, vehicles: ['ford f250', 'gmc sierra', 'chevy tahoe'] },
  { id: '34', name: 'Group 34', l: 10.25, w: 6.81, h: 7.87, terminal: 'top', cca: 680, vehicles: ['jeep wrangler', 'dodge challenger'] },
]

const parseDim = (s: string): number | null => {
  const t = s.trim().toLowerCase()
  if (!t) return null
  if (t.endsWith('mm')) {
    const n = parseFloat(t)
    return isNaN(n) ? null : n / 25.4
  }
  const n = parseFloat(t)
  return isNaN(n) ? null : n
}

const matchVehicles = (q: string, g: BatteryGroup): boolean => {
  const query = q.trim().toLowerCase()
  if (!query) return true
  return g.vehicles.some(v => v.includes(query) || query.includes(v))
}

export function CarBatteryGroupSizeTool() {
  const [vehicle, setVehicle] = useState('')
  const [lengthStr, setLengthStr] = useState('')
  const [widthStr, setWidthStr] = useState('')
  const [heightStr, setHeightStr] = useState('')
  const [settings, set] = useToolSettings('car-battery-group-size', DEFAULTS)

  const results = useMemo(() => {
    const dims = [parseDim(lengthStr), parseDim(widthStr), parseDim(heightStr)]
    const hasDims = dims.some(d => d !== null)
    let list = GROUPS.filter(g => g.terminal === settings.terminal && g.cca >= settings.minCCA)
    list = list.filter(g => matchVehicles(vehicle, g))
    if (hasDims) {
      list = list.filter((g, i) => {
        const d = dims[i]
        if (d === null) return true
        return Math.abs(g.l - d) < 1.5 || Math.abs(g.w - d) < 1.5 || Math.abs(g.h - d) < 1.5
      })
    }
    return list.sort((a, b) => b.cca - a.cca)
  }, [vehicle, lengthStr, widthStr, heightStr, settings.terminal, settings.minCCA])

  const recommendation = useMemo(() => results[0] ?? null, [results])

  const copyParts = useCallback(() => {
    if (results.length === 0) {
      toast.error('No matching groups — adjust your filters.')
      return
    }
    const text = results.map(g => g.name).join(', ')
    copyWithFeedback(text)
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All comparisons happen in this tab — your vehicle and dimensions never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="vehicle">Vehicle model (optional)</Label>
          <Input id="vehicle" placeholder="e.g. Honda Accord" value={vehicle} onChange={e => setVehicle(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="terminal">Terminal location</Label>
          <Select value={settings.terminal} onValueChange={v => set({ terminal: v })}>
            <SelectTrigger id="terminal" className="min-h-11 w-full">
              <span>{settings.terminal === 'top' ? 'Top post' : 'Side post'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top">Top post</SelectItem>
              <SelectItem value="side">Side post</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mincca">Minimum CCA</Label>
          <Input id="mincca" type="number" min={300} max={1000} step={50} value={settings.minCCA} onChange={e => set({ minCCA: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label>Rough dimensions (inches or mm)</Label>
          <div className="grid grid-cols-3 gap-2">
            <Input placeholder="L" value={lengthStr} onChange={e => setLengthStr(e.target.value)} className="min-h-11" aria-label="Length" />
            <Input placeholder="W" value={widthStr} onChange={e => setWidthStr(e.target.value)} className="min-h-11" aria-label="Width" />
            <Input placeholder="H" value={heightStr} onChange={e => setHeightStr(e.target.value)} className="min-h-11" aria-label="Height" />
          </div>
        </div>
      </div>
      <Button onClick={copyParts} className="min-h-11 w-full sm:w-auto">Copy part numbers</Button>
      {results.length === 0 ? (
        <p className="text-sm text-muted-foreground">No groups match your criteria. Try widening the CCA or clearing dimensions.</p>
      ) : (
        <div className="space-y-4">
          {recommendation && (
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm font-medium">Recommended: <span className="text-primary">{recommendation.name}</span></p>
              <p className="text-xs text-muted-foreground">{recommendation.l}" × {recommendation.w}" × {recommendation.h}" · {recommendation.cca} CCA</p>
            </div>
          )}
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Length</TableHead>
                  <TableHead>Width</TableHead>
                  <TableHead>Height</TableHead>
                  <TableHead>Terminal</TableHead>
                  <TableHead>CCA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map(g => (
                  <TableRow key={g.id}>
                    <TableCell className="font-medium">{g.name}</TableCell>
                    <TableCell>{g.l}"</TableCell>
                    <TableCell>{g.w}"</TableCell>
                    <TableCell>{g.h}"</TableCell>
                    <TableCell><Badge variant="outline">{g.terminal === 'top' ? 'Top' : 'Side'}</Badge></TableCell>
                    <TableCell>{g.cca}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
