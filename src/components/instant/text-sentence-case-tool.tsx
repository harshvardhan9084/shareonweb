'use client'

// Sentence Case Fixer — fixes irregular casing into proper sentence case while
// preserving a built-in list of proper nouns plus user-defined protected words.
// All processing happens in this tab with plain string operations.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  protectedWords: 'iPhone, NASA, Google, McDonald\'s, eBay',
}

const BUILTIN_PROPER_NOUNS = new Set([
  'iPhone', 'iPad', 'iOS', 'Mac', 'Apple', 'Google', 'YouTube', 'Facebook',
  'Instagram', 'Twitter', 'X', 'Microsoft', 'Windows', 'Linux', 'Android',
  'NASA', 'FBI', 'CIA', 'UN', 'NATO', 'EU', 'UK', 'US', 'USA',
  'English', 'French', 'Spanish', 'German', 'Italian', 'Japanese',
  'Chinese', 'Russian', 'Arabic', 'Hindi', 'Monday', 'Tuesday', 'Wednesday',
  'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February',
  'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'Christmas', 'Easter', 'Halloween',
  'New Year', 'Valentine', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Venus',
  'Mercury', 'Neptune', 'Pluto', 'Africa', 'Asia', 'Europe', 'America',
  'Canada', 'Mexico', 'Brazil', 'India', 'China', 'Japan', 'Korea',
  'Egypt', 'Greece', 'Rome', 'Paris', 'London', 'Tokyo', 'Beijing',
  'Moscow', 'Berlin', 'Madrid', 'Amsterdam', 'Dublin', 'Sydney',
  'Shakespeare', 'Einstein', 'Newton', 'Mozart', 'Beethoven', 'Da Vinci',
  'Tesla', 'Edison', 'Lincoln', 'Washington', 'Churchill', 'Gandhi',
  'Buddha', 'Jesus', 'Allah', 'God', 'Bible', 'Quran', 'Koran',
  'Harry Potter', 'Star Wars', 'Lord of the Rings', 'Game of Thrones',
])

function sentenceCase(text: string, protectedSet: Set<string>): string {
  const sentences = text.split(/(?<=[.!?])\s+/)
  return sentences
    .map((sentence) => {
      const trimmed = sentence.trim()
      if (!trimmed) return sentence
      let out = trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
      // Restore protected words (case-insensitive match)
      protectedSet.forEach((word) => {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const re = new RegExp(`\\b${escaped}\\b`, 'gi')
        out = out.replace(re, word)
      })
      return out
    })
    .join(' ')
}

export function TextSentenceCaseTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [corrections, setCorrections] = useState(0)
  const [settings, set] = useToolSettings('text-sentence-case', DEFAULTS)

  const protectedSet = useMemo(() => {
    const userWords = settings.protectedWords
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean)
    return new Set([...BUILTIN_PROPER_NOUNS, ...userWords])
  }, [settings.protectedWords])

  const run = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Paste or type some text first.')
      setResult('')
      return
    }
    const fixed = sentenceCase(trimmed, protectedSet)
    setResult(fixed)
    const changed = fixed.split(' ').filter((word, i) => word !== trimmed.split(' ')[i]).length
    setCorrections(changed)
  }, [value, protectedSet])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool runs entirely in your browser. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="sentence-input">Your text</Label>
        <textarea
          id="sentence-input"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Type or paste text with irregular casing..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="protected-words">Protected words (comma separated)</Label>
        <Input
          id="protected-words"
          className="min-h-11"
          value={settings.protectedWords}
          onChange={(e) => set({ protectedWords: e.target.value })}
          placeholder="iPhone, NASA, Google"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Fix Sentence Case
        </Button>
        <TwoStepClear
          question="Erase all text and results?"
          onErase={() => {
            setValue('')
            setResult('')
            setCorrections(0)
          }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Result</Label>
            <span className="text-xs text-muted-foreground">
              {corrections} correction{corrections === 1 ? '' : 's'} made
            </span>
          </div>
          <div className="flex items-start gap-2">
            <code className="flex-1 whitespace-pre-wrap break-words rounded-md border border-border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              className="min-h-11 shrink-0"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}