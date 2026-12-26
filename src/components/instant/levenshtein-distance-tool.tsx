'use client'

// Text Distance — Levenshtein edit distance and similarity percentage between two texts.
// All computation happens in this tab with plain JavaScript; no text leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type EditStats = {
  distance: number
  insertions: number
  deletions: number
  substitutions: number
  similarity: number
}

function levenshtein(a: string, b: string): EditStats {
  const m = a.length
  const n = b.length

  // Early exit for identical strings
  if (a === b) {
    return { distance: 0, insertions: 0, deletions: 0, substitutions: 0, similarity: 100 }
  }

  // Early exit for empty strings
  if (m === 0) {
    return { distance: n, insertions: n, deletions: 0, substitutions: 0, similarity: 0 }
  }
  if (n === 0) {
    return { distance: m, insertions: 0, deletions: m, substitutions: 0, similarity: 0 }
  }

  // Use two rolling rows for memory efficiency on large inputs
  let prev = new Array(n + 1).fill(0)
  let curr = new Array(n + 1).fill(0)
  for (let j = 0; j <= n; j++) prev[j] = j

  let insertions = 0
  let deletions = 0
  let substitutions = 0

  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        curr[j] = prev[j - 1]
      } else {
        const del = prev[j] + 1
        const ins = curr[j - 1] + 1
        const sub = prev[j - 1] + 1
        const min = Math.min(del, ins, sub)
        curr[j] = min
        if (min === del) deletions++
        else if (min === ins) insertions++
        else substitutions++
      }
    }
    ;[prev, curr] = [curr, prev]
  }

  const distance = prev[n]
  const maxLen = Math.max(m, n)
  const similarity = maxLen === 0 ? 100 : Math.round((1 - distance / maxLen) * 10000) / 100
  return { distance, insertions, deletions, substitutions, similarity }
}

export function LevenshteinDistanceTool() {
  const [textA, setTextA] = useState('')
  const [textB, setTextB] = useState('')
  const [settings, setSettings] = useToolSettings('text-distance', { showBreakdown: true })

  const stats = useMemo(() => levenshtein(textA, textB), [textA, textB])

  const handleClear = useCallback(() => {
    setTextA('')
    setTextB('')
  }, [])

  const handleCopy = useCallback(() => {
    if (textA.length === 0 && textB.length === 0) {
      toast.error('Enter some text first.')
      return
    }
    const summary = `Levenshtein distance: ${stats.distance}\nSimilarity: ${stats.similarity}%\nInsertions: ${stats.insertions}\nDeletions: ${stats.deletions}\nSubstitutions: ${stats.substitutions}`
    copyWithFeedback(summary)
  }, [stats, textA, textB])

  const handleDownload = useCallback(() => {
    if (textA.length === 0 && textB.length === 0) {
      toast.error('Enter some text first.')
      return
    }
    const content = `Text Distance Results\n${'='.repeat(20)}\nText A (${textA.length} chars): ${textA}\nText B (${textB.length} chars): ${textB}\n\nLevenshtein distance: ${stats.distance}\nSimilarity: ${stats.similarity}%\nInsertions: ${stats.insertions}\nDeletions: ${stats.deletions}\nSubstitutions: ${stats.substitutions}`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('text-distance-results.txt'))
  }, [stats, textA, textB])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No text is sent anywhere." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="text-a">Text A</Label>
          <Textarea
            id="text-a"
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            placeholder="Type or paste first text…"
            className="min-h-40"
          />
          <p className="text-xs text-muted-foreground">{textA.length} characters</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="text-b">Text B</Label>
          <Textarea
            id="text-b"
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="Type or paste second text…"
            className="min-h-40"
          />
          <p className="text-xs text-muted-foreground">{textB.length} characters</p>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="text-sm">Distance: {stats.distance}</Badge>
          <Badge variant="secondary" className="text-sm">Similarity: {stats.similarity}%</Badge>
        </div>
        {settings.showBreakdown && (
          <>
            <Separator />
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-muted-foreground">Insertions: <strong className="text-foreground">{stats.insertions}</strong></span>
              <span className="text-muted-foreground">Deletions: <strong className="text-foreground">{stats.deletions}</strong></span>
              <span className="text-muted-foreground">Substitutions: <strong className="text-foreground">{stats.substitutions}</strong></span>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy results
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <TwoStepClear onConfirm={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </TwoStepClear>
      </div>
    </div>
  )
}