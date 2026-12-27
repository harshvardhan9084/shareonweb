'use client'

// Text Distance — measures Levenshtein edit distance and similarity percentage
// between two texts. Runs entirely on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { caseSensitive: true }

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  let prev = new Array(n + 1).fill(0).map((_, i) => i)
  let curr = new Array(n + 1).fill(0)
  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      )
    }
    ;[prev, curr] = [curr, prev]
  }
  return prev[n]
}

export function LevenshteinDistanceTool() {
  const [textA, setTextA] = useState('')
  const [textB, setTextB] = useState('')
  const [settings, set] = useToolSettings('levenshtein-distance', DEFAULTS)

  const result = useMemo(() => {
    const a = settings.caseSensitive ? textA : textA.toLowerCase()
    const b = settings.caseSensitive ? textB : textB.toLowerCase()
    const dist = levenshtein(a, b)
    const maxLen = Math.max(a.length, b.length)
    const sim = maxLen === 0 ? 100 : Math.round((1 - dist / maxLen) * 10000) / 100
    return { dist, sim }
  }, [textA, textB, settings.caseSensitive])

  const handleCopy = useCallback(() => {
    const text = `Edit distance: ${result.dist}\nSimilarity: ${result.sim}%`
    copyWithFeedback(text)
  }, [result])

  const handleClear = useCallback(() => {
    setTextA('')
    setTextB('')
    toast.success('Both texts cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your texts are compared in this tab using plain JavaScript — nothing leaves your device." />

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="case-toggle" className="text-sm font-medium">Case-sensitive</Label>
        <Switch
          id="case-toggle"
          checked={settings.caseSensitive}
          onCheckedChange={(checked) => set({ caseSensitive: checked })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="text-a">Text A</Label>
          <Textarea
            id="text-a"
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            placeholder="First text…"
            className="min-h-28"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="text-b">Text B</Label>
          <Textarea
            id="text-b"
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="Second text…"
            className="min-h-28"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm font-medium text-muted-foreground">Edit distance</p>
          <p className="mt-1 text-2xl font-bold" aria-live="polite">{result.dist}</p>
          <p className="text-xs text-muted-foreground">Single-character changes</p>
        </div>
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm font-medium text-muted-foreground">Similarity</p>
          <p className="mt-1 text-2xl font-bold" aria-live="polite">{result.sim}%</p>
          <p className="text-xs text-muted-foreground">Based on longest text</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={handleCopy}>Copy results</Button>
        <TwoStepClear
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
          question="Clear both texts?"
          confirmLabel="Clear both?"
          onErase={handleClear}
        />
      </div>
    </div>
  )
}
