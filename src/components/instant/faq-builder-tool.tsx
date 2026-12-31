'use client'

// FAQ Builder — compose FAQ sections with consistent formatting, fully on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

type FaqPair = { question: string; answer: string }

const DEFAULTS = {}

export function FaqBuilderTool() {
  const [pairs, setPairs] = useState<FaqPair[]>([])
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [draftQuestion, setDraftQuestion] = useState('')
  const [draftAnswer, setDraftAnswer] = useState('')

  const addPair = useCallback(() => {
    if (!question.trim() || !answer.trim()) {
      toast.error('Fill in both a question and an answer.')
      return
    }
    setPairs((prev) => [...prev, { question: question.trim(), answer: answer.trim() }])
    setQuestion('')
    setAnswer('')
    setDraftQuestion('')
    setDraftAnswer('')
    toast.success('Pair added.')
  }, [question, answer])

  const removePair = useCallback((index: number) => {
    setPairs((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const clearAll = useCallback(() => {
    setPairs([])
    toast.success('All pairs cleared.')
  }, [])

  const buildText = useCallback(() => {
    return pairs
      .map((p, i) => `Q${i + 1}: ${p.question}\nA: ${p.answer}`)
      .join('\n\n')
  }, [pairs])

  const copyAll = useCallback(async () => {
    const text = buildText()
    if (!text) {
      toast.error('Add at least one pair first.')
      return
    }
    const ok = await copyWithFeedback(text)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [buildText])

  const download = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Add at least one pair first.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'faq-section.txt')
  }, [buildText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="faq-question">Question</Label>
        <Input
          id="faq-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. How do I reset my password?"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="faq-answer">Answer</Label>
        <Textarea
          id="faq-answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type the answer here..."
          rows={3}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button onClick={addPair} className="min-h-11 flex-1 sm:flex-none">
          <Plus className="mr-2 h-4 w-4" />
          Add pair
        </Button>
        <TwoStepClear
          question="Clear all FAQ pairs?"
          onErase={() => {
            setPairs([])
            setQuestion('')
            setAnswer('')
            setDraftQuestion('')
            setDraftAnswer('')
            toast.success('All pairs cleared.')
          }}
        />
      </div>

      {pairs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Preview</h3>
          <div className="space-y-4 rounded-lg border border-border p-4">
            {pairs.map((p, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold">Q{i + 1}: {p.question}</h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 h-8 w-8 p-0"
                    onClick={() => removePair(i)}
                    aria-label={`Remove pair ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">{p.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={copyAll} className="min-h-11 flex-1" disabled={pairs.length === 0}>
          Copy all
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1" disabled={pairs.length === 0}>
          Download .txt
        </Button>
      </div>
    </div>
  )
}