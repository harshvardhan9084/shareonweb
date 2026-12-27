'use client'

// Tankmate Compatibility Advisor — picks up to 12 species from a built-in database,
// computes pairwise conflicts (temperament, size gap, pH/temp overlap), flags tank-size
// issues, and shows a matrix plus plain-language suggestions. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SPECIES = [
  { id: 'neon', name: 'Neon Tetra', temperament: 'peaceful', minTank: 10, ph: [6, 7.5], temp: [22, 26], size: 4 },
  { id: 'guppy', name: 'Guppy', temperament: 'peaceful', minTank: 10, ph: [6.8, 7.8], temp: [22, 28], size: 5 },
  { id: 'cory', name: 'Corydoras Catfish', temperament: 'peaceful', minTank: 20, ph: [6, 7.5], temp: [22, 26], size: 6 },
  { id: 'cherry', name: 'Cherry Shrimp', temperament: 'peaceful', minTank: 5, ph: [6.5, 8], temp: [20, 26], size: 3 },
  { id: 'betta', name: 'Betta', temperament: 'aggressive', minTank: 10, ph: [6.5, 7.5], temp: [24, 28], size: 7 },
  { id: 'angelfish', name: 'Angelfish', temperament: 'semi-aggressive', minTank: 30, ph: [6, 7.5], temp: [24, 28], size: 15 },
  { id: 'molly', name: 'Molly', temperament: 'peaceful', minTank: 20, ph: [7.5, 8.5], temp: [24, 28], size: 8 },
  { id: 'platy', name: 'Platy', temperament: 'peaceful', minTank: 10, ph: [7, 8.2], temp: [22, 28], size: 6 },
  { id: 'danio', name: 'Zebra Danio', temperament: 'peaceful', minTank: 10, ph: [6.5, 7.5], temp: [20, 26], size: 5 },
  { id: 'bristlenose', name: 'Bristlenose Pleco', temperament: 'peaceful', minTank: 30, ph: [6.5, 7.5], temp: [22, 26], size: 12 },
  { id: 'gourami', name: 'Dwarf Gourami', temperament: 'peaceful', minTank: 10, ph: [6.5, 7.5], temp: [24, 28], size: 7 },
  { id: 'oscar', name: 'Oscar', temperament: 'aggressive', minTank: 55, ph: [6, 7.5], temp: [24, 28], size: 30 },
  { id: 'red-tail', name: 'Red-tailed Black Shark', temperament: 'semi-aggressive', minTank: 40, ph: [6.5, 7.5], temp: [22, 26], size: 15 },
  { id: 'kuhli', name: 'Kuhli Loach', temperament: 'peaceful', minTank: 20, ph: [6, 7], temp: [24, 28], size: 10 },
  { id: 'swordtail', name: 'Swordtail', temperament: 'peaceful', minTank: 20, ph: [7, 8.2], temp: [22, 28], size: 10 },
  { id: 'convict', name: 'Convict Cichlid', temperament: 'aggressive', minTank: 30, ph: [6.5, 8], temp: [22, 28], size: 12 },
]

const DEFAULTS = { lastPasted: '' }

const temperamentRank = { peaceful: 0, 'semi-aggressive': 1, aggressive: 2 }

function overlap(a: [number, number], b: [number, number]) {
  return Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))
}

function conflict(a: (typeof SPECIES)[number], b: (typeof SPECIES)[number]) {
  const tRankA = temperamentRank[a.temperament]
  const tRankB = temperamentRank[b.temperament]
  const tDiff = Math.abs(tRankA - tRankB)
  if (tDiff >= 2) return { level: 'red', reason: `${a.name} and ${b.name} have incompatible temperaments (${a.temperament} vs ${b.temperament}).` }
  if (tDiff === 1) return { level: 'yellow', reason: `${a.name} and ${b.name} may squabble — watch for fin nipping.` }

  const sizeRatio = Math.max(a.size, b.size) / Math.min(a.size, b.size)
  if (sizeRatio > 2.5) return { level: 'yellow', reason: `${a.name} (${a.size} cm) and ${b.name} (${b.size} cm) have a large size gap — the smaller one could become a snack.` }

  const phOverlap = overlap(a.ph as [number, number], b.ph as [number, number])
  const tempOverlap = overlap(a.temp as [number, number], b.temp as [number, number])
  if (phOverlap < 0.5 || tempOverlap < 1) {
    return { level: 'yellow', reason: `${a.name} and ${b.name} have very different water parameter preferences (pH ${a.ph.join('-')} vs ${b.ph.join('-')}).` }
  }

  return { level: 'green', reason: `${a.name} and ${b.name} should be compatible.` }
}

