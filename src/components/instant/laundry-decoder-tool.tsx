'use client'

// Laundry Symbol Decoder — translates washing label symbols into plain care
// instructions. The symbol data and interpretation logic are hardcoded here,
// so everything runs locally in the browser with no network calls.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type SymbolDef = {
  id: string
  glyph: string
  label: string
  meaning: string
}

const WASH_SYMBOLS: SymbolDef[] = [
  { id: 'wash-30', glyph: '30', label: 'Machine wash 30°C', meaning: 'Machine wash at or below 30°C (86°F). Use a gentle cycle.' },
  { id: 'wash-40', glyph: '40', label: 'Machine wash 40°C', meaning: 'Machine wash at or below 40°C (104°F). Normal cycle.' },
  { id: 'wash-60', glyph: '60', label: 'Machine wash 60°C', meaning: 'Machine wash at or below 60°C (140°F). Normal cycle.' },
  { id: 'wash-hand', glyph: '✋', label: 'Hand wash', meaning: 'Hand wash only in lukewarm water. Do not machine wash.' },
  { id: 'wash-no', glyph: '⛔', label: 'Do not wash', meaning: 'Do not wash. Take to a professional cleaner instead.' },
]

const BLEACH_SYMBOLS: SymbolDef[] = [
  { id: 'bleach-yes', glyph: '△', label: 'Bleach allowed', meaning: 'Any bleach may be used when needed.' },
  { id: 'bleach-no', glyph: '△✕', label: 'No bleach', meaning: 'Do not use bleach of any kind.' },
  { id: 'bleach-nonchlorine', glyph: '△/̸', label: 'Non-chlorine only', meaning: 'Only non-chlorine (color-safe) bleach is allowed.' },
]

const DRY_SYMBOLS: SymbolDef[] = [
  { id: 'dry-tumble', glyph: '◻', label: 'Tumble dry', meaning: 'May be tumble dried on a normal setting.' },
  { id: 'dry-line', glyph: '|', label: 'Line dry', meaning: 'Hang to dry on a clothesline. Do not tumble dry.' },
  { id: 'dry-flat', glyph: '—', label: 'Dry flat', meaning: 'Lay flat to dry to maintain shape.' },
  { id: 'dry-no', glyph: '⛔', label: 'Do not dry', meaning: 'Do not dry. Air dry only or consult a professional.' },
]

const IRON_SYMBOLS: SymbolDef[] = [
  { id: 'iron-low', glyph: '•', label: 'Iron low', meaning: 'Iron at a low temperature (max 110°C / 230°F).' },
  { id: 'iron-medium', glyph: '••', label: 'Iron medium', meaning: 'Iron at a medium temperature (max 150°C / 300°F).' },
  { id: 'iron-high', glyph: '•••', label: 'Iron high', meaning: 'Iron at a high temperature (max 200°C / 390°F).' },
  { id: 'iron-no', glyph: '⛔', label: 'Do not iron', meaning: 'Do not iron this garment.' },
]

const DRYCLEAN_SYMBOLS: SymbolDef[] = [
  { id: 'dc-yes', glyph: '◯', label: 'Dry clean', meaning: 'Professional dry cleaning is recommended.' },
  { id: 'dc-no', glyph: '◯✕', label: 'Do not dry clean', meaning: 'Do not dry clean this garment.' },
]

type CategoryKey = 'wash' | 'bleach' | 'dry' | 'iron' | 'dryclean'

const CATEGORIES: { key: CategoryKey; label: string; symbols: SymbolDef[] }[] = [
  { key: 'wash', label: 'Washing', symbols: WASH_SYMBOLS },
  { key: 'bleach', label: 'Bleach', symbols: BLEACH_SYMBOLS },
  { key: 'dry', label: 'Drying', symbols: DRY_SYMBOLS },
  { key: 'iron', label: 'Ironing', symbols: IRON_SYMBOLS },
  { key: 'dryclean', label: 'Dry Clean', symbols: DRYCLEAN_SYMBOLS },
]

export function LaundryDecoderTool() {
  const settings = useToolSettings('sow-laundry-decoder-settings-v1', { activeTab: 'wash' as CategoryKey })
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [tab, setTab] = useState<CategoryKey>(settings.activeTab)

  const toggleSymbol = useCallback((id: string) => {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[id]) delete next[id]
      else next[id] = true
      return next
    })
  }, [])

  const selectedSymbols = CATEGORIES.flatMap((c) =>
    c.symbols.filter((s) => selected[s.id]).map((s) => ({ ...s, category: c.label })),
  )

  const summaryText = useCallback(() => {
    if (selectedSymbols.length === 0) return ''
    const lines = selectedSymbols.map((s) => `${s.category}: ${s.label} — ${s.meaning}`)
    return `Laundry Care Instructions\n${'-'.repeat(40)}\n${lines.join('\n')}`
  }, [selectedSymbols])

  const handleCopy = useCallback(() => {
    const text = summaryText()
    if (!text) {
      toast.error('Select at least one symbol first.')
      return
    }
    copyWithFeedback(text)
  }, [summaryText])

  const handleDownload = useCallback(() => {
    const text = summaryText()
    if (!text) {
      toast.error('Select at least one symbol first.')
      return
    }
    downloadBlob(text, safeFilename('laundry-care-instructions.txt'), 'text/plain')
  }, [summaryText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Every symbol and instruction lives in this tab. Nothing is sent anywhere." />

      <Tabs value={tab} onValueChange={(v) => {
        const key = v as CategoryKey
        setTab(key)
        settings.activeTab = key
      }}>
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5">
          {CATEGORIES.map((c) => (
            <TabsTrigger key={c.key} value={c.key} className="min-h-11">{c.label}</TabsTrigger>
          ))}
        </TabsList>

        {CATEGORIES.map((c) => (
          <TabsContent key={c.key} value={c.key} className="space-y-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {c.symbols.map((s) => {
                const isActive = !!selected[s.id]
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSymbol(s.id)}
                    aria-pressed={isActive}
                    className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg border p-3 text-center transition-colors ${
                      isActive ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'
                    }`}
                  >
                    {isActive && <Check className="absolute right-2 top-2 h-4 w-4" />}
                    <span className="text-lg font-semibold">{s.glyph}</span>
                    <span className="text-xs text-muted-foreground">{s.label}</span>
                  </button>
                )
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {selectedSymbols.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Care summary</h3>
              <Badge variant="secondary">{selectedSymbols.length} selected</Badge>
            </div>
            <div className="space-y-2">
              {selectedSymbols.map((s) => (
                <div key={s.id} className="rounded-md border bg-background p-3 text-sm">
                  <p className="font-medium">{s.category} — {s.label}</p>
                  <p className="text-muted-foreground">{s.meaning}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleCopy} className="min-h-11 flex-1">
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
