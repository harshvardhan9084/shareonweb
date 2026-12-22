'use client'

// NATO Phonetic Speller: two static lookup tables and a character walk. The
// code words are the official ICAO/NATO spellings — Alfa (one F) and Juliett
// (two T) are the standard's own spellings, not typos — and the digit table
// carries the official radio pronunciations beside the plain words. Both
// directions run here: spell text into code words, read code words back into
// letters. Unmapped characters pass through visibly, never dropped. No
// network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, copyWithFeedback } from '@/components/instant/instant-kit'

const LETTERS: Record<string, string> = {
  A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
  G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
  M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
  S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey',
  X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
}

const DIGITS: Array<{ d: string; word: string; radio: string }> = [
  { d: '0', word: 'Zero', radio: 'Ze-ro' },
  { d: '1', word: 'One', radio: 'Wun' },
  { d: '2', word: 'Two', radio: 'Too' },
  { d: '3', word: 'Three', radio: 'Tree' },
  { d: '4', word: 'Four', radio: 'Fow-er' },
  { d: '5', word: 'Five', radio: 'Fife' },
  { d: '6', word: 'Six', radio: 'Six' },
  { d: '7', word: 'Seven', radio: 'Se-ven' },
  { d: '8', word: 'Eight', radio: 'Ait' },
  { d: '9', word: 'Nine', radio: 'Nin-er' },
]

// The reverse table: every code word normalized (letters only) back to its
// character. X-ray and the digit words normalize without their punctuation.
const REVERSE: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const [letter, word] of Object.entries(LETTERS)) {
    map[word.replace(/[^A-Za-z]/g, '').toUpperCase()] = letter
  }
  for (const { d, word } of DIGITS) {
    map[word.replace(/[^A-Za-z]/g, '').toUpperCase()] = d
  }
  return map
})()

interface WordSpell {
  original: string
  tokens: string[]
  unmapped: number
}

const SAMPLE = 'CONFIRM BOOKING XQ-77F'

function spell(text: string): { words: WordSpell[]; unmapped: number } {
  const parts = text.split(/\s+/).filter((w) => w.length > 0)
  const words: WordSpell[] = []
  let unmapped = 0
  for (const part of parts) {
    const tokens: string[] = []
    for (const ch of part) {
      const upper = ch.toUpperCase()
      const word = LETTERS[upper] ?? DIGITS.find((x) => x.d === upper)?.word
      if (word) tokens.push(word)
      else {
        tokens.push(ch)
        unmapped += 1
      }
    }
    words.push({ original: part, tokens, unmapped: 0 })
  }
  return { words, unmapped }
}

function read(text: string): { text: string; unknown: string[] } {
  const parts = text.split(/[\s,.;/]+/).filter((w) => w.length > 0)
  const out: string[] = []
  const unknown: string[] = []
  for (const part of parts) {
    const key = part.replace(/[^A-Za-z]/g, '').toUpperCase()
    const letter = REVERSE[key]
    if (letter) out.push(letter)
    else {
      out.push(part)
      unknown.push(part)
    }
  }
  return { text: out.join(''), unknown }
}

export function NatoAlphabetTool() {
  const [mode, setMode] = useState<'spell' | 'read'>('spell')
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const spelled = useMemo(() => (mode === 'spell' && text.trim() !== '' ? spell(text) : null), [mode, text])
  const readBack = useMemo(() => (mode === 'read' && text.trim() !== '' ? read(text) : null), [mode, text])

  const plainOutput = useMemo(() => {
    if (spelled) {
      return spelled.words.map((w) => `${w.original}: ${w.tokens.join(' ')}`).join('\n')
    }
    return readBack ? readBack.text : ''
  }, [spelled, readBack])

  async function copyOut() {
    const ok = await copyWithFeedback(plainOutput)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={mode === 'spell' ? 'default' : 'outline'} size="sm" aria-pressed={mode === 'spell'} onClick={() => setMode('spell')}>
            Spell
          </Button>
          <Button type="button" variant={mode === 'read' ? 'default' : 'outline'} size="sm" aria-pressed={mode === 'read'} onClick={() => setMode('read')}>
            Read code words back
          </Button>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setText(SAMPLE)}>
          Fill a sample
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nato-input" className="text-sm font-medium">
          {mode === 'spell' ? 'The text to spell' : 'The code words to read back'}
        </label>
        <Textarea
          id="nato-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={mode === 'spell' ? 'CONFIRM BOOKING XQ-77F' : 'Alfa Bravo Charlie X-ray Fife'}
          rows={3}
          className="min-h-20 font-mono text-sm"
        />
        <PasteButton target="nato-input" onPaste={(v) => setText(v)} />
      </div>

      {spelled && (
        <div className="rounded-xl border bg-card p-4" data-testid="nato-output" aria-live="polite">
          <p className="text-xs font-medium text-muted-foreground">The spelling, word by word</p>
          <ul className="mt-2 space-y-2">
            {spelled.words.map((w, i) => (
              <li key={i} className="text-sm">
                <span className="mr-2 inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold">{w.original}</span>
                {w.tokens.map((t, j) => (
                  <span key={j} className="mr-1.5 inline-block rounded-md border px-1.5 py-0.5 text-xs">{t}</span>
                ))}
              </li>
            ))}
          </ul>
          {spelled.unmapped > 0 && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {spelled.unmapped} character{spelled.unmapped === 1 ? '' : 's'} {spelled.unmapped === 1 ? 'is' : 'are'} not in the alphabet and passed through as written — a speller that eats symbols silently would be lying about what got transmitted.
            </p>
          )}
        </div>
      )}

      {readBack && (
        <div className="rounded-xl border bg-card p-4" data-testid="nato-read" aria-live="polite">
          <p className="text-xs font-medium text-muted-foreground">The letters the code words name</p>
          <p className="mt-2 font-mono text-lg font-semibold tracking-wide">{readBack.text || '—'}</p>
          {readBack.unknown.length > 0 && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              not code words, passed through as written: {readBack.unknown.join(', ')}
            </p>
          )}
        </div>
      )}

      {text.trim() !== '' && plainOutput !== '' && (
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={copyOut}>
            {copied ? 'Copied' : 'Copy the output'}
          </Button>
        </div>
      )}

      {text.trim() === '' && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          type or paste {mode === 'spell' ? 'text' : 'code words'} above and the panel fills as you type — a sample shows the shape in one click
        </p>
      )}

      <div className="rounded-xl border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">The digit words, with the official radio pronunciations</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DIGITS.map((x) => (
            <span key={x.d} className="rounded-md border px-2 py-1 text-xs">
              {x.d} · {x.word} <span className="text-muted-foreground">(say &ldquo;{x.radio}&rdquo;)</span>
            </span>
          ))}
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: these are the official ICAO/NATO spellings — Alfa with one F and Juliett with two T
        are the standard&apos;s own spellings, not typos. The alphabet disambiguates letters, not meaning, and what this page
        spells is what you typed — a noisy radio link is a human problem the table cannot hear.
      </p>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Privacy: the spelling is two lookup tables and a character walk computed per keystroke in this tab — no library, no
        network code, and nothing you paste leaves the page. Nothing is stored — no localStorage key exists, so reload clears
        the panel.
      </p>
    </div>
  )
}
