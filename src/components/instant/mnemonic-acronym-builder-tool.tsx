'use client'

// Mnemonic Acronym Builder — turns a list of terms into a memorable acronym by
// mapping each first letter to a suggested word from a built-in dictionary.
// Everything is processed locally in the browser — no uploads, no servers.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shuffleCount: 5,
}

const WORD_BANK: Record<string, string[]> = {
  a: ['apple', 'amazing', 'active', 'anchor', 'arrow'],
  b: ['book', 'bright', 'bridge', 'brave', 'breeze'],
  c: ['cat', 'clear', 'crown', 'calm', 'cloud'],
  d: ['dog', 'dream', 'diamond', 'deep', 'drift'],
  e: ['egg', 'energy', 'eagle', 'early', 'echo'],
  f: ['fish', 'fast', 'flame', 'fresh', 'forest'],
  g: ['goat', 'great', 'gold', 'green', 'gift'],
  h: ['hat', 'happy', 'heart', 'high', 'home'],
  i: ['ice', 'idea', 'island', 'inner', 'iron'],
  j: ['jar', 'joy', 'jungle', 'jump', 'jewel'],
  k: ['key', 'kind', 'kite', 'keen', 'king'],
  l: ['lion', 'light', 'lake', 'lucky', 'leaf'],
  m: ['moon', 'magic', 'mountain', 'mind', 'music'],
  n: ['nest', 'new', 'night', 'noble', 'north'],
  o: ['owl', 'open', 'ocean', 'one', 'orange'],
  p: ['pen', 'peace', 'planet', 'proud', 'paper'],
  q: ['queen', 'quick', 'quiet', 'quest', 'quill'],
  r: ['rain', 'red', 'river', 'rock', 'royal'],
  s: ['sun', 'sky', 'star', 'strong', 'sweet'],
  t: ['tree', 'true', 'tiger', 'time', 'tower'],
  u: ['umbrella', 'unique', 'up', 'unity', 'upper'],
  v: ['van', 'vivid', 'valley', 'victory', 'voice'],
  w: ['water', 'wise', 'wind', 'world', 'warm'],
  x: ['xray', 'xenon', 'xerox', 'xylophone', 'xmas'],
  y: ['yak', 'yellow', 'young', 'year', 'yield'],
  z: ['zebra', 'zeal', 'zen', 'zero', 'zest'],
}

export function MnemonicAcronymBuilderTool() {
  const [terms, setTerms] = useState('')
  const [locked, setLocked] = useState<Record<number, boolean>>({})
  const [seed, setSeed] = useState(0)
  const [settings, set] = useToolSettings('mnemonic-acronym-builder', DEFAULTS)

  const termList = useMemo(
    () => terms.split('\n').map(t => t.trim()).filter(Boolean),
    [terms]
  )

  const firstLetters = useMemo(
    () => termList.map(t => t[0]?.toLowerCase() ?? ''),
    [termList]
  )

  const pickWord = useCallback((letter: string, index: number) => {
    const options = WORD_BANK[letter] ?? ['?']
    const offset = (seed + index * 3) % options.length
    return options[offset]
  }, [seed])

  const suggestions = useMemo(
    () => firstLetters.map((letter, i) => pickWord(letter, i)),
    [firstLetters, pickWord]
  )

  const shuffle = useCallback(() => {
    setSeed(s => s + 1)
  }, [])

  const toggleLock = useCallback((index: number) => {
    setLocked(prev => ({ ...prev, [index]: !prev[index] }))
  }, [])

  const output = useMemo(() => {
    return termList.map((term, i) => {
      const letter = firstLetters[i]
      const word = locked[i] ? (WORD_BANK[letter]?.[0] ?? '?') : suggestions[i]
      return `${term} → ${word}`
    })
  }, [termList, firstLetters, suggestions, locked])

  const copyAll = useCallback(async () => {
    if (output.length < 2) {
      toast.error('Enter at least two terms.')
      return
    }
    const ok = await copyWithFeedback(output.join('\n'))
    if (ok) toast.success('Copied to clipboard.')
  }, [output])

  const shiftLetter = useCallback((index: number, dir: number) => {
    const letter = firstLetters[index]
    const options = WORD_BANK[letter] ?? ['?']
    const current = suggestions[index]
    const pos = options.indexOf(current)
    const next = (pos + dir + options.length) % options.length
    const target = options[next]
    const offset = (options.indexOf(target) - index * 3 + options.length * 100) % options.length
    setSeed(s => s + (offset - ((s + index * 3) % options.length) + options.length) % options.length)
  }, [firstLetters, suggestions])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No words are ever sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="terms">Terms (one per line)</Label>
        <Textarea
          id="terms"
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          placeholder="e.g.\nPhotosynthesis\nMitochondria\nRibosome"
          rows={6}
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={shuffle} className="min-h-11" variant="outline">
          Shuffle alternatives
        </Button>
        <Button onClick={copyAll} className="min-h-11">
          Copy phrase list
        </Button>
        <TwoStepClear
          question="Clear all terms and start over?"
          onErase={() => { setTerms(''); setLocked({}); setSeed(0) }}
        />
      </div>

      {termList.length < 2 && terms.trim() !== '' && (
        <p className="text-sm text-muted-foreground">Add at least two terms to build an acronym.</p>
      )}

      {output.length >= 2 && (
        <div className="space-y-2 rounded-md border bg-background p-4">
          <Label>Your acronym</Label>
          <div className="space-y-1">
            {termList.map((term, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="w-32 truncate font-medium">{term}</span>
                <span className="text-muted-foreground">→</span>
                <span className="flex-1">{suggestions[i]}</span>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => toggleLock(i)}>
                  {locked[i] ? 'Unlock' : 'Lock'}
                </Button>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => shiftLetter(i, 1)}>
                  Next
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="shuffle-count">Alternatives per letter</Label>
        <Select
          value={String(settings.shuffleCount)}
          onValueChange={(v) => set({ shuffleCount: Number(v) })}
        >
          <SelectTrigger id="shuffle-count" className="min-h-11 w-full sm:w-40">
            <span>{settings.shuffleCount}</span>
          </SelectTrigger>
        </Select>
      </div>
    </div>
  )
}