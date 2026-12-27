'use client'

// Mutual Exclusion Checker — compares two lists of values (one per line),
// trims whitespace, ignores empty lines, and shows three sections:
// items in both lists, only in list A, and only in list B.
// All logic runs on-device in this tab — nothing is ever uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { sortResults: true }

function parseList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function MutualExclusionCheckerTool() {
  const [listA, setListA] = useState('')
  const [listB, setListB] = useState('')
  const [settings, set] = useToolSettings('mutual-exclusion-checker', DEFAULTS)

  const itemsA = useMemo(() => parseList(listA), [listA])
  const itemsB = useMemo(() => parseList(listB), [listB])

  const { both, onlyA, onlyB } = useMemo(() => {
    const setA = new Set(itemsA)
    const setB = new Set(itemsB)
    const both = itemsA.filter((item) => setB.has(item))
    const onlyA = itemsA.filter((item) => !setB.has(item))
    const onlyB = itemsB.filter((item) => !setA.has(item))
    const sortFn = (a: string, b: string) => a.localeCompare(b)
    if (settings.sortResults) {
      both.sort(sortFn)
      onlyA.sort(sortFn)
      onlyB.sort(sortFn)
    }
    return { both, onlyA, onlyB }
  }, [itemsA, itemsB, settings.sortResults])

  const handleCopy = useCallback(async (section: string, values: string[]) => {
    if (values.length === 0) {
      toast.error(`No ${section} items to copy.`)
      return
    }
    const ok = await copyWithFeedback(values.join('\n'))
    if (ok) {
      toast.success(`Copied ${values.length} ${section} item${values.length === 1 ? '' : 's'}.`)
    }
  }, [])

  const renderSection = (title: string, values: string[], badgeClass: string) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Badge variant="secondary" className={badgeClass}>{values.length}</Badge>
      </CardHeader>
      <CardContent className="space-y-2">
        {values.length === 0 ? (
          <p className="text-sm text-muted-foreground">No items in this section.</p>
        ) : (
          <div className="max-h-40 overflow-y-auto rounded-md border border-border bg-background p-2">
            {values.map((item, i) => (
              <div key={`${item}-${i}`} className="border-b border-border/50 py-1 text-sm last:border-0">
                {item}
              </div>
            ))}
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 w-full"
          onClick={() => handleCopy(title.toLowerCase(), values)}
        >
          Copy {title} items
        </Button>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All comparisons happen in this tab. Your lists never leave your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="list-a">List A</Label>
            <PasteButton target="List A" onPaste={(text) => setListA(text)} />
          </div>
          <Textarea
            id="list-a"
            value={listA}
            onChange={(e) => setListA(e.target.value)}
            placeholder="One item per line…"
            className="min-h-40 min-h-11 resize-y"
          />
          <TwoStepClear
            question="Clear list A?"
            onErase={() => setListA('')}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="list-b">List B</Label>
            <PasteButton target="List B" onPaste={(text) => setListB(text)} />
          </div>
          <Textarea
            id="list-b"
            value={listB}
            onChange={(e) => setListB(e.target.value)}
            placeholder="One item per line…"
            className="min-h-40 min-h-11 resize-y"
          />
          <TwoStepClear
            question="Clear list B?"
            onErase={() => setListB('')}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <input
            id="sort-results"
            type="checkbox"
            checked={settings.sortResults}
            onChange={(e) => set({ sortResults: e.target.checked })}
            className="h-4 w-4"
          />
          <Label htmlFor="sort-results" className="text-sm">Sort results alphabetically</Label>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => { setListA(''); setListB(''); }}>
            Clear all
          </Button>
        </div>
      </div>

      {itemsA.length === 0 && itemsB.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Paste two lists above to compare them.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {renderSection('Both', both, 'bg-green-100 text-green-800')}
          {renderSection('A only', onlyA, 'bg-blue-100 text-blue-800')}
          {renderSection('B only', onlyB, 'bg-amber-100 text-amber-800')}
        </div>
      )}
    </div>
  )
}