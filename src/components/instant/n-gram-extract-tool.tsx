'use client'

// N-gram Extractor — finds the most frequent 1-4 word phrases in any text.
// All processing happens locally in the browser; no text is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'not', 'no', 'yes', 'so', 'very', 'can', 'will', 'just', 'don', 'should', 'now'])

export function NGramExtractTool() {
  const [text, setText] = useState('')
  const [minN, setMinN] = useState(1)
  const [maxN, setMaxN] = useState(4)
  const [minCount, setMinCount] = useState(2)
  const [filterStop, setFilterStop] = useState(true)
  const [result, setResult] = useState<{ phrase: string; count: number }[]>([])

  const [settings, setSettings] = useToolSettings('n-gram-extract', {
    minN: 1,
    maxN: 4,
    minCount: 2,
    filterStop: true,
  })

  const extractGrams = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Enter some text first.')
      return
    }

    const words = trimmed.toLowerCase().match(/[a-z0-9']+/g) || []
    if (words.length < minN) {
      toast.error('Text is too short for the selected range.')
      return
    }

    const counts = new Map<string, number>()
    const nRange = Math.min(maxN, words.length)

    for (let n = minN; n <= nRange; n++) {
      for (let i = 0; i <= words.length - n; i++) {
        const slice = words.slice(i, i + n)
        if (n === 1 && filterStop && STOP_WORDS.has(slice[0])) continue
        const phrase = slice.join(' ')
        counts.set(phrase, (counts.get(phrase) || 0) + 1)
      }
    }

    const sorted = Array.from(counts.entries())
      .filter(([, count]) => count >= minCount)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 50)
      .map(([phrase, count]) => ({ phrase, count }))

    setResult(sorted)
    if (sorted.length === 0) {
      toast.error('No phrases meet the minimum count.')
    }
  }, [text, minN, maxN, minCount, filterStop])

  const downloadCsv = useCallback(() => {
    if (!result.length) return
    const header = 'Phrase,Count\n'
    const rows = result.map(r => `${r.phrase},${r.count}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('n-grams.csv'))
  }, [result])

  const clearAll = useCallback(() => {
    setText('')
    setResult([])
  }, [])

  const resultText = useMemo(() => result.map(r => `${r.phrase} — ${r.count}`).join('\n'), [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your text here…"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="min-n">Min words per phrase: {minN}</Label>
          <Slider
            id="min-n"
            min={1}
            max={4}
            step={1}
            value={[minN]}
            onValueChange={([v]) => setMinN(v)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="max-n">Max words per phrase: {maxN}</Label>
          <Slider
            id="max-n"
            min={1}
            max={4}
            step={1}
            value={[maxN]}
            onValueChange={([v]) => setMaxN(v)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="min-count">Minimum occurrences: {minCount}</Label>
          <Slider
            id="min-count"
            min={1}
            max={10}
            step={1}
            value={[minCount]}
            onValueChange={([v]) => setMinCount(v)}
          />
        </div>
        <div className="flex items-end">
          <div className="flex items-center gap-2 pb-1">
            <Checkbox
              id="filter-stop"
              checked={filterStop}
              onCheckedChange={(c) => setFilterStop(!!c)}
            />
            <Label htmlFor="filter-stop">Filter common words (single words)</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={extractGrams} className="min-h-11">
          Extract n-grams
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium">Top phrases ({result.length})</h3>
            <div className="flex-1" />
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(resultText)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium">Phrase</th>
                  <th className="px-3 py-2 text-right font-medium">Count</th>
                </tr>
              </thead>
              <tbody>
                {result.map((r, i) => (
                  <tr key={i} className={cn('border-b last:border-0', i % 2 === 1 && 'bg-muted/50')}>
                    <td className="px-3 py-2">{r.phrase}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}