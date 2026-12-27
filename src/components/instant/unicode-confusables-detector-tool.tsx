'use client'

// Unicode Confusables Detector — scans pasted text for visually similar but
// distinct Unicode code points (homoglyphs) that are often used in phishing.
// Runs entirely in the browser: no text ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface ConfusableHit {
  char: string
  index: number
  codePoint: string
  name: string
  confusable: string
}

// A small but practical table of common confusables (homoglyphs).
// Format: [suspiciousChar, confusableVisualPair, unicodeName]
const CONFUSABLES: Array<[string, string, string]> = [
  ['а', 'a', 'CYRILLIC SMALL LETTER A'],
  ['е', 'e', 'CYRILLIC SMALL LETTER IE'],
  ['о', 'o', 'CYRILLIC SMALL LETTER O'],
  ['р', 'p', 'CYRILLIC SMALL LETTER ER'],
  ['с', 'c', 'CYRILLIC SMALL LETTER ES'],
  ['х', 'x', 'CYRILLIC SMALL LETTER HA'],
  ['у', 'y', 'CYRILLIC SMALL LETTER U'],
  ['і', 'i', 'CYRILLIC SMALL LETTER BYELORUSSIAN-UKRAINIAN I'],
  ['ѕ', 's', 'CYRILLIC SMALL LETTER DZE'],
  ['ј', 'j', 'CYRILLIC SMALL LETTER JE'],
  ['Α', 'A', 'GREEK CAPITAL LETTER ALPHA'],
  ['Ε', 'E', 'GREEK CAPITAL LETTER EPSILON'],
  ['Ο', 'O', 'GREEK CAPITAL LETTER OMICRON'],
  ['Ρ', 'P', 'GREEK CAPITAL LETTER RHO'],
  ['Τ', 'T', 'GREEK CAPITAL LETTER TAU'],
  ['Υ', 'Y', 'GREEK CAPITAL LETTER UPSILON'],
  ['Ι', 'I', 'GREEK CAPITAL LETTER IOTA'],
  ['Ⅴ', 'V', 'ROMAN NUMERAL FIVE'],
  ['Ⅹ', 'X', 'ROMAN NUMERAL TEN'],
  ['Ⅼ', 'L', 'ROMAN NUMERAL FIFTY'],
  ['Ⅽ', 'C', 'ROMAN NUMERAL ONE HUNDRED'],
  ['Ⅾ', 'D', 'ROMAN NUMERAL FIVE HUNDRED'],
  ['Ⅿ', 'M', 'ROMAN NUMERAL ONE THOUSAND'],
  ['ǀ', '|', 'LATIN LETTER DENTAL CLICK'],
  ['│', '|', 'BOX DRAWINGS LIGHT VERTICAL'],
  ['ı', 'i', 'LATIN SMALL LETTER DOTLESS I'],
  ['ſ', 'f', 'LATIN SMALL LETTER LONG S'],
  ['ʀ', 'R', 'LATIN LETTER SMALL CAPITAL R'],
  ['ʟ', 'L', 'LATIN LETTER SMALL CAPITAL L'],
  ['ᴀ', 'A', 'LATIN LETTER SMALL CAPITAL A'],
  ['ʙ', 'B', 'LATIN LETTER SMALL CAPITAL B'],
  ['ᴄ', 'C', 'LATIN LETTER SMALL CAPITAL C'],
  ['ᴅ', 'D', 'LATIN LETTER SMALL CAPITAL D'],
  ['ᴇ', 'E', 'LATIN LETTER SMALL CAPITAL E'],
  ['ꜰ', 'F', 'LATIN LETTER SMALL CAPITAL F'],
  ['ɢ', 'G', 'LATIN LETTER SMALL CAPITAL G'],
  ['ʜ', 'H', 'LATIN LETTER SMALL CAPITAL H'],
  ['ɪ', 'I', 'LATIN LETTER SMALL CAPITAL I'],
  ['ᴊ', 'J', 'LATIN LETTER SMALL CAPITAL J'],
  ['ᴋ', 'K', 'LATIN LETTER SMALL CAPITAL K'],
  ['ᴍ', 'M', 'LATIN LETTER SMALL CAPITAL M'],
  ['ɴ', 'N', 'LATIN LETTER SMALL CAPITAL N'],
  ['ᴏ', 'O', 'LATIN LETTER SMALL CAPITAL O'],
  ['ᴘ', 'P', 'LATIN LETTER SMALL CAPITAL P'],
  ['ǫ', 'Q', 'LATIN SMALL LETTER Q WITH HOOK TAIL'],
  ['ꜱ', 'S', 'LATIN LETTER SMALL CAPITAL S'],
  ['ᴛ', 'T', 'LATIN LETTER SMALL CAPITAL T'],
  ['ᴜ', 'U', 'LATIN LETTER SMALL CAPITAL U'],
  ['ᴠ', 'V', 'LATIN LETTER SMALL CAPITAL V'],
  ['ᴡ', 'W', 'LATIN LETTER SMALL CAPITAL W'],
  ['ʏ', 'Y', 'LATIN LETTER SMALL CAPITAL Y'],
  ['ᴢ', 'Z', 'LATIN LETTER SMALL CAPITAL Z']
]

const ASCII_MAP = new Map<string, string>()
for (const [suspicious, confusable] of CONFUSABLES) {
  ASCII_MAP.set(suspicious, confusable)
}

export function UnicodeConfusablesDetectorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('unicode-confusables-detector', DEFAULTS)

  const hits = useMemo(() => {
    const found: ConfusableHit[] = []
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      const entry = CONFUSABLES.find(([s]) => s === ch)
      if (entry) {
        found.push({
          char: ch,
          index: i,
          codePoint: `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`,
          name: entry[2],
          confusable: entry[1],
        })
      }
    }
    return found
  }, [text])

  const normalized = useMemo(() => {
    let out = ''
    for (const ch of text) {
      out += ASCII_MAP.get(ch) ?? ch
    }
    return out
  }, [text])

  const handlePaste = useCallback((pasted: string) => {
    setText(pasted)
    if (!pasted.trim()) {
      toast.error('Pasted text is empty.')
    }
  }, [])

  const handleClear = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="confusables-input">Text to scan</Label>
        <Textarea
          id="confusables-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here…"
          className="min-h-32"
        />
        <div className="flex flex-wrap items-center gap-2">
          <PasteButton target="text to scan" onPaste={handlePaste} />
          <TwoStepClear question="Clear the text?" onErase={handleClear} />
        </div>
      </div>
      {text && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={hits.length > 0 ? 'destructive' : 'default'}>
                {hits.length > 0 ? `${hits.length} suspicious character${hits.length === 1 ? '' : 's'}` : 'No confusables found'}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {hits.length > 0 ? 'Visually similar characters that can be used in phishing.' : 'Clean text — nothing looks spoofed.'}
              </span>
            </div>
            {hits.length > 0 && (
              <>
                <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border border-border p-2">
                  {hits.map((hit, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 rounded-md bg-background px-3 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base">{hit.char}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className="font-mono text-base">{hit.confusable}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-xs text-muted-foreground">{hit.codePoint}</div>
                        <div className="text-xs text-muted-foreground">{hit.name}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="normalized-output">Normalized ASCII-safe version</Label>
                  <Textarea id="normalized-output" readOnly value={normalized} className="min-h-20" />
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={() => copyWithFeedback(normalized)}
                  >
                    Copy normalized text
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}