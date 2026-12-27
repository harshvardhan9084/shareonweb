'use client'

// Study Notes Compressor — condenses long lecture notes into a bulleted
// summary by scoring sentences on keyword repetition, noun phrases, and
// length. Runs entirely on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { density: 50 }

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'for',
  'nor', 'so', 'yet', 'of', 'to', 'in', 'on', 'at', 'by', 'with',
  'from', 'as', 'into', 'through', 'during', 'including', 'within',
  'about', 'after', 'before', 'between', 'under', 'over', 'again',
  'further', 'once', 'here', 'there', 'all', 'any', 'both', 'each',
  'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not',
  'only', 'own', 'same', 'than', 'too', 'very', 'can', 'will', 'just',
  'should', 'would', 'could', 'may', 'might', 'must', 'shall', 'also',
  'because', 'until', 'while', 'when', 'where', 'which', 'who', 'whom',
  'whose', 'that', 'these', 'those', 'this', 'i', 'you', 'he', 'she',
  'it', 'we', 'they', 'them', 'their', 'his', 'her', 'its', 'our',
  'your', 'my', 'me', 'him', 'us', 'am', 'is', 'are', 'was', 'were',
  'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'what', 'why', 'how', 'get', 'got', 'make', 'take', 'give',
  'use', 'find', 'see', 'know', 'think', 'say', 'tell', 'ask', 'come',
  'go', 'want', 'need', 'seem', 'feel', 'become', 'leave', 'work',
  'call', 'try', 'look', 'show', 'help', 'keep', 'let', 'begin',
  'move', 'live', 'believe', 'hold', 'bring', 'happen',
  'write', 'provide', 'sit', 'stand', 'lose', 'pay', 'meet', 'include',
  'continue', 'set', 'learn', 'change', 'lead', 'understand', 'watch',
  'follow', 'stop', 'create', 'speak', 'read', 'spend', 'grow', 'open',
  'walk', 'win', 'offer', 'remember', 'love', 'consider', 'appear',
  'buy', 'wait', 'serve', 'die', 'send', 'expect', 'build', 'stay',
  'fall', 'cut', 'reach', 'kill', 'remain', 'suggest', 'raise', 'pass',
  'sell', 'require', 'report', 'decide', 'pull', 'return', 'explain',
  'hope', 'develop', 'happen', 'carry', 'break', 'receive', 'agree',
  'support', 'hit', 'produce', 'eat', 'cover', 'catch', 'draw', 'choose',
  'cause', 'point', 'listen', 'travel', 'drive', 'fly', 'run', 'wear',
  'ride', 'spend', 'shop', 'laugh', 'cry', 'worry', 'share', 'add',
  'allow', 'check', 'count', 'design', 'finish', 'fix', 'form', 'increase',
  'join', 'manage', 'mark', 'measure', 'name', 'order', 'perform', 'plan',
  'play', 'prepare', 'press', 'print', 'process', 'prove', 'push',
  'record', 'reduce', 'refer', 'remove', 'replace', 'save', 'score',
  'search', 'select', 'start', 'study', 'test', 'train', 'travel', 'type',
  'visit', 'wait', 'win', 'wish', 'wonder', 'worry', 'write', 'etc',
  'e.g', 'i.e', 'vs', 'fig', 'eq', 'ref', 'vol', 'pp', 'ed',
  'eds', 'trans', 'chap', 'sec', 'no', 'ex', 'app', 'dept', 'est',
  'min', 'max', 'avg', 'approx', 'via', 'per', 'e', 'g'
])

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9'-]+/g) || []
}

function getWordFreq(text: string): Map<string, number> {
  const freq = new Map<string, number>()
  for (const w of tokenize(text)) {
    if (w.length < 3 || STOP_WORDS.has(w)) continue
    freq.set(w, (freq.get(w) || 0) + 1)
  }
  return freq
}

function getNounPhrases(sentence: string): string[] {
  const matches = sentence.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) || []
  return matches.filter((m) => m.split(' ').length <= 3)
}

function sentenceScore(
  sentence: string,
  freq: Map<string, number>,
  avgLen: number
): number {
  const words = tokenize(sentence)
  if (words.length === 0) return 0
  const kwScore = words.reduce((sum, w) => sum + (freq.get(w) || 0), 0) / words.length
  const lenScore = 1 - Math.abs(words.length - avgLen) / Math.max(avgLen, 1)
  const phrases = getNounPhrases(sentence)
  const phraseScore = Math.min(phrases.length, 3) / 3
  return kwScore * 0.5 + lenScore * 0.3 + phraseScore * 0.2
}

function compressNotes(text: string, density: number): string {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []
  if (sentences.length === 0) return text.trim()

  const freq = getWordFreq(text)
  const lengths = sentences.map((s) => tokenize(s).length)
  const avgLen = lengths.reduce((a, b) => a + b, 0) / lengths.length

  const scored = sentences.map((s, i) => ({
    text: s.trim(),
    score: sentenceScore(s, freq, avgLen),
    index: i
  }))

  // density 0-100: higher = keep fewer sentences
  const keepRatio = 1 - density / 120
  const keepCount = Math.max(1, Math.ceil(scored.length * keepRatio))

  const kept = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, keepCount)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text)

  // merge very short sentences when density is high
  const merged: string[] = []
  for (const s of kept) {
    const wordCount = tokenize(s).length
    if (density > 70 && wordCount < 6 && merged.length > 0) {
      merged[merged.length - 1] += ' ' + s
    } else {
      merged.push(s)
    }
  }

  return merged.map((s) => '• ' + s).join('\n')
}

export function StudyNotesCompressorTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [stats, setStats] = useState<{ before: number; after: number } | null>(null)
  const [settings, set] = useToolSettings('study-notes-compressor', DEFAULTS)

  const inputWordCount = useMemo(() => {
    const words = tokenize(input)
    return words.length
  }, [input])

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste your notes first.')
      return
    }

    const before = tokenize(trimmed).length
    if (before < 50) {
      toast.warning('Input is under 50 words — returning original text unchanged.')
      setOutput(trimmed)
      setStats({ before, after: before })
      return
    }

    const result = compressNotes(trimmed, settings.density)
    const after = tokenize(result).length
    setOutput(result)
    setStats({ before, after })
  }, [input, settings.density])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your notes are processed right in this tab and never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="notes-input">Your notes</Label>
        <Textarea
          id="notes-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your lecture or book notes here..."
          className="min-h-40"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="density-slider">Compression density: {settings.density}%</Label>
        <Slider
          id="density-slider"
          min={0}
          max={100}
          step={5}
          value={[settings.density]}
          onValueChange={(v) => set({ density: v[0] })}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          Lower keeps more detail, higher squeezes harder.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Compress notes
        </Button>
        <TwoStepClear
          question="Clear notes and summary?"
          onErase={() => {
            setInput('')
            setOutput('')
            setStats(null)
          }}
        />
      </div>

      {inputWordCount > 0 && inputWordCount < 50 && (
        <p className="text-sm text-amber-600">
          Tip: input is under 50 words. The tool will return it unchanged.
        </p>
      )}

      {output && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium">Summary</h3>
            {stats && (
              <Badge variant="secondary" className="text-xs">
                {stats.before} → {stats.after} words
              </Badge>
            )}
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{output}</p>
          </div>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => copyWithFeedback(output)}
          >
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}