'use client'

// Flesch Score — computes Flesch Reading Ease and Grade Level from user text.
// All syllable counting and formula math runs locally in the browser.

import { useMemo, useState } from 'react'
import { BookOpen, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!clean) return 0
  const vowels = clean.match(/[aeiouy]+/g)
  if (!vowels) return 1
  let count = vowels.length
  if (clean.endsWith('e') && count > 1 && !clean.endsWith('le')) count--
  if (clean.endsWith('ed') && count > 1 && !clean.match(/[td]ed$/)) count--
  return Math.max(1, count)
}

function analyzeText(text: string) {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) ?? []
  const words = text.match(/[a-zA-Z']+/g) ?? []
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
  const wordCount = words.length
  const sentenceCount = Math.max(1, sentences.length)
  const readingEase = wordCount === 0 ? 0 : 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (syllables / wordCount)
  const gradeLevel = wordCount === 0 ? 0 : 0.39 * (wordCount / sentenceCount) + 11.8 * (syllables / wordCount) - 15.59
  return { wordCount, sentenceCount, syllables, readingEase: Math.max(0, Math.min(100, readingEase)), gradeLevel: Math.max(0, gradeLevel) }
}

function interpretScore(score: number): string {
  if (score >= 90) return 'Very easy'
  if (score >= 80) return 'Easy'
  if (score >= 70) return 'Fairly easy'
  if (score >= 60) return 'Standard'
  if (score >= 50) return 'Fairly difficult'
  if (score >= 30) return 'Difficult'
  return 'Very difficult'
}

export function FleschScoreTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('flesch-score', { live: true })

  const result = useMemo(() => analyzeText(text), [text])
  const hasText = text.trim().length > 0

  const output = `Flesch Reading Ease: ${result.readingEase.toFixed(1)} (${interpretScore(result.readingEase)})\nFlesch-Kincaid Grade Level: ${result.gradeLevel.toFixed(1)}\nWords: ${result.wordCount}\nSentences: ${result.sentenceCount}\nSyllables: ${result.syllables}`

  const handleCopy = () => {
    if (!hasText) { toast.error('Add some text first.'); return }
    copyWithFeedback(output)
  }

  const handleDownload = () => {
    if (!hasText) { toast.error('Add some text first.'); return }
    downloadBlob(output, safeFilename('flesch-score'), 'text/plain')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scoring happens right in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="flesch-input">Your text</Label>
        <Textarea
          id="flesch-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type something to score…"
          className="min-h-32"
          rows={6}
        />
      </div>

      {hasText && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Reading Ease</p>
                <p className="text-3xl font-bold">{result.readingEase.toFixed(1)}</p>
              </div>
              <Badge variant="secondary" className="text-sm">{interpretScore(result.readingEase)}</Badge>
            </div>
            <Progress value={result.readingEase} className="h-2" />
            <Separator />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Grade Level</p>
                <p className="text-2xl font-semibold">{result.gradeLevel.toFixed(1)}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">Words</p>
                  <p className="text-xl font-semibold">{result.wordCount}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sentences</p>
                  <p className="text-xl font-semibold">{result.sentenceCount}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Syllables</p>
                  <p className="text-xl font-semibold">{result.syllables}</p>
                </div>
              </div>
            </div>
            <Separator />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleCopy} className="min-h-11 flex-1">
                <Copy className="mr-2 h-4 w-4" /> Copy report
              </Button>
              <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
                <Download className="mr-2 h-4 w-4" /> Download .txt
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!hasText && (
        <div className="flex flex-col items-center justify-center space-y-2 rounded-lg border border-dashed p-8 text-center">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Scores appear as soon as you type.</p>
        </div>
      )}
    </div>
  )
}
