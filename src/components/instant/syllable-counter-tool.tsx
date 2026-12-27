'use client'

// Syllable Counter — counts syllables per word and for the whole text using
// English phonetic rules. Runs entirely on this device; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { showUncertain: true }

function countSyllables(word: string): { count: number; uncertain: boolean } {
  const clean = word.toLowerCase().replace(/[^a-z']/g, '')
  if (!clean) return { count: 0, uncertain: false }
  if (clean.length <= 3) return { count: 1, uncertain: false }

  const isVowel = (c: string) => 'aeiouy'.includes(c)
  let count = 0
  let prevVowel = false
  let uncertain = false

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (isVowel(ch)) {
      if (!prevVowel) count++
      prevVowel = true
    } else {
      prevVowel = false
    }
  }

  // Silent final e
  if (clean.endsWith('e') && !clean.endsWith('le') && count > 1) {
    count--
  }

  // -le ending: counts as a syllable when preceded by a consonant
  if (clean.endsWith('le') && clean.length > 2 && !isVowel(clean[clean.length - 3])) {
    count++
  }

  // Common tricky words
  const tricky: Record<string, number> = {
    fire: 1, hour: 1, our: 1, iron: 2, world: 1, every: 2,
    different: 3, business: 2, Wednesday: 2, February: 3,
    comfortable: 3, vegetable: 3, chocolate: 2, interesting: 3,
  }
  if (tricky[clean]) {
    count = tricky[clean]
  }

  if (count < 1) count = 1
  if (clean.includes('x') && count > 2) uncertain = true
  if (clean.length > 12) uncertain = true

  return { count, uncertain }
}

export function SyllableCounterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('syllable-counter', DEFAULTS)

  const words = useMemo(() => {
    const matches = text.match(/[a-zA-Z']+/g) || []
    return matches.map((w) => ({
      word: w,
      ...countSyllables(w),
    }))
  }, [text])

  const total = useMemo(() => words.reduce((s, w) => s + w.count, 0), [words])
  const avg = words.length ? total / words.length : 0
  const uncertainWords = words.filter((w) => w.uncertain)

  const handleCopy = useCallback(async () => {
    if (!words.length) {
      toast.error('Add some text first.')
      return
    }
    const lines = words.map((w) => `${w.word}: ${w.count}${w.uncertain ? ' (?)' : ''}`)
    const summary = `Total syllables: ${total}\nAverage per word: ${avg.toFixed(2)}\nWords: ${words.length}\n\n`
    const ok = await copyWithFeedback(summary + lines.join('\n'))
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [words, total, avg])

  const handleDownload = useCallback(() => {
    if (!words.length) {
      toast.error('Add some text first.')
      return
    }
    const lines = words.map((w) => `${w.word}: ${w.count}${w.uncertain ? ' (?)' : ''}`)
    const content = `Syllable Count Report\n${'='.repeat(24)}\nTotal: ${total}\nAverage per word: ${avg.toFixed(2)}\nWords: ${words.length}\n\n${lines.join('\n')}\n`
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('syllable-count', 'txt'))
  }, [words, total, avg])

  const handleClear = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is processed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="syllable-input">Your text</Label>
        <Textarea
          id="syllable-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste a poem, lyrics, or any text…"
          className="min-h-32"
        />
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
        />
      </div>

      {words.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap gap-3">
              <Badge variant="secondary">{total} total syllables</Badge>
              <Badge variant="secondary">{words.length} words</Badge>
              <Badge variant="secondary">{avg.toFixed(2)} avg/word</Badge>
            </div>

            <div className="grid gap-1.5">
              {words.map((w, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-md border px-3 py-1.5 text-sm"
                >
                  <span>{w.word}</span>
                  <span className="text-muted-foreground">
                    {w.count}
                    {w.uncertain && <span title="May be inaccurate"> ?</span>}
                  </span>
                </div>
              ))}
            </div>

            {uncertainWords.length > 0 && settings.showUncertain && (
              <p className="text-xs text-muted-foreground">
                ? marks words my rule-based estimate may get wrong.
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="outline" className="min-h-11" onClick={handleCopy}>
                Copy results
              </Button>
              <Button variant="outline" className="min-h-11" onClick={handleDownload}>
                Download .txt
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}