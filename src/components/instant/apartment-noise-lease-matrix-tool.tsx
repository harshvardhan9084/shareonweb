'use client'

// Noise Compat Matrix — compares roommates' wake/loud hour ranges, scores pairwise
// overlap, shows a colored matrix, and suggests mitigations. All client-side.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Roommate {
  id: number
  name: string
  wakeStart: number
  wakeEnd: number
  loudStart: number
  loudEnd: number
}

const emptyRoommate = (id: number): Roommate => ({
  id,
  name: '',
  wakeStart: 7,
  wakeEnd: 8,
  loudStart: 22,
  loudEnd: 23,
})

function overlapMins(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  // Handle overnight ranges (end < start means it wraps past midnight)
  const norm = (s: number, e: number): [number, number] => {
    if (e <= s) return [s, e + 24]
    return [s, e]
  }
  const [as, ae] = norm(aStart, aEnd)
  const [bs, be] = norm(bStart, bEnd)
  const s = Math.max(as, bs)
  const e = Math.min(ae, be)
  return Math.max(0, e - s) * 60
}

function scorePair(a: Roommate, b: Roommate): number {
  return (
    overlapMins(a.wakeStart, a.wakeEnd, b.loudStart, b.loudEnd) +
    overlapMins(b.wakeStart, b.wakeEnd, a.loudStart, a.loudEnd) +
    overlapMins(a.wakeStart, a.wakeEnd, b.wakeStart, b.wakeEnd) * 0.5 +
    overlapMins(a.loudStart, a.loudEnd, b.loudStart, b.loudEnd) * 0.5
  )
}

function mitigationFor(a: Roommate, b: Roommate, score: number): string {
  const wakeLoud =
    overlapMins(a.wakeStart, a.wakeEnd, b.loudStart, b.loudEnd) +
    overlapMins(b.wakeStart, b.wakeEnd, a.loudStart, a.loudEnd)
  if (score >= 180) {
    return `Strong overlap — consider swapping ${a.name}'s and ${b.name}'s rooms or agreeing on shared quiet hours.`
  }
  if (wakeLoud > 0) {
    return `${a.name} and ${b.name} overlap on wake/loud times — a headphone rule during those hours would help.`
  }
  return `Minor overlap — a quick chat about preferred quiet times should be enough.`
}

