'use client'

// Freelance Interview Prep — generates client interview questions with blank answer
// fields, auto-saves answers to localStorage, and offers a reveal mode for practice.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  reveal: false,
  answers: {} as Record<string, string>,
  note: '',
}

const QUESTIONS = [
  { id: 'exp1', cat: 'Experience', q: 'Tell me about a project similar to this one.' },
  { id: 'exp2', cat: 'Experience', q: 'What was your biggest challenge on a recent client project?' },
  { id: 'exp3', cat: 'Experience', q: 'How do you handle scope creep?' },
  { id: 'proc1', cat: 'Process', q: 'Walk me through your typical workflow from kickoff to delivery.' },
  { id: 'proc2', cat: 'Process', q: 'How do you handle feedback and revisions?' },
  { id: 'proc3', cat: 'Process', q: 'What tools do you use for communication and project management?' },
  { id: 'price1', cat: 'Pricing', q: 'How do you price your work — fixed fee, hourly, or value-based?' },
  { id: 'price2', cat: 'Pricing', q: 'What are your payment terms and milestones?' },
  { id: 'price3', cat: 'Pricing', q: 'Are there any extra costs I should know about?' },
  { id: 'avail1', cat: 'Availability', q: 'When can you start, and what is your current workload?' },
  { id: 'avail2', cat: 'Availability', q: 'How many hours per week can you dedicate to this project?' },
  { id: 'avail3', cat: 'Availability', q: 'How do you handle time zone differences?' },
  { id: 'log1', cat: 'Logistics', q: 'How do you deliver files and what formats do you provide?' },
  { id: 'log2', cat: 'Logistics', q: 'Who owns the intellectual property at the end of the project?' },
  { id: 'log3', cat: 'Logistics', q: 'Do you sign NDAs or other contracts?' },
]

export function FreelanceInterviewQuestionPrepperTool() {
  const [settings, set] = useToolSettings('freelance-interview-question-prepper', DEFAULTS)

  const setAnswer = useCallback((id: string, value: string) => {
    set({ answers: { ...settings.answers, [id]: value } })
  }, [settings.answers, set])

  const copyPrompts = useCallback(() => {
    const text = QUESTIONS.map((item) => item.q).join('\n')
    copyWithFeedback(text)
  }, [])

  const copyAll = useCallback(() => {
    const text = QUESTIONS.map((item) => {
      const answer = settings.answers[item.id] || ''
      return `${item.q}\n${answer}`
    }).join('\n\n')
    copyWithFeedback(text)
  }, [settings.answers])

  const resetAnswers = useCallback(() => {
    set({ answers: {}, note: '' })
    toast.success('All answers cleared.')
  }, [set])

  const handleErase = useCallback(() => {
    resetAnswers()
  }, [resetAnswers])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your answers are saved only in this browser. Nothing is uploaded." />

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="reveal-toggle"
            checked={settings.reveal}
            onCheckedChange={(v) => set({ reveal: v })}
          />
          <Label htmlFor="reveal-toggle" className="text-sm">Reveal answers</Label>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyPrompts}>
            Copy prompts
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>
            Copy Q&A
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {QUESTIONS.map((item) => (
          <div key={item.id} className="rounded-md border border-border p-3 space-y-2">
            <Label htmlFor={item.id} className="text-sm font-medium">
              <span className="text-xs text-muted-foreground uppercase tracking-wide mr-2">{item.cat}</span>
              {item.q}
            </Label>
            <Textarea
              id={item.id}
              value={settings.answers[item.id] || ''}
              onChange={(e) => setAnswer(item.id, e.target.value)}
              placeholder="Type your answer..."
              className="min-h-11"
              disabled={settings.reveal}
            />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="followup-note">Follow-up questions to ask the client</Label>
        <Textarea
          id="followup-note"
          value={settings.note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder="e.g. What does success look like for this project?"
          className="min-h-11"
        />
      </div>

      <TwoStepClear
        question="Clear all answers?"
        onErase={handleErase}
        confirmLabel="Clear"
        keepLabel="Keep"
      />
    </div>
  )
}