export function AquariumFishCompatibilityTool() {
  const [selected, setSelected] = useState<string[]>([])
  const [pasteText, setPasteText] = useState('')
  const [settings, set] = useToolSettings('aquarium-fish-compatibility', DEFAULTS)

  const addSpecies = useCallback((id: string) => {
    if (!id) return
    setSelected((prev) => {
      if (prev.includes(id)) { toast.info('That species is already in your list.'); return prev }
      if (prev.length >= 12) { toast.error('You can select up to 12 species.'); return prev }
      return [...prev, id]
    })
  }, [])

  const removeSpecies = useCallback((id: string) => {
    setSelected((prev) => prev.filter((s) => s !== id))
  }, [])

  const pasteRun = useCallback(() => {
    const names = pasteText.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    if (names.length === 0) { toast.error('Paste some species names first.'); return }
    const found: string[] = []
    const missing: string[] = []
    for (const n of names) {
      const sp = SPECIES.find((s) => s.name.toLowerCase().includes(n) || n.includes(s.name.toLowerCase()))
      if (sp) found.push(sp.id)
      else missing.push(n)
    }
    if (missing.length) toast.warning(`Not found: ${missing.join(', ')}`)
    if (found.length === 0) { toast.error('No recognized species in your list.'); return }
    setSelected(found.slice(0, 12))
    set({ lastPasted: pasteText })
  }, [pasteText, set])

  const matrix = useMemo(() => {
    const items = selected.map((id) => SPECIES.find((s) => s.id === id)!).filter(Boolean)
    const pairs: { a: (typeof SPECIES)[number]; b: (typeof SPECIES)[number]; level: string; reason: string }[] = []
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const c = conflict(items[i], items[j])
        pairs.push({ a: items[i], b: items[j], level: c.level, reason: c.reason })
      }
    }
    return pairs
  }, [selected])

  const summary = useMemo(() => {
    if (matrix.length === 0) return ''
    const red = matrix.filter((p) => p.level === 'red')
    const yellow = matrix.filter((p) => p.level === 'yellow')
    const lines: string[] = []
    if (red.length) lines.push(`❌ ${red.length} serious conflict(s): ${red.map((p) => `${p.a.name} & ${p.b.name}`).join(', ')}.`)
    if (yellow.length) lines.push(`⚠️ ${yellow.length} caution(s): ${yellow.map((p) => `${p.a.name} & ${p.b.name}`).join(', ')}.`)
    if (red.length === 0 && yellow.length === 0) lines.push('✅ No conflicts found — this is a harmonious community.')
    if (yellow.length > 0) lines.push('Consider adding dither fish (like danios) to reduce stress and aggression.')
    if (red.length > 0) lines.push('You may need separate tanks or a larger, well-planted aquarium with plenty of hiding spots.')
    return lines.join(' ')
  }, [matrix])

  const tankFlags = useMemo(() => {
    return selected.map((id) => {
      const sp = SPECIES.find((s) => s.id === id)!
      return { species: sp, flag: sp.minTank > 20 }
    }).filter((x) => x.flag)
  }, [selected])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your species list and selections stay in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="species-select">Add a species</Label>
        <Select onValueChange={addSpecies}>
          <SelectTrigger id="species-select" className="min-h-11"><SelectValue placeholder="Choose a species…" /></SelectTrigger>
          <SelectContent>
            {SPECIES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((id) => {
            const sp = SPECIES.find((s) => s.id === id)!
            return (
              <Badge key={id} variant="secondary" className="min-h-11 px-3 py-2 text-sm">
                {sp.name}
                <button
                  type="button"
                  className="ml-2 text-muted-foreground hover:text-foreground"
                  onClick={() => removeSpecies(id)}
                  aria-label={`Remove ${sp.name}`}
                >×</button>
              </Badge>
            )
          })}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="paste-area">Or paste a comma-separated list</Label>
        <Textarea
          id="paste-area"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="neon tetra, guppy, corydoras"
          className="min-h-24"
        />
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={pasteRun}>
          Parse list
        </Button>
      </div>

      {selected.length >= 2 && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <h3 className="text-sm font-medium mb-2">Compatibility Matrix</h3>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${selected.length + 1}, minmax(0, 1fr))` }}>
              <div />
              {selected.map((id) => {
                const sp = SPECIES.find((s) => s.id === id)!
                return <div key={id} className="text-center text-xs font-medium truncate" title={sp.name}>{sp.name.split(' ')[0]}</div>
              })}
              {selected.map((idA, i) => (
                <div key={idA} className="contents">
                  <div className="text-xs font-medium truncate flex items-center" title={SPECIES.find((s) => s.id === idA)!.name}>
                    {SPECIES.find((s) => s.id === idA)!.name.split(' ')[0]}
                  </div>
                  {selected.map((idB, j) => {
                    const pair = matrix.find((p) =>
                      (p.a.id === idA && p.b.id === idB) || (p.a.id === idB && p.b.id === idA)
                    )
                    const cell = pair ? pair.level : 'green'
                    return (
                      <div
                        key={idB}
                        className="h-8 w-full rounded"
                        style={{
                          backgroundColor: cell === 'red' ? '#ef4444' : cell === 'yellow' ? '#eab308' : '#22c55e',
                          opacity: i === j ? 0.2 : 0.8,
                        }}
                        title={pair ? pair.reason : ''}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <h3 className="text-sm font-medium mb-2">Summary</h3>
            <p className="text-sm text-muted-foreground">{summary}</p>
          </div>

          {tankFlags.length > 0 && (
            <div className="rounded-lg border bg-background p-4">
              <h3 className="text-sm font-medium mb-2">Tank Size Warnings</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {tankFlags.map(({ species }) => (
                  <li key={species.id}>{species.name} needs at least {species.minTank} gallons.</li>
                ))}
              </ul>
            </div>
          )}

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(summary)}>
            Copy summary
          </Button>
        </div>
      )}

      {selected.length === 0 && (
        <p className="text-sm text-muted-foreground">Select at least two species to see compatibility results.</p>
      )}
    </div>
  )
}