export function ApartmentNoiseLeaseMatrixTool() {
  const [roommates, setRoommates] = useState<Roommate[]>([emptyRoommate(1), emptyRoommate(2)])
  const [, set] = useToolSettings('apartment-noise-lease-matrix', DEFAULTS)

  const update = useCallback((id: number, patch: Partial<Roommate>) => {
    setRoommates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const add = useCallback(() => {
    setRoommates((prev) => [...prev, emptyRoommate(Date.now())])
  }, [])

  const remove = useCallback((id: number) => {
    setRoommates((prev) => (prev.length <= 2 ? prev : prev.filter((r) => r.id !== id)))
  }, [])

  const pairs = roommates.flatMap((a, i) =>
    roommates.slice(i + 1).map((b) => ({ a, b, score: scorePair(a, b) }))
  )

  const sortedPairs = [...pairs].sort((x, y) => y.score - x.score)

  const copyRanking = useCallback(() => {
    const valid = roommates.filter((r) => r.name.trim())
    if (valid.length < 2) {
      toast.error('Add at least two named roommates first.')
      return
    }
    const lines = sortedPairs
      .filter((p) => p.a.name.trim() && p.b.name.trim())
      .map((p, i) => `${i + 1}. ${p.a.name} ↔ ${p.b.name}: ${Math.round(p.score)} min overlap`)
    copyWithFeedback(lines.join('\n'))
  }, [sortedPairs, roommates])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Roommate schedules and scores stay in this tab — nothing is uploaded." />

      <div className="space-y-3">
        {roommates.map((r, i) => (
          <div key={r.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor={`name-${r.id}`} className="sr-only">Roommate {i + 1} name</Label>
              <Input
                id={`name-${r.id}`}
                value={r.name}
                onChange={(e) => update(r.id, { name: e.target.value })}
                placeholder={`Roommate ${i + 1} name`}
                className="min-h-11 flex-1"
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => remove(r.id)}
                aria-label={`Remove roommate ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor={`wake-${r.id}`} className="text-xs">Wake hours</Label>
                <div className="flex items-center gap-1">
                  <Input
                    id={`wake-${r.id}`}
                    type="number"
                    min={0}
                    max={23}
                    value={r.wakeStart}
                    onChange={(e) => update(r.id, { wakeStart: Number(e.target.value) })}
                    className="min-h-11"
                  />
                  <span className="text-muted-foreground">–</span>
                  <Input
                    type="number"
                    min={0}
                    max={23}
                    value={r.wakeEnd}
                    onChange={(e) => update(r.id, { wakeEnd: Number(e.target.value) })}
                    aria-label={`Wake end hour for ${r.name || `roommate ${i + 1}`}`}
                    className="min-h-11"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`loud-${r.id}`} className="text-xs">Loud hours</Label>
                <div className="flex items-center gap-1">
                  <Input
                    id={`loud-${r.id}`}
                    type="number"
                    min={0}
                    max={23}
                    value={r.loudStart}
                    onChange={(e) => update(r.id, { loudStart: Number(e.target.value) })}
                    className="min-h-11"
                  />
                  <span className="text-muted-foreground">–</span>
                  <Input
                    type="number"
                    min={0}
                    max={23}
                    value={r.loudEnd}
                    onChange={(e) => update(r.id, { loudEnd: Number(e.target.value) })}
                    aria-label={`Loud end hour for ${r.name || `roommate ${i + 1}`}`}
                    className="min-h-11"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
        <Button variant="outline" onClick={add} className="min-h-11 w-full">
          <Plus className="h-4 w-4 mr-2" /> Add roommate
        </Button>
      </div>

      {roommates.filter((r) => r.name.trim()).length >= 2 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Conflict matrix</h3>
            <Button variant="outline" size="sm" onClick={copyRanking} className="min-h-11">
              <Copy className="h-4 w-4 mr-2" /> Copy ranking
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left font-medium text-muted-foreground p-2"></th>
                  {roommates.filter((r) => r.name.trim()).map((r) => (
                    <th key={r.id} className="text-left font-medium p-2 max-w-24 truncate">{r.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roommates.filter((r) => r.name.trim()).map((r, i) => (
                  <tr key={r.id}>
                    <td className="p-2 font-medium max-w-24 truncate">{r.name}</td>
                    {roommates.filter((x) => x.name.trim()).map((c, j) => {
                      if (j <= i) return <td key={c.id} className="p-2" />
                      const pair = pairs.find(
                        (p) =>
                          (p.a.id === r.id && p.b.id === c.id) ||
                          (p.a.id === c.id && p.b.id === r.id)
                      )
                      const score = pair ? pair.score : 0
                      const bg =
                        score >= 180 ? 'bg-red-500/20' : score >= 60 ? 'bg-amber-500/20' : 'bg-green-500/20'
                      return (
                        <td key={c.id} className="p-2">
                          <button
                            className={`w-full min-h-11 rounded-md border px-2 py-1 text-xs text-left ${bg}`}
                            onClick={() =>
                              toast.info(mitigationFor(r, c, score), { duration: 5000 })
                            }
                          >
                            <span className="font-medium">{Math.round(score)} min</span>
                            <span className="block text-muted-foreground">tap for fix</span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-md border bg-muted/50 p-3 text-sm space-y-1">
            <p className="font-medium">Most conflicting pair</p>
            {sortedPairs[0] && (
              <p className="text-muted-foreground">
                {sortedPairs[0].a.name} ↔ {sortedPairs[0].b.name} —{' '}
                {Math.round(sortedPairs[0].score)} min overlap. {mitigationFor(sortedPairs[0].a, sortedPairs[0].b, sortedPairs[0].score)}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
