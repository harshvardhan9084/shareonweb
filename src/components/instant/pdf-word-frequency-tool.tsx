'use client'

// PDF Word Frequency — extracts all text from a PDF, counts word
// occurrences, and shows a ranked table with a bar chart. Everything
// runs in the browser via the built-in PDF parsing API — the file
// never leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DownloadAllButton, PrivacyStrip, useFilePick, safeFilename, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { stopWords: true }

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'for',
  'of', 'in', 'on', 'at', 'to', 'from', 'with', 'by', 'as', 'is',
  'are', 'was', 'were', 'be', 'been', 'being', 'this', 'that', 'these',
  'those', 'it', 'its', 'he', 'she', 'they', 'them', 'their', 'there',
  'not', 'no', 'yes', 'so', 'such', 'can', 'will', 'would', 'should',
  'may', 'might', 'must', 'have', 'has', 'had', 'do', 'does', 'did',
  'i', 'we', 'you', 'your', 'my', 'me', 'us', 'our', 'all', 'any',
  'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
  'only', 'own', 'same', 'than', 'too', 'very', 'just', 'also', 'about',
  'into', 'over', 'after', 'before', 'between', 'under', 'through',
  'during', 'against', 'without', 'out', 'up', 'down', 'off', 'again',
  'further', 'once', 'here', 'there', 'when', 'where', 'why', 'how',
  'what', 'which', 'who', 'whom', 'whose', 'because', 'until', 'while',
  'though', 'although', 'even', 'still', 'back', 'go', 'get', 'one',
  'two', 'three', 'new', 'old', 'great', 'small', 'high', 'low',
  'long', 'short', 'first', 'last', 'next', 'made', 'make',
  'much', 'many', 'like', 'know', 'see', 'way', 'use', 'using', 'used',
  'could', 'should', 'would', 'may', 'might', 'must', 'shall', 'will',
  'let', 'us', 'thing', 'things', 'something', 'anything',
  'nothing', 'everything', 'someone', 'anyone', 'everyone', 'noone',
  'somebody', 'anybody', 'everybody', 'nobody', 'cannot', 'can\'t',
  'won\'t', 'don\'t', 'doesn\'t', 'didn\'t', 'isn\'t', 'aren\'t',
  'wasn\'t', 'weren\'t', 'hasn\'t', 'haven\'t', 'hadn\'t',
  'shouldn\'t', 'wouldn\'t', 'couldn\'t', 'mustn\'t', 'ain\'t',
  'i\'m', 'i\'ve', 'i\'ll', 'i\'d', 'you\'re', 'you\'ve', 'you\'ll',
  'you\'d', 'he\'s', 'she\'s', 'it\'s', 'we\'re', 'we\'ve', 'we\'ll',
  'we\'d', 'they\'re', 'they\'ve', 'they\'ll', 'they\'d', 'that\'s',
  'there\'s', 'here\'s', 'what\'s', 'who\'s', 'how\'s', 'where\'s',
  'when\'s', 'why\'s', 'let\'s', 'would\'ve', 'could\'ve', 'should\'ve',
  'must\'ve', 'might\'ve', 'may\'ve', 'there\'s', 'there\'re',
  'there\'ll', 'there\'d', 'what\'ll', 'what\'d', 'who\'ll',
  'who\'d', 'when\'ll', 'when\'d', 'where\'ll', 'where\'d',
  'why\'ll', 'why\'d', 'how\'ll', 'how\'d'
])

export function PdfWordFrequencyTool() {
  const [file, setFile] = useState<File | null>(null)
  const [entries, setEntries] = useState<{ word: string; count: number }[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('pdf-word-frequency', DEFAULTS)

  const processPdf = useCallback(async (pdfFile: File) => {
    try {
      const buf = await pdfFile.arrayBuffer()
      const pdf = await (window as unknown as { pdfjsLib: { getDocument: (params: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: { str: string }[] }> }> }> } } }).pdfjsLib.getDocument({ data: buf }).promise
      let text = ''
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        text += content.items.map((item) => item.str).join(' ') + ' '
      }
      const words = text.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) || []
      const freq = new Map<string, number>()
      for (const w of words) {
        freq.set(w, (freq.get(w) || 0) + 1)
      }
      const sorted = Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([word, count]) => ({ word, count }))
      setEntries(sorted)
      if (sorted.length === 0) toast.error('No words found in this PDF.')
    } catch {
      toast.error('Could not read this PDF. Try another file.')
    }
  }, [])

  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setFileName(f.name)
    void processPdf(f)
  })

  const visibleEntries = useMemo(() => {
    if (!settings.stopWords) return entries
    return entries.filter((e) => !STOP_WORDS.has(e.word))
  }, [entries, settings.stopWords])

  const maxCount = useMemo(() => visibleEntries[0]?.count || 1, [visibleEntries])

  const csvText = useMemo(() => {
    const header = 'word,count\n'
    return header + visibleEntries.map((e) => `${e.word},${e.count}`).join('\n')
  }, [visibleEntries])

  const csvBlob = useMemo(() => new Blob([csvText], { type: 'text/csv' }), [csvText])

  const downloadCsv = useCallback(() => {
    const base = safeFilename(fileName.replace(/\.pdf$/i, ''), 'pdf-word-frequency')
    downloadBlob(csvBlob, `${base}-word-frequency.csv`)
  }, [csvBlob, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read entirely in this tab using your browser's built-in PDF engine — nothing is ever uploaded." />
      {input}
      {!file ? (
        <div className="rounded-md border border-dashed p-6 text-center">
          <p className="mb-3 text-sm text-muted-foreground">Pick a PDF to count its words.</p>
          <Button onClick={pick} className="min-h-11">Choose PDF</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="stop-words" className="text-sm">Filter common words</Label>
              <Switch
                id="stop-words"
                checked={settings.stopWords}
                onCheckedChange={(v) => set({ stopWords: v })}
              />
            </div>
            <Button variant="outline" size="sm" onClick={pick} className="min-h-11">Choose another PDF</Button>
          </div>

          {visibleEntries.length > 0 ? (
            <>
              <div className="max-h-80 overflow-y-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background">
                    <tr className="border-b">
                      <th className="px-3 py-2 text-left font-medium">Word</th>
                      <th className="px-3 py-2 text-right font-medium">Count</th>
                      <th className="w-2/5 px-3 py-2">Distribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleEntries.slice(0, 100).map((e) => (
                      <tr key={e.word} className="border-b last:border-0">
                        <td className="px-3 py-1.5">{e.word}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{e.count}</td>
                        <td className="px-3 py-1.5">
                          <div className="h-3 rounded bg-primary/20" style={{ width: `${(e.count / maxCount) * 100}%` }} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(csvText)}>Copy CSV</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No words to display.</p>
          )}
        </div>
      )}
    </div>
  )
}
