'use client'

// Laundry Symbol Decoder — decodes washing label symbols into plain-language care
// instructions. Everything runs locally from a static symbol reference; no data
// ever leaves this device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lastSymbol: '' }

interface SymbolDef {
  id: string
  glyph: string
  name: string
  keywords: string[]
  meaning: string
  category: string
}

const SYMBOLS: SymbolDef[] = [
  { id: 'wash-30', glyph: '30', name: 'Machine Wash 30°C', keywords: ['machine', 'wash', '30', 'cold', 'gentle'], meaning: 'Machine wash in cold water at or below 30°C (86°F). Use a gentle cycle.', category: 'Washing' },
  { id: 'wash-40', glyph: '40', name: 'Machine Wash 40°C', keywords: ['machine', 'wash', '40', 'warm'], meaning: 'Machine wash in warm water at or below 40°C (104°F). Normal cycle.', category: 'Washing' },
  { id: 'wash-60', glyph: '60', name: 'Machine Wash 60°C', keywords: ['machine', 'wash', '60', 'hot'], meaning: 'Machine wash in hot water at or below 60°C (140°F). Normal cycle.', category: 'Washing' },
  { id: 'wash-hand', glyph: '✋', name: 'Hand Wash Only', keywords: ['hand', 'wash', 'gentle', 'manual'], meaning: 'Hand wash only in lukewarm water. Do not use a washing machine.', category: 'Washing' },
  { id: 'wash-no', glyph: '⊘', name: 'Do Not Wash', keywords: ['no', 'wash', 'never', 'avoid'], meaning: 'Do not wash this item in water. Take it to a professional cleaner instead.', category: 'Washing' },
  { id: 'bleach-any', glyph: '△', name: 'Any Bleach Allowed', keywords: ['bleach', 'chlorine', 'any', 'oxygen'], meaning: 'Any bleach may be used when needed, including chlorine bleach.', category: 'Bleaching' },
  { id: 'bleach-no', glyph: '△✕', name: 'Do Not Bleach', keywords: ['bleach', 'no', 'never', 'chlorine'], meaning: 'Do not use any bleach on this item. It may damage the fabric.', category: 'Bleaching' },
  { id: 'dry-tumble', glyph: '◯', name: 'Tumble Dry Allowed', keywords: ['tumble', 'dry', 'machine', 'allowed'], meaning: 'Tumble drying in a machine is allowed. Use the recommended heat setting.', category: 'Drying' },
  { id: 'dry-flat', glyph: '—', name: 'Dry Flat', keywords: ['flat', 'dry', 'lay', 'horizontal'], meaning: 'Lay the item flat to dry. Do not hang it, as it may stretch.', category: 'Drying' },
  { id: 'dry-hang', glyph: '|', name: 'Hang to Dry', keywords: ['hang', 'dry', 'line', 'air'], meaning: 'Hang the item on a clothesline or hanger to air dry.', category: 'Drying' },
  { id: 'iron-any', glyph: '⎍', name: 'Iron Allowed', keywords: ['iron', 'any', 'heat', 'allowed'], meaning: 'Ironing is allowed at any temperature. Use steam if needed.', category: 'Ironing' },
  { id: 'iron-low', glyph: '⎍•', name: 'Iron Low Heat', keywords: ['iron', 'low', 'heat', 'cool'], meaning: 'Iron at a low temperature only. Avoid steam and high heat.', category: 'Ironing' },
  { id: 'iron-no', glyph: '⎍✕', name: 'Do Not Iron', keywords: ['iron', 'no', 'never', 'avoid'], meaning: 'Do not iron this item. Heat will damage the fabric.', category: 'Ironing' },
  { id: 'dryclean-any', glyph: '◯', name: 'Dry Clean Allowed', keywords: ['dry', 'clean', 'professional', 'any'], meaning: 'Professional dry cleaning is allowed with any solvent.', category: 'Professional Care' },
  { id: 'dryclean-no', glyph: '◯✕', name: 'Do Not Dry Clean', keywords: ['dry', 'clean', 'no', 'never'], meaning: 'Do not dry clean this item. It may be damaged by solvents.', category: 'Professional Care' },
  { id: 'dryclean-low', glyph: '◯A', name: 'Dry Clean Low Moisture', keywords: ['dry', 'clean', 'low', 'moisture', 'gentle'], meaning: 'Professional dry cleaning with low moisture or gentle cycle is allowed.', category: 'Professional Care' },
]

function matchSymbol(query: string): SymbolDef | null {
  const q = query.trim().toLowerCase()
  if (!q) return null
  return (
    SYMBOLS.find(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.includes(q) || q.includes(k)),
    ) ?? null
  )
}

export function LaundryDecoderTool() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [settings, set] = useToolSettings('laundry-decoder', DEFAULTS)

  const selected = useMemo(
    () => SYMBOLS.find((s) => s.id === selectedId) ?? null,
    [selectedId],
  )

  const searchResult = useMemo(() => matchSymbol(query), [query])

  const handleSelect = (sym: SymbolDef) => {
    setSelectedId(sym.id)
    set({ lastSymbol: sym.id })
    setQuery('')
  }

  const handleCopy = async () => {
    if (!selected) return
    const ok = await copyWithFeedback(
      `${selected.name}: ${selected.meaning} (${selected.category})`,
    )
    if (!ok) toast.error('Could not copy to clipboard.')
  }

  const reset = () => {
    setSelectedId(null)
    setQuery('')
    set({ lastSymbol: '' })
  }

  const active = selected ?? (query.trim() ? searchResult : null)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All symbols and meanings are stored locally in this page. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="symbol-search">Search a symbol or care instruction</Label>
        <Input
          id="symbol-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. triangle, iron, dry clean…"
          className="min-h-11"
        />
        {query.trim() && !searchResult && (
          <p className="text-sm text-muted-foreground">No match found. Try a different word.</p>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">All symbols</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
          {SYMBOLS.map((sym) => (
            <button
              key={sym.id}
              type="button"
              onClick={() => handleSelect(sym)}
              className={`flex min-h-11 items-center justify-center rounded-md border px-2 py-2 text-lg font-semibold transition-colors ${
                selectedId === sym.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background hover:bg-accent'
              }`}
              aria-label={`${sym.name} symbol`}
              title={sym.name}
            >
              {sym.glyph}
            </button>
          ))}
        </div>
      </div>

      {active && (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{active.category}</Badge>
            <span className="text-lg font-semibold">{active.name}</span>
          </div>
          <p className="text-sm text-muted-foreground">{active.meaning}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={reset} className="min-h-11">Clear</Button>
          </div>
        </div>
      )}
    </div>
  )
}
