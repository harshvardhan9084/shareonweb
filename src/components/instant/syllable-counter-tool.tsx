'use client'

// Syllable Counter — counts syllables per word and for the whole text.
// Uses a rule-based English syllable algorithm (vowel groups, silent e,
// -le endings, etc.). All computation happens in this browser tab.

import { useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1

  let count = 0
  let prevVowel = false

  for (let i = 0; i < w.length; i++) {
    const c = w[i]
    const isVowel = 'aeiouy'.includes(c)
    if (isVowel && !prevVowel) count++
    prevVowel = isVowel
  }

  // silent e at end
  if (w.endsWith('e') && !w.endsWith('le') && count > 1) count--
  // -le ending adds a syllable (e.g., "table")
  if (w.endsWith('le') && w.length > 2 && !'aeiou'.includes(w[w.length - 3])) count++
  // common suffix adjustments
  if (w.endsWith('ed') && !w.endsWith('ted') && !w.endsWith('ded') && count > 1) count--
  if (w.endsWith('es') && !w.endsWith('ces') && !w.endsWith('ses') && !w.endsWith('ges') && count > 1) count--

  return Math.max(1, count)
}

export function SyllableCounterTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('syllable-counter', { showPerWord: true })

  const result = useMemo(() => {
    if (!text.trim()) return null
    const words = text.trim().split(/\s+/).filter(Boolean)
    const perWord = words.map((w) => ({ word: w, syllables: countSyllables(w) }))
    const totalSyllables = perWord.reduce((sum, item) => sum + item.syllables, 0)
    const avg = words.length ? totalSyllables / words.length : 0
    return { words, perWord, totalSyllables, avg }
  }, [text])

  const handleCopy = () => {
    if (!result) return
    const lines = result.perWord.map((item) => `${item.word}: ${item.syllables}`)
    const output = [
      `Total syllables: ${result.totalSyllables}`,
      `Words: ${result.words.length}`,
      `Average syllables/word: ${result.avg.toFixed(2)}`,
      '',
      ...lines,
    ].join('\n')
    copyWithFeedback(output)
  }

  const handleDownload = () => {
    if (!result) return
    const lines = result.perWord.map((item) => `${item.word}: ${item.syllables}`)
    const output = [
      `Total syllables: ${result.totalSyllables}`,
      `Words: ${result.words.length}`,
      `Average syllables/word: ${result.avg.toFixed(2)}`,
      '',
      ...lines,
    ].join('\n')
    downloadBlob(output, safeFilename('syllables.txt'), 'text/plain')
  }

  const handleClear = () => {
    setText('')
    toast.success('Cleared')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="syllable-input">Your text</Label>
        <Textarea
          id="syllable-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-32"
          rows={6}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {result && (
          <>
            <Badge variant="secondary" className="min-h-11 px-4 text-sm">
              {result.totalSyllables} syllables
            </Badge>
            <Badge variant="secondary" className="min-h-11 px-4 text-sm">
              {result.words.length} words
            </Badge>
            <Badge variant="secondary" className="min-h-11 px-4 text-sm">
              {result.avg.toFixed(2)} avg
            </Badge>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={handleCopy} disabled={!result}>
          <Copy className="mr-2 size-4" /> Copy breakdown
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!result}>
          <Download className="mr-2 size-4" /> Download
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={handleClear} disabled={!text}>
          <Trash2 className="mr-2 size-4" /> Clear
        </Button>
      </div>

      {result && settings.showPerWord && (
        <Card>
          <CardContent className="space-y-2 pt-4">
            <div className="max-h-64 overflow-y-auto space-y-1">
              {result.perWord.map((item) => (
                <div key={item.word} className="flex items-center justify-between rounded-md border bg-background px-3 py-2">
                  <span className="text-sm break-all pr-2">{item.word}</span>
                  <span className="text-sm font-medium text-muted-foreground">{item.syllables}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
