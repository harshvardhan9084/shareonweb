'use client'

// N-gram Extractor — analyzes text and returns the most frequent 1- to 4-word phrases.
// Everything runs locally in the browser. No text is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  minCount: 2,
  maxResults: 20,
  n: 3,
}

interface PhraseCount {
  phrase: string
  count: number
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0)
}

function extractNgrams(text: string, n: number): PhraseCount[] {
  const tokens = tokenize(text)
  if (tokens.length < n) return []

  const counts = new Map<string, number>()
  for (let i = 0; i <= tokens.length - n; i++) {
    const phrase = tokens.slice(i, i + n).join(' ')
    counts.set(phrase, (counts.get(phrase) ?? 0) + 1)
  }

  return Array.from(counts.entries())
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
}

export function NGramExtractTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('n-gram-extract', DEFAULTS)

  const results = useMemo(() => {
    if (!text.trim()) return []
    const grams = extractNgrams(text, settings.n)
    return grams.filter((g) => g.count >= settings.minCount).slice(0, settings.maxResults)
  }, [text, settings.n, settings.minCount, settings.maxResults])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      return
    }
    if (results.length === 0) {
      toast.error('No phrases meet the minimum frequency.')
    }
  }, [text, results])

  const handleCopy = useCallback(() => {
    if (results.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const out = results.map((r) => `${r.phrase}\t${r.count}`).join('\n')
    copyWithFeedback(out)
  }, [results])

  const handleDownload = useCallback(() => {
    if (results.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const out = results.map((r) => `${r.phrase}\t${r.count}`).join('\n')
    const blob = new Blob([out], { type: 'text/plain' })
    downloadBlob(blob, 'n-grams.txt')
  }, [results])

  const totalPhrases = useMemo(() => {
    if (!text.trim()) return 0
    return extractNgrams(text, settings.n).length
  }, [text, settings.n])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="ngram-text">Your text</Label>
        <textarea
          id="ngram-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here…"
          rows={8}
          className="min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="ngram-n">Phrase length</Label>
          <Select
            value={String(settings.n)}
            onValueChange={(v) => set({ n: parseInt(v, 10) })}
          >
            <SelectTrigger id="ngram-n" className="min-h-11 w-full">
              <SelectValue placeholder="Select length" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 word</SelectItem>
              <SelectItem value="2">2 words</SelectItem>
              <SelectItem value="3">3 words</SelectItem>
              <SelectItem value="4">4 words</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ngram-min">Min count</Label>
          <Input
            id="ngram-min"
            type="number"
            min={1}
            value={settings.minCount}
            onChange={(e) => set({ minCount: Math.max(1, parseInt(e.target.value, 10) || 1) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ngram-max">Max results</Label>
          <Input
            id="ngram-max"
            type="number"
            min={1}
            max={100}
            value={settings.maxResults}
            onChange={(e) => set({ maxResults: Math.max(1, parseInt(e.target.value, 10) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Analyze
      </Button>

      {text.trim() && (
        <p className="text-sm text-muted-foreground">
          {totalPhrases} total {settings.n}-word phrases found. Showing {results.length} with count ≥ {settings.minCount}.
        </p>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="px-4 py-2 text-left font-medium">Phrase</th>
                  <th className="px-4 py-2 text-right font-medium">Count</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-4 py-2">{r.phrase}</td>
                    <td className="px-4 py-2 text-right">{r.count}</td>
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
