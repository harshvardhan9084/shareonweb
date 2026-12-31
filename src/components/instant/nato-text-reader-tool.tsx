'use client'

// NATO Text Speller — converts text into NATO phonetic words.
// Runs fully in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const NATO_MAP: Record<string, string> = {
  A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo',
  F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett',
  K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar',
  P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango',
  U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee',
  Z: 'Zulu',
  '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four',
  '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Nine',
  ' ': 'Space', '.': 'Decimal Point', ',': 'Comma', '?': 'Question Mark',
  '!': 'Exclamation Mark', '@': 'At Sign', '#': 'Hash', '$': 'Dollar Sign',
  '%': 'Percent', '&': 'Ampersand', '*': 'Asterisk', '(': 'Left Parenthesis',
  ')': 'Right Parenthesis', '-': 'Hyphen', '_': 'Underscore', '=': 'Equals Sign',
  '+': 'Plus', '/': 'Slash', '\\': 'Backslash', '[': 'Left Bracket',
  ']': 'Right Bracket', '{': 'Left Brace', '}': 'Right Brace',
  ';': 'Semicolon', ':': 'Colon', "'": 'Apostrophe', '"': 'Quotation Mark',
  '<': 'Less Than', '>': 'Greater Than', '|': 'Pipe', '`': 'Backtick',
  '~': 'Tilde', '^': 'Caret', '£': 'Pound Sign', '€': 'Euro Sign',
  '¥': 'Yen Sign', '©': 'Copyright', '®': 'Registered Trademark',
  '™': 'Trademark', '•': 'Bullet', '…': 'Ellipsis', '—': 'Em Dash',
  '–': 'En Dash', '“': 'Left Double Quote', '”': 'Right Double Quote',
  '‘': 'Left Single Quote', '’': 'Right Single Quote',
}

export function NatoTextReaderTool() {
  const [text, setText] = useState('')

  const entries = useMemo(() => {
    return text.split('').map((char, i) => {
      const upper = char.toUpperCase()
      const word = NATO_MAP[upper] ?? char
      return { char, word, key: `${i}-${char}` }
    })
  }, [text])

  const spoken = useMemo(() => entries.map((e) => e.word).join(' '), [entries])

  const listText = useMemo(
    () => entries.map((e) => `${e.char} → ${e.word}`).join('\n'),
    [entries]
  )

  const handleCopyList = useCallback(() => {
    if (!entries.length) {
      toast.error('Type or paste something first.')
      return
    }
    copyWithFeedback(listText)
  }, [entries.length, listText])

  const handleCopySpoken = useCallback(() => {
    if (!entries.length) {
      toast.error('Type or paste something first.')
      return
    }
    copyWithFeedback(spoken)
  }, [entries.length, spoken])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="nato-input">Your text</Label>
        <Textarea
          id="nato-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste anything…"
          rows={4}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={handleCopyList}
          variant="outline"
          className="min-h-11"
        >
          Copy list
        </Button>
        <Button
          onClick={handleCopySpoken}
          variant="outline"
          className="min-h-11"
        >
          Copy spoken
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={() => setText('')}
        />
      </div>

      {entries.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Character list</Label>
            <div className="max-h-64 overflow-y-auto rounded-md border border-border bg-background p-3 font-mono text-sm">
              {entries.map((e) => (
                <div key={e.key} className="flex gap-2 py-0.5">
                  <span className="min-w-6 text-muted-foreground">{e.char}</span>
                  <span>→</span>
                  <span className="break-all">{e.word}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Spoken string</Label>
            <div className="max-h-64 overflow-y-auto rounded-md border border-border bg-background p-3 text-sm">
              {spoken}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}