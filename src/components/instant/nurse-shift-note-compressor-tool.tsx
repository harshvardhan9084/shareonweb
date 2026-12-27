'use client'

// Shift Note Compressor — splits a nursing shift note into sentences, labels
// each into SBAR categories using heuristics, and shows a concise summary.
// All processing happens on this device via plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { keepOriginal: false }

interface SBARSection {
  title: string
  sentences: string[]
}

function labelSentence(s: string): 'S' | 'B' | 'A' | 'R' {
  const lower = s.toLowerCase()
  const backgroundPatterns = ['history of', 'hx', 'past medical', 'pmh', 'admitted', 'diagnosis', 'medications', 'allergies', 'previously', 'on admission', 'recently']
  const assessmentPatterns = ['vitals', 'bp', 'heart rate', 'hr ', 'temp', 'o2', 'oxygen', 'assessment', 'exam', 'lungs', 'heart sounds', 'neuro', 'pain level', 'wound', 'skin', 'lab', 'labs', 'urine', 'output', 'status']
  const recommendationPatterns = ['recommend', 'plan', 'next', 'follow up', 'follow-up', 'notify', 'call', 'recheck', 'monitor', 'consider', 'order', 'notify']
  if (recommendationPatterns.some((p) => lower.includes(p))) return 'R'
  if (assessmentPatterns.some((p) => lower.includes(p))) return 'A'
  if (backgroundPatterns.some((p) => lower.includes(p))) return 'B'
  return 'S'
}

function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  const parts = cleaned.split(/(?<=[.!?])\s+/)
  return parts.map((p) => p.trim()).filter(Boolean)
}

function highlightNumbers(s: string): string {
  return s.replace(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|L|units|bpm|mmHg|°F|°C|hrs|hr|min|times?|x)?)/g, (m) => `<mark class="rounded bg-yellow-200 px-0.5">${m}</mark>`)
}

function wordCount(s: string): number {
  return s.split(/\s+/).filter(Boolean).length
}

export function NurseShiftNoteCompressorTool() {
  const [note, setNote] = useState('')
  const [sections, setSections] = useState<SBARSection[] | null>(null)
  const [warning, setWarning] = useState('')
  const [settings, set] = useToolSettings('nurse-shift-note-compressor', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = note.trim()
    if (!trimmed) {
      toast.error('Paste or type a shift note first.')
      return
    }
    const sentences = splitIntoSentences(trimmed)
    const totalWords = wordCount(trimmed)
    if (totalWords < 10) {
      setSections(null)
      setWarning('Note is under 10 words — returned unchanged.')
      return
    }
    setWarning('')
    const grouped: Record<string, string[]> = { S: [], B: [], A: [], R: [] }
    for (const s of sentences) {
      const label = labelSentence(s)
      grouped[label].push(s)
    }
    const order: Array<{ key: string; title: string }> = [
      { key: 'S', title: 'Situation' },
      { key: 'B', title: 'Background' },
      { key: 'A', title: 'Assessment' },
      { key: 'R', title: 'Recommendation' },
    ]
    const result = order
      .map((o) => ({ title: o.title, sentences: grouped[o.key] }))
      .filter((sec) => sec.sentences.length > 0)
    setSections(result)
  }, [note])

  const copySummary = useCallback(() => {
    if (!sections) return
    const text = sections
      .map((sec) => `${sec.title}: ${sec.sentences.join(' ')}`)
      .join('\n\n')
    copyWithFeedback(text)
  }, [sections])

  const clearAll = useCallback(() => {
    setNote('')
    setSections(null)
    setWarning('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your note is processed in this tab. Nothing is ever sent to a server." />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="note-input">Shift note</Label>
          <TwoStepClear
            question="Clear the note?"
            onErase={clearAll}
          />
        </div>
        <Textarea
          id="note-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Patient is a 72yo male admitted for pneumonia. Vitals: BP 128/80, HR 88, temp 99.2°F, O2 95% on 2L. Lungs with crackles at bases. Recommend continue antibiotics and recheck labs in morning."
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Compress note</Button>
        <Button
          variant="outline"
          onClick={copySummary}
          disabled={!sections}
          className="min-h-11 flex-1 sm:flex-none"
        >
          Copy summary
        </Button>
      </div>
      {warning && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          {warning}
        </div>
      )}
      {sections && (
        <div className="space-y-3">
          {sections.map((sec) => (
            <Card key={sec.title}>
              <CardContent className="pt-4">
                <div className="mb-2 flex items-center gap-2">
                  <Badge variant="secondary">{sec.title}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {sec.sentences.length} sentence{sec.sentences.length !== 1 ? 's' : ''} · {wordCount(sec.sentences.join(' '))} words
                  </span>
                </div>
                <p
                  className="text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: highlightNumbers(sec.sentences.join(' ')) }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {!settings.keepOriginal && sections && (
        <p className="text-xs text-muted-foreground">
          Original note is not retained. Copy the summary above for handoff.
        </p>
      )}
    </div>
  )
}