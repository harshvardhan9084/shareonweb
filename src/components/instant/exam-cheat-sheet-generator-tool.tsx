'use client'

// Cheat Sheet Compressor — compresses long notes into a printable one-page
// cheat sheet with abbreviation rules, filler removal, and bold key terms.
// All processing happens on this device using plain browser APIs.

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fontSize: '8' }

const ABBREVIATIONS: Record<string, string> = {
  because: 'b/c',
  before: 'b4',
  between: 'btw',
  with: 'w/',
  without: 'w/o',
  and: '&',
  about: 'abt',
  after: 'aft',
  against: 'agst',
  although: 'altho',
  always: 'alw',
  amount: 'amt',
  approximately: 'approx',
  are: 'r',
  around: 'abt',
  as: 'as',
  at: '@',
  be: 'b',
  been: 'bn',
  but: 'bt',
  by: 'x',
  can: 'c',
  could: 'cd',
  different: 'diff',
  does: 'dz',
  during: 'dur',
  each: 'ea',
  example: 'ex',
  for: '4',
  from: 'fm',
  further: 'fthr',
  had: 'hd',
  has: 'hz',
  have: 'hv',
  having: 'hvg',
  he: 'he',
  her: 'hr',
  here: 'hr',
  him: 'hm',
  his: 'hz',
  how: 'hw',
  however: 'hwev',
  if: 'if',
  in: 'in',
  into: 'in2',
  is: 'is',
  it: 'it',
  its: 'its',
  just: 'jst',
  like: 'lk',
  made: 'md',
  make: 'mk',
  many: 'mny',
  may: 'my',
  more: 'mr',
  most: 'mst',
  much: 'mch',
  must: 'mst',
  not: 'nt',
  now: 'nw',
  of: 'of',
  on: 'on',
  one: '1',
  only: 'only',
  or: 'or',
  other: 'othr',
  our: 'our',
  out: 'out',
  over: 'ovr',
  per: '/',
  please: 'pls',
  should: 'shd',
  so: 'so',
  some: 'sm',
  such: 'such',
  than: 'thn',
  that: 'tht',
  the: 'the',
  their: 'thr',
  them: 'thm',
  then: 'thn',
  there: 'thr',
  these: 'thse',
  they: 'th',
  thing: 'thg',
  this: 'this',
  those: 'thse',
  through: 'thru',
  to: '2',
  too: '2',
  under: 'undr',
  until: 'til',
  up: 'up',
  upon: 'upn',
  very: 'vry',
  was: 'wz',
  we: 'we',
  were: 'wr',
  what: 'wht',
  when: 'whn',
  where: 'whr',
  which: 'wch',
  who: 'who',
  will: 'wl',
  would: 'wd',
  you: 'u',
  your: 'ur'
}

const FILLER_WORDS = new Set([
  'actually', 'basically', 'definitely', 'extremely', 'just',
  'literally', 'obviously', 'really', 'simply', 'very', 'quite', 'rather',
  'somewhat', 'pretty', 'totally', 'truly', 'ultimately', 'generally',
  'typically', 'usually', 'often', 'sometimes', 'perhaps', 'probably'
])

const KEY_TERMS = new Set([
  'function', 'equation', 'theorem', 'formula', 'definition', 'concept',
  'principle', 'theory', 'method', 'algorithm', 'process', 'system',
  'structure', 'element', 'component', 'factor', 'variable', 'constant',
  'parameter', 'hypothesis', 'evidence', 'analysis', 'synthesis', 'model',
  'framework', 'strategy', 'technique', 'approach', 'mechanism', 'property',
  'characteristic', 'attribute', 'feature', 'behavior', 'pattern', 'trend',
  'relationship', 'correlation', 'causation', 'effect', 'impact', 'result',
  'outcome', 'conclusion', 'implication', 'application', 'implementation',
  'integration', 'differentiation', 'optimization', 'transformation', 'conversion'
])

function abbreviateWord(word: string): string {
  const lower = word.toLowerCase().replace(/[^a-z']/g, '')
  if (!lower) return word
  const abbr = ABBREVIATIONS[lower]
  if (!abbr) return word
  if (word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()) {
    return abbr.charAt(0).toUpperCase() + abbr.slice(1)
  }
  return abbr
}

function compressText(text: string): string {
  const words = text.split(/(\s+)/)
  const result: string[] = []
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (/^\s+$/.test(w)) {
      result.push(w)
      continue
    }
    const cleaned = w.replace(/[^a-zA-Z']/g, '')
    const lower = cleaned.toLowerCase()
    if (FILLER_WORDS.has(lower)) {
      if (i > 0 && i < words.length - 1 && !/^\s+$/.test(words[i - 1]) && !/^\s+$/.test(words[i + 1])) {
        result.push(' ')
      }
      continue
    }
    result.push(abbreviateWord(w))
  }
  const compressed = result.join('').replace(/\s{2,}/g, ' ').trim()
  return compressed
    .split(/(\s+)/)
    .map((w) => {
      if (/^\s+$/.test(w)) return w
      const cleaned = w.replace(/[^a-zA-Z']/g, '')
      if (KEY_TERMS.has(cleaned.toLowerCase())) {
        return `<strong>${w}</strong>`
      }
      return w
    })
    .join('')
}

export function ExamCheatSheetGeneratorTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [truncated, setTruncated] = useState(false)
  const [settings, set] = useToolSettings('exam-cheat-sheet-generator', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Please paste some text first.')
      setResult('')
      return
    }
    let input = text
    if (input.length > 10000) {
      input = input.slice(0, 10000)
      setTruncated(true)
      toast.warning('Input truncated to 10,000 characters.')
    } else {
      setTruncated(false)
    }
    setResult(compressText(input))
  }, [text])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your notes never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="notes-input">Your notes</Label>
        <Textarea
          id="notes-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your long notes here..."
          className="min-h-40"
        />
        <TwoStepClear
          question="Clear all notes and results?"
          onErase={() => { setText(''); setResult(''); setTruncated(false) }}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="font-size">Font size</Label>
          <Select value={settings.fontSize} onValueChange={(v) => set({ fontSize: v })}>
            <SelectTrigger id="font-size" className="min-h-11 w-32">
              <span>{settings.fontSize}pt</span>
            </SelectTrigger>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Compress</Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label>Preview</Label>
            <Button
              variant="outline"
              onClick={() => window.print()}
              className="min-h-11"
            >
              Print
            </Button>
          </div>
          <div className="rounded-md border bg-background p-4">
            <div className="prose prose-sm max-w-none" style={{ fontSize: `${settings.fontSize}pt` }}>
              <div dangerouslySetInnerHTML={{ __html: result }} />
            </div>
          </div>
          {truncated && (
            <p className="text-sm text-muted-foreground">
              Note: Input was truncated to 10,000 characters.
            </p>
          )}
        </div>
      )}
    </div>
  )
}