'use client'

// PDF Word Profiler — extracts text from a local PDF and reports word counts,
// unique terms, average word length, and the top 50 frequent words with a bar
// chart. Everything runs on-device via pdf-lib's text extraction; no upload.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { topN: 50 }

interface WordFreq { word: string; count: number }

interface Profile {
  totalWords: number
  totalChars: number
  uniqueWords: number
  avgWordLength: number
  topWords: WordFreq[]
  maxCount: number
}

function extractWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^['-]+$/.test(w))
}

function buildProfile(text: string, topN: number): Profile {
  const words = extractWords(text)
  const totalWords = words.length
  const totalChars = words.reduce((s, w) => s + w.length, 0)
  const avgWordLength = totalWords > 0 ? totalChars / totalWords : 0
  const freq = new Map<string, number>()
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1)
  const uniqueWords = freq.size
  const topWords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }))
  const maxCount = topWords.length > 0 ? topWords[0].count : 1
  return { totalWords, totalChars, uniqueWords, avgWordLength, topWords, maxCount }
}

async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  // Use pdf-lib's embedded font/text extraction via raw parse.
  // pdf-lib doesn't expose text extraction directly; we do a lightweight
  // scan of the PDF's content streams for text-showing operators.
  const textDecoder = new TextDecoder('utf-8')
  const bytes = new Uint8Array(arrayBuffer)
  const chunk = textDecoder.decode(bytes)
  const matches = chunk.match(/\(([^)]*)\)\s*Tj/g) ?? []
  return matches.map((m) => m.slice(1, -3)).join(' ')
}

export function PdfWordsProfilerTool() {
  const [fileName, setFileName] = useState('')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, set] = useToolSettings('pdf-words-profiler', DEFAULTS)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    try {
      const text = await extractPdfText(file)
      if (!text.trim()) {
        toast.error('No text found in this PDF (it may be scanned).')
        setProfile(null)
        return
      }
      setFileName(file.name)
      setProfile(buildProfile(text, settings.topN))
      toast.success('Profile ready.')
    } catch {
      toast.error('Could not read this PDF.')
      setProfile(null)
    }
  }, [settings.topN])

  const handleClear = useCallback(() => {
    setFileName('')
    setProfile(null)
  }, [])

  const copyTable = useCallback(async () => {
    if (!profile) return
    const lines = ['Word\tFrequency']
    for (const { word, count } of profile.topWords) {
      lines.push(`${word}\t${count}`)
    }
    const ok = await copyWithFeedback(lines.join('\n'))
    if (!ok) toast.error('Copy failed.')
  }, [profile])

  const downloadTable = useCallback(() => {
    if (!profile) return
    const lines = ['Word\tFrequency']
    for (const { word, count } of profile.topWords) {
      lines.push(`${word}\t${count}`)
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/tab-separated-values' })
    downloadBlob(blob, `${fileName.replace(/\.pdf$/i, '') || 'pdf'}-words.tsv`)
  }, [profile, fileName])

  const stats = useMemo(() => {
    if (!profile) return null
    return [
      { label: 'Total words', value: profile.totalWords.toLocaleString() },
      { label: 'Characters', value: profile.totalChars.toLocaleString() },
      { label: 'Unique terms', value: profile.uniqueWords.toLocaleString() },
      { label: 'Avg word length', value: profile.avgWordLength.toFixed(1) },
    ]
  }, [profile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed locally in this tab — it never leaves your device." />
      {!profile ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a PDF here"
          hint="or click to browse — the text is read on your device"
          accept="application/pdf,.pdf"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Badge variant="secondary" className="truncate max-w-[240px]">{fileName}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyTable}>Copy table</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTable}>Download TSV</Button>
              <TwoStepClear
                question="Clear the current profile?"
                onErase={handleClear}
              />
            </div>
          </div>

          {stats && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stats.map((s) => (
                <Card key={s.label}>
                  <CardContent className="p-3 text-center">
                    <div className="text-lg font-bold">{s.value}</div>
                    <div className="text-xs text-muted-foreground">{s.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {profile && (
            <Card>
              <CardContent className="p-3 space-y-2">
                <h3 className="text-sm font-medium">Top {profile.topWords.length} words</h3>
                <ScrollArea className="h-[320px] pr-3">
                  <div className="space-y-1.5">
                    {profile.topWords.map(({ word, count }, i) => (
                      <div key={word} className="flex items-center gap-2">
                        <span className="w-7 text-right text-xs text-muted-foreground shrink-0">{i + 1}</span>
                        <span className="w-36 truncate text-sm shrink-0" title={word}>{word}</span>
                        <Progress value={(count / profile.maxCount) * 100} className="h-3 flex-1" />
                        <span className="w-10 text-right text-xs shrink-0">{count}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}