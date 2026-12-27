'use client'

// Paragraph Snippet Summarizer — extracts first sentences and key phrases
// from a pasted passage to build a compact reading snippet. All processing
// happens in this tab via plain browser APIs; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { bullets: true }

export function ParagraphSnippetSummarizerTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('paragraph-snippet-summarizer', DEFAULTS)

  const extractKeyPhrases = useCallback((paragraph: string): string[] => {
    const tokens = paragraph.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*\b/g) ?? []
    const emphasized = paragraph.match(/(?:\*\*|__)(.*?)(?:\*\*|__)/g) ?? []
    const phrases = new Set<string>()
    tokens.forEach((t) => {
      if (t.length > 1) phrases.add(t)
    })
    emphasized.forEach((e) => {
      const clean = e.replace(/\*\*|__/g, '').trim()
      if (clean.length > 1) phrases.add(clean)
    })
    return Array.from(phrases).slice(0, 5)
  }, [])

  const summarize = useCallback((text: string): { lines: string[]; reduced: number } => {
    const paragraphs = text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)

    if (paragraphs.length === 0) {
      return { lines: [], reduced: 0 }
    }

    const originalWords = text.trim().split(/\s+/).length
    const lines: string[] = []

    paragraphs.forEach((p, i) => {
      const clean = p.replace(/(?:\*\*|__)(.*?)(?:\*\*|__)/g, '$1')
      const firstSentence = clean.split(/(?<=\.)\s+|(?<=\!)\s+|(?<=\?)\s+/)[0]?.trim() ?? ''
      const phrases = extractKeyPhrases(p)
      const label = settings.bullets ? `• P${i + 1}:` : `P${i + 1}:`
      if (firstSentence) {
        lines.push(`${label} ${firstSentence}`)
      }
      if (phrases.length > 0) {
        lines.push(`  Key phrases: ${phrases.join(', ')}`)
      }
    })

    const summaryWords = lines.join(' ').split(/\s+/).filter(Boolean).length
    const reduced = originalWords > 0 ? Math.round(((originalWords - summaryWords) / originalWords) * 100) : 0
    return { lines, reduced }
  }, [extractKeyPhrases, settings.bullets])

  const result = useMemo(() => summarize(value), [value, summarize])
  const output = result.lines.join('\n')

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Paste a passage first.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="passage">Your text passage</Label>
        <Textarea
          id="passage"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste a long passage here…"
          className="min-h-40 min-h-11"
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="bullets"
            checked={settings.bullets}
            onCheckedChange={(checked) => set({ bullets: checked })}
          />
          <Label htmlFor="bullets" className="text-sm">Bullet lists</Label>
        </div>
        <TwoStepClear
          question="Clear the text?"
          onErase={() => { setValue(''); toast.success('Cleared.') }}
        />
      </div>

      {value.trim() && (
        <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
          Word count reduced by <span className="font-semibold text-foreground">{result.reduced}%</span>
        </div>
      )}

      {output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-medium">Snippet</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
          </div>
          <pre className={cn('whitespace-pre-wrap rounded-md border bg-background p-3 text-sm')}>
            {output}
          </pre>
        </div>
      )}
    </div>
  )
}