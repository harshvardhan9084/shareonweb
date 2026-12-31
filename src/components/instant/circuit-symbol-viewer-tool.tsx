'use client'

// Circuit Symbol Viewer — a searchable library of common electronics schematic
// symbols. Each symbol is drawn as inline SVG, can be enlarged, and its raw SVG
// markup can be copied to the clipboard. Everything runs in this tab.

import { useMemo, useState } from 'react'
import { Search, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

interface SymbolDef {
  id: string
  name: string
  description: string
  values: string
  svg: string
}

const SYMBOLS: SymbolDef[] = [
  {
    id: 'resistor',
    name: 'Resistor',
    description: 'Limits current flow and sets voltage levels in a circuit. The most common passive component in electronics.',
    values: 'Common values: 10Ω to 1MΩ, 1/8W to 1W.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h15l6-12 12 24 12-24 12 24 6-12h17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    id: 'capacitor',
    name: 'Capacitor',
    description: 'Stores electrical energy in an electric field. Used for filtering, coupling, and timing circuits.',
    values: 'Common values: 1pF to 1000µF.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h30M60 30h30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="40" y="15" width="4" height="30" fill="currentColor"/><rect x="56" y="15" width="4" height="30" fill="currentColor"/></svg>`
  },
  {
    id: 'diode',
    name: 'Diode',
    description: 'Allows current to flow in one direction only. Used for rectification, protection, and signal shaping.',
    values: 'Common types: 1N4148, 1N4007, Schottky.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h25L67 10v40L35 30h55" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M67 10v40" stroke="currentColor" stroke-width="3"/></svg>`
  },
  {
    id: 'transistor',
    name: 'Transistor',
    description: 'Amplifies or switches electronic signals. The fundamental building block of modern electronics.',
    values: 'Common types: 2N2222, BC547, 2N3904.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h20M70 30h20M40 30h30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M40 10v40L70 30Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="30" r="4" fill="currentColor"/></svg>`
  },
  {
    id: 'opamp',
    name: 'Op-Amp',
    description: 'A high-gain voltage amplifier with differential inputs. Used in filters, comparators, and feedback circuits.',
    values: 'Common types: LM741, LM358, TL072.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h5M25 15v30l35-15Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M60 30h30M25 15h15M25 45h15" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`
  },
  {
    id: 'switch',
    name: 'Switch',
    description: 'Opens or closes a circuit to control current flow. Used for power control, selection, and signaling.',
    values: 'Common types: SPST, SPDT, momentary.',
    svg: `<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M10 30h30M60 30h30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M40 30l20-15" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="30" r="4" fill="currentColor"/><circle cx="60" cy="15" r="4" fill="currentColor"/></svg>`
  }
]

export function CircuitSymbolViewerTool() {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(SYMBOLS[0].id)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SYMBOLS
    return SYMBOLS.filter((s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))
  }, [query])

  const selected = SYMBOLS.find((s) => s.id === selectedId) ?? SYMBOLS[0]

  const handleCopy = async (symbol: SymbolDef) => {
    const ok = await copyWithFeedback(symbol.svg)
    if (!ok) toast.error('Could not copy SVG.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All symbols and SVGs are generated locally in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="symbol-search" className="text-sm font-medium">Search symbols</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="symbol-search"
            className="min-h-11 pl-9"
            placeholder="Type to filter…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filtered.map((symbol) => (
              <button
                key={symbol.id}
                type="button"
                onClick={() => setSelectedId(symbol.id)}
                aria-pressed={selectedId === symbol.id}
                className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-md border p-3 text-sm transition-colors ${
                  selectedId === symbol.id
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:bg-accent'
                }`}
              >
                <span dangerouslySetInnerHTML={{ __html: symbol.svg }} className="h-10 w-16 text-foreground" />
                <span className="font-medium">{symbol.name}</span>
              </button>
            ))}
          </div>
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">No symbols match “{query}”.</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">{selected.name}</h3>
              <p className="text-sm text-muted-foreground">{selected.values}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={() => handleCopy(selected)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy SVG
            </Button>
          </div>
          <div className="mt-4 flex items-center justify-center rounded-md border border-border bg-muted/30 p-6">
            <div
              className="h-28 w-48 text-foreground"
              dangerouslySetInnerHTML={{ __html: selected.svg }}
            />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
        </div>
      </div>
    </div>
  )
}
