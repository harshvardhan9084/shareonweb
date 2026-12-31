'use client'

// Invisible Character Reveal — uncovers zero-width and control characters
// hiding in text that break lookups and matching. All scanning happens in
// this browser tab; nothing is transmitted anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { live: true }

interface HiddenChar {
  char: string
  codePoint: number
  name: string
  category: string
  index: number
}

function charName(codePoint: number): string {
  const range: Array<[number, number, string]> = [
    [0x00, 0x1f, 'Control'],
    [0x7f, 0x9f, 'Control'],
    [0x200b, 0x200b, 'Zero Width Space'],
    [0x200c, 0x200c, 'Zero Width Non-Joiner'],
    [0x200d, 0x200d, 'Zero Width Joiner'],
    [0x200e, 0x200e, 'Left-To-Right Mark'],
    [0x200f, 0x200f, 'Right-To-Left Mark'],
    [0x202a, 0x202a, 'Left-To-Right Embedding'],
    [0x202b, 0x202b, 'Right-To-Left Embedding'],
    [0x202c, 0x202c, 'Pop Directional Formatting'],
    [0x202d, 0x202d, 'Left-To-Right Override'],
    [0x202e, 0x202e, 'Right-To-Left Override'],
    [0x2060, 0x2060, 'Word Joiner'],
    [0x2061, 0x2061, 'Function Application'],
    [0x2062, 0x2062, 'Invisible Times'],
    [0x2063, 0x2063, 'Invisible Separator'],
    [0x2064, 0x2064, 'Invisible Plus'],
    [0xfeff, 0xfeff, 'Zero Width No-Break Space'],
    [0x00ad, 0x00ad, 'Soft Hyphen'],
    [0x061c, 0x061c, 'Arabic Letter Mark'],
    [0x180e, 0x180e, 'Mongolian Vowel Separator'],
    [0x202f, 0x202f, 'Narrow No-Break Space'],
    [0x205f, 0x205f, 'Medium Mathematical Space'],
    [0x3000, 0x3000, 'Ideographic Space'],
    [0x1680, 0x1680, 'Ogham Space Mark'],
    [0x2000, 0x200a, 'Space Variant'],
    [0x2007, 0x2007, 'Figure Space'],
    [0x2008, 0x2008, 'Punctuation Space'],
    [0x2009, 0x2009, 'Thin Space'],
    [0x200a, 0x200a, 'Hair Space'],
    [0x2028, 0x2028, 'Line Separator'],
    [0x2029, 0x2029, 'Paragraph Separator'],
    [0x00a0, 0x00a0, 'No-Break Space']
  ]
  for (const [start, end, name] of range) {
    if (codePoint >= start && codePoint <= end) return name
  }
  return 'Invisible'
}

function isHidden(codePoint: number): boolean {
  return (
    (codePoint >= 0x00 && codePoint <= 0x1f) ||
    (codePoint >= 0x7f && codePoint <= 0x9f) ||
    (codePoint >= 0x00a0 && codePoint <= 0x00ad) ||
    (codePoint >= 0x061c && codePoint <= 0x061c) ||
    (codePoint >= 0x1680 && codePoint <= 0x1680) ||
    (codePoint >= 0x180e && codePoint <= 0x180e) ||
    (codePoint >= 0x2000 && codePoint <= 0x2064) ||
    (codePoint >= 0x2028 && codePoint <= 0x202f) ||
    (codePoint >= 0x205f && codePoint <= 0x205f) ||
    (codePoint >= 0x3000 && codePoint <= 0x3000) ||
    (codePoint >= 0xfeff && codePoint <= 0xfeff)
  )
}

function escapeChar(char: string): string {
  return [...char].map((c) => `\\u{${c.codePointAt(0)!.toString(16).padStart(4, '0')}}`).join('')
}

function scanText(text: string): HiddenChar[] {
  const found: HiddenChar[] = []
  const chars = [...text]
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]
    const codePoint = char.codePointAt(0)!
    if (isHidden(codePoint)) {
      found.push({
        char,
        codePoint,
        name: charName(codePoint),
        category: codePoint <= 0x9f ? 'control' : 'format',
        index: i
      })
    }
  }
  return found
}

export function InvisibleCharsRevealTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('invisible-chars-reveal', DEFAULTS)

  const hidden = useMemo(() => scanText(text), [text])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      return
    }
    set({ live: true })
    if (hidden.length === 0) {
      toast.success('No invisible characters found.')
    } else {
      toast.success(`Found ${hidden.length} hidden character${hidden.length === 1 ? '' : 's'}.`)
    }
  }, [text, hidden.length, set])

  const copyEscaped = useCallback(() => {
    if (!text) {
      toast.error('Nothing to copy.')
      return
    }
    const escaped = [...text].map((c) => (isHidden(c.codePointAt(0)!) ? escapeChar(c) : c)).join('')
    copyWithFeedback(escaped)
  }, [text])

  const downloadReport = useCallback(() => {
    if (hidden.length === 0) {
      toast.error('No hidden characters to report.')
      return
    }
    const lines = hidden.map(
      (h) => `Index ${h.index}: U+${h.codePoint.toString(16).padStart(4, '0')} — ${h.name} (${h.category})`
    )
    const report = `Invisible Character Report\n${'='.repeat(40)}\n${lines.join('\n')}\n`
    downloadBlob(new Blob([report], { type: 'text/plain' }), 'invisible-chars-report.txt')
  }, [hidden])

  const clear = useCallback(() => {
    setText('')
    set({ live: true })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="invisible-input">Your text</Label>
        <Textarea
          id="invisible-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text that might contain hidden characters…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Scan</Button>
        <Button variant="outline" onClick={copyEscaped} className="min-h-11">Copy Escaped</Button>
        <Button variant="outline" onClick={downloadReport} disabled={hidden.length === 0} className="min-h-11">
          Download Report
        </Button>
        <TwoStepClear
          question="Clear the text?"
          onErase={clear}
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium">Hidden characters</h2>
          <Badge variant="secondary">{hidden.length} found</Badge>
        </div>

        {hidden.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {text ? 'No invisible characters detected in this text.' : 'Paste text above to scan for hidden characters.'}
          </p>
        ) : (
          <div className="space-y-2">
            {hidden.map((h, i) => (
              <Card key={i}>
                <CardContent className="p-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span className="font-mono text-xs text-muted-foreground">#{h.index}</span>
                    <span className="font-mono">U+{h.codePoint.toString(16).padStart(4, '0')}</span>
                    <span className="font-medium">{h.name}</span>
                    <Badge variant="outline" className="text-xs">{h.category}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{escapeChar(h.char)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}