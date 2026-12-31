'use client'

// Sentence Length Analyzer — splits pasted text into sentences, counts words
// per sentence, renders a bar chart, highlights sentences above a threshold,
// and lists the five shortest and longest sentences. Everything stays in the
// browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 25 }

const splitSentences = (text: string): string[] =>
  text
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“”(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

const countWords = (s: string): number => {
  const matches = s.match(/\b[\w'-]+\b/g)
  return matches ? matches.length : 0
}

export function SentenceLengthAnalyzerTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('sentence-length-analyzer', DEFAULTS)

  const sentences = useMemo(() => splitSentences(text), [text])
  const counts = useMemo(() => sentences.map(countWords), [sentences])
  const maxCount = useMemo(() => (counts.length ? Math.max(...counts) : 1), [counts])

  const flagged = useMemo(() => counts.map((c) => c > settings.threshold), [counts, settings.threshold])

  const shortest = useMemo(() => {
    const idx = counts.map((c, i) => ({ c, i })).sort((a, b) => a.c - b.c || a.i - b.i)
    return idx.slice(0, 5).map(({ i }) => sentences[i])
  }, [counts, sentences])

  const longest = useMemo(() => {
    const idx = counts.map((c, i) => ({ c, i })).sort((a, b) => b.c - a.c || a.i - b.i)
    return idx.slice(0, 5).map(({ i }) => sentences[i])
  }, [counts, sentences])

  const report = useCallback(() => {
    if (!sentences.length) return ''
    const totalWords = counts.reduce((a, b) => a + b, 0)
    const avg = (totalWords / sentences.length).toFixed(1)
    const lines = [
      `Sentence Length Analysis`,
      `Sentences: ${sentences.length}`,
      `Total words: ${totalWords}`,
      `Average words per sentence: ${avg}`,
      `Threshold: ${settings.threshold} words`,
      '',
      'Per-sentence stats:',
      ...sentences.map((s, i) => `${i + 1}. ${counts[i]} words${flagged[i] ? ' (flagged)' : ''} — ${s}`),
      '',
      'Five shortest:',
      ...shortest.map((s, i) => `${i + 1}. ${s}`),
      '',
      'Five longest:',
      ...longest.map((s, i) => `${i + 1}. ${s}`),
    ]
    return lines.join('\n')
  }, [sentences, counts, flagged, shortest, longest, settings.threshold])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      return
    }
    if (!sentences.length) {
      toast.error('No sentences found. Add punctuation like periods or question marks.')
      return
    }
    toast.success(`Found ${sentences.length} sentences.`)
  }, [text, sentences])

  const handleCopy = useCallback(() => {
    const r = report()
    if (!r) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(r)
  }, [report])

  const handleDownload = useCallback(() => {
    if (!sentences.length) {
      toast.error('Nothing to download yet.')
      return
    }
    const rows = [
      ['#', 'Words', 'Flagged', 'Sentence'],
      ...sentences.map((s, i) => [String(i + 1), String(counts[i]), flagged[i] ? 'yes' : 'no', s]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'sentence-lengths.csv')
  }, [sentences, counts, flagged])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays in this tab — your text is never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="src-text">Your text</Label>
        <Textarea
          id="src-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your text here..."
          className="min-h-32"
        />
        <TwoStepClear
          question="Clear the text?"
          onErase={() => setText('')}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="threshold-slider">Flag sentences longer than {settings.threshold} words</Label>
        <Slider
          id="threshold-slider"
          min={5}
          max={60}
          step={1}
          value={[settings.threshold]}
          onValueChange={(v) => set({ threshold: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Analyze</Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy report</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download CSV</Button>
      </div>
      {sentences.length > 0 && (
        <div className="space-y-6">
          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-3 text-sm font-semibold">Bar chart of sentence lengths</h3>
            <div className="flex h-40 items-end gap-1">
              {counts.map((c, i) => (
                <div
                  key={i}
                  title={`Sentence ${i + 1}: ${c} words`}
                  className={`min-w-1 flex-1 rounded-t ${flagged[i] ? 'bg-destructive' : 'bg-primary'}`}
                  style={{ height: `${(c / maxCount) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-primary" /> Normal</span>
              <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-destructive" /> Flagged</span>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-sm font-semibold">Flagged sentences ({flagged.filter(Boolean).length})</h3>
              {flagged.some(Boolean) ? (
                <ul className="space-y-2">
                  {sentences.map((s, i) => flagged[i] && (
                    <li key={i} className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
                      <Badge variant="destructive" className="mr-2">{counts[i]} words</Badge>
                      {s}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No sentences above the threshold.</p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Five shortest</h3>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {shortest.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Five longest</h3>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {longest.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}