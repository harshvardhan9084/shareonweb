'use client'

// Exit Interview Prepper — turns selected reasons for leaving and tenure into
// a structured, non-confrontational script, written response template, and
// a list of questions to ask. All generated locally in the browser.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  reasons: ['growth'] as string[],
  tenure: '1-3 years',
  extraNotes: '',
}

const TENURE_OPTIONS = ['Less than 1 year', '1-3 years', '3-5 years', '5+ years']

const REASON_LABELS: Record<string, string> = {
  salary: 'Salary & compensation',
  growth: 'Career growth opportunities',
  management: 'Management style',
  culture: 'Company culture',
  commute: 'Commute & location',
}

const REASON_POSITIVE: Record<string, string> = {
  salary: 'I appreciate the competitive compensation package I received here.',
  growth: 'I am grateful for the learning opportunities and projects I was trusted with.',
  management: 'I valued the mentorship and guidance from my manager.',
  culture: 'I enjoyed the collaborative and supportive team culture.',
  commute: 'I appreciated the flexibility in scheduling around my commute.',
}

const REASON_CONSTRUCTIVE: Record<string, string> = {
  salary: 'I feel my compensation did not keep pace with my contributions and market rates.',
  growth: 'I found limited pathways for advancement or skill development in my role.',
  management: 'I would have benefited from more regular feedback and clearer expectations.',
  culture: 'I think decision-making could be more transparent and inclusive.',
  commute: 'The daily commute became a significant time and energy cost.',
}

const REASON_GOAL: Record<string, string> = {
  salary: 'I am seeking a role where my experience is valued with fair, market-aligned pay.',
  growth: 'I am looking for a position with a clear growth trajectory and new challenges.',
  management: 'I want to work with leaders who provide consistent, actionable feedback.',
  culture: 'I hope to join a team with a strong, open culture where ideas are heard.',
  commute: 'I am prioritizing roles closer to home or with remote options.',
}

const INTERVIEW_QUESTIONS = [
  'What do you see as the biggest opportunity for improvement in the team?',
  'Are there any skills you think I should develop in my next role?',
  'How is the company planning to address the challenges we discussed?',
  'What advice would you give me as I move to my next opportunity?',
  'Is there anything you wish you had known when you joined?',
]

function buildScript(reasons: string[], tenure: string, notes: string): string {
  const selected = reasons.filter((r) => REASON_LABELS[r])
  if (selected.length === 0) return ''

  const positive = selected.map((r) => `- ${REASON_POSITIVE[r]}`).join('\n')
  const constructive = selected.map((r) => `- ${REASON_CONSTRUCTIVE[r]}`).join('\n')
  const goals = selected.map((r) => `- ${REASON_GOAL[r]}`).join('\n')

  return `Exit Interview Script\n\nTenure: ${tenure}\n\nOpening:\nThank you for the opportunity to share my thoughts. I have enjoyed my time here and want to leave on good terms.\n\nPositive Feedback:\n${positive}\n\nConstructive Criticism:\n${constructive}\n\nFuture Goals:\n${goals}\n\nClosing:\nI appreciate the experiences I have had and the relationships I built. I wish the company continued success.\n${notes ? `\nAdditional Notes:\n${notes}\n` : ''}\n\nQuestions to Ask the Interviewer:\n${INTERVIEW_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
}

function buildWrittenResponse(reasons: string[], tenure: string): string {
  const selected = reasons.filter((r) => REASON_LABELS[r])
  if (selected.length === 0) return ''

  const constructive = selected.map((r) => `- ${REASON_CONSTRUCTIVE[r]}`).join('\n')

  return `Dear [Manager's Name],\n\nI am writing to formally confirm my resignation from my position at [Company]. My last day will be [Date].\n\nI am grateful for the ${tenure.toLowerCase()} I have spent here and for the opportunities I had to grow. I have decided to move on for the following reasons:\n\n${constructive}\n\nI am committed to ensuring a smooth transition and am happy to help with handover tasks. Thank you for the support during my time here.\n\nSincerely,\n[Your Name]`
}

export function ExitInterviewPrepperTool() {
  const [settings, set] = useToolSettings('exit-interview-prepper', DEFAULTS)

  const toggleReason = useCallback(
    (reason: string) => {
      const current = settings.reasons
      const next = current.includes(reason)
        ? current.filter((r) => r !== reason)
        : [...current, reason]
      set({ reasons: next })
    },
    [settings.reasons, set],
  )

  const script = useMemo(() => buildScript(settings.reasons, settings.tenure, settings.extraNotes), [settings.reasons, settings.tenure, settings.extraNotes])
  const writtenResponse = useMemo(() => buildWrittenResponse(settings.reasons, settings.tenure), [settings.reasons, settings.tenure])

  const copyScript = useCallback(() => {
    if (!script) {
      toast.error('Select at least one reason to leave.')
      return
    }
    copyWithFeedback(script)
  }, [script])

  const downloadScript = useCallback(() => {
    if (!script) {
      toast.error('Select at least one reason to leave.')
      return
    }
    const blob = new Blob([script], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('exit-interview-script', 'txt'))
  }, [script])

  const copyWritten = useCallback(() => {
    if (!writtenResponse) {
      toast.error('Select at least one reason to leave.')
      return
    }
    copyWithFeedback(writtenResponse)
  }, [writtenResponse])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your reasons and script never leave your device." />

      <div className="space-y-2">
        <Label>What reasons are driving your decision?</Label>
        <div className="grid gap-2">
          {Object.entries(REASON_LABELS).map(([key, label]) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2">
              <Checkbox
                checked={settings.reasons.includes(key)}
                onCheckedChange={() => toggleReason(key)}
                aria-label={label}
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tenure">How long have you been at the company?</Label>
        <Select
          value={settings.tenure}
          onValueChange={(v) => set({ tenure: v })}
        >
          <SelectTrigger id="tenure" className="min-h-11 w-full">
            <SelectValue placeholder="Select tenure" />
          </SelectTrigger>
          <SelectContent>
            {TENURE_OPTIONS.map((opt) => (
              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Additional notes (optional)</Label>
        <Textarea
          id="notes"
          value={settings.extraNotes}
          onChange={(e) => set({ extraNotes: e.target.value })}
          placeholder="Anything else you want to mention?"
          className="min-h-11"
        />
      </div>

      {script && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={copyScript} className="min-h-11">Copy script</Button>
              <Button onClick={downloadScript} variant="outline" className="min-h-11">Download</Button>
            </div>
            <pre className="max-h-96 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed whitespace-pre-wrap">{script}</pre>
          </CardContent>
        </Card>
      )}

      {writtenResponse && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Written response template</h3>
              <Button onClick={copyWritten} variant="outline" size="sm" className="min-h-11">Copy</Button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed whitespace-pre-wrap">{writtenResponse}</pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
