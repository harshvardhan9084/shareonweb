'use client'

// Interview Prep Sheet — Organize STAR stories, interviewer questions, and company
// notes into a single prep sheet. Everything stays on-device in this tab.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface StarStory {
  situation: string
  task: string
  action: string
  result: string
}

function emptyStar(): StarStory {
  return { situation: '', task: '', action: '', result: '' }
}

export function InterviewPrepTool() {
  const [stars, setStars] = useState<StarStory[]>([emptyStar()])
  const [questions, setQuestions] = useState<string[]>([''])
  const [companyNotes, setCompanyNotes] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('interview-prep', { title: 'My Interview Prep' })

  const updateStar = useCallback((i: number, field: keyof StarStory, value: string) => {
    setStars((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)))
  }, [])

  const addStar = useCallback(() => setStars((prev) => [...prev, emptyStar()]), [])
  const removeStar = useCallback((i: number) => {
    setStars((prev) => {
      if (prev.length === 1) return prev
      return prev.filter((_, idx) => idx !== i)
    })
  }, [])

  const updateQuestion = useCallback((i: number, value: string) => {
    setQuestions((prev) => prev.map((q, idx) => (idx === i ? value : q)))
  }, [])

  const addQuestion = useCallback(() => setQuestions((prev) => [...prev, '']), [])
  const removeQuestion = useCallback((i: number) => {
    setQuestions((prev) => {
      if (prev.length === 1) return prev
      return prev.filter((_, idx) => idx !== i)
    })
  }, [])

  const buildSheet = useCallback((): string => {
    const lines: string[] = []
    lines.push(settings.title || 'My Interview Prep')
    lines.push('='.repeat(40))
    lines.push('')

    lines.push('STAR STORIES')
    lines.push('-'.repeat(40))
    stars.forEach((s, i) => {
      if (!s.situation && !s.task && !s.action && !s.result) return
      lines.push(`Story ${i + 1}:`)
      if (s.situation) lines.push(`  Situation: ${s.situation}`)
      if (s.task) lines.push(`  Task: ${s.task}`)
      if (s.action) lines.push(`  Action: ${s.action}`)
      if (s.result) lines.push(`  Result: ${s.result}`)
      lines.push('')
    })

    lines.push('QUESTIONS TO ASK')
    lines.push('-'.repeat(40))
    const filledQuestions = questions.filter((q) => q.trim())
    if (filledQuestions.length === 0) {
      lines.push('(none added)')
    } else {
      filledQuestions.forEach((q, i) => lines.push(`${i + 1}. ${q}`))
    }
    lines.push('')

    lines.push('COMPANY NOTES')
    lines.push('-'.repeat(40))
    lines.push(companyNotes.trim() || '(no notes yet)')

    return lines.join('\n')
  }, [stars, questions, companyNotes, settings.title])

  const copySheet = useCallback(() => {
    const sheet = buildSheet()
    if (!sheet.trim()) {
      toast.error('Add some content first.')
      return
    }
    copyWithFeedback(sheet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [buildSheet])

  const downloadSheet = useCallback(() => {
    const sheet = buildSheet()
    if (!sheet.trim()) {
      toast.error('Add some content first.')
      return
    }
    const blob = new Blob([sheet], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`${settings.title || 'interview-prep'}.txt`))
  }, [buildSheet, settings.title])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything you type stays in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="sheet-title">Sheet Title</Label>
        <Input
          id="sheet-title"
          value={settings.title}
          onChange={(e) => setSettings({ title: e.target.value })}
          className="min-h-11"
          placeholder="My Interview Prep"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">STAR Stories</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addStar}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
        {stars.map((star, i) => (
          <div key={i} className="space-y-2 rounded-md border p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Story {i + 1}</span>
              {stars.length > 1 && (
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeStar(i)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
            {(['situation', 'task', 'action', 'result'] as const).map((field) => (
              <div key={field} className="space-y-1">
                <Label htmlFor={`star-${i}-${field}`} className="text-xs capitalize">{field}</Label>
                <Input
                  id={`star-${i}-${field}`}
                  value={star[field]}
                  onChange={(e) => updateStar(i, field, e.target.value)}
                  className="min-h-11"
                  placeholder={`Enter ${field}...`}
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Questions to Ask</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addQuestion}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
        {questions.map((q, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              id={`question-${i}`}
              value={q}
              onChange={(e) => updateQuestion(i, e.target.value)}
              className="min-h-11 flex-1"
              placeholder="e.g. What does success look like in this role?"
            />
            {questions.length > 1 && (
              <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => removeQuestion(i)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="company-notes">Company Notes</Label>
        <Textarea
          id="company-notes"
          value={companyNotes}
          onChange={(e) => setCompanyNotes(e.target.value)}
          className="min-h-32"
          placeholder="Key facts about the company, role, or interviewer..."
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copySheet} className="min-h-11 flex-1">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied!' : 'Copy Sheet'}
        </Button>
        <Button variant="outline" onClick={downloadSheet} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}