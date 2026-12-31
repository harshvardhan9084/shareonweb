'use client'

// Interview Prep Sheet — organize STAR stories, questions, and company notes
// into a single prep sheet. Everything stays in this browser tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { Plus, Trash2, Download, Copy } from 'lucide-react'

interface StarStory {
  id: number
  situation: string
  task: string
  action: string
  result: string
}

interface QuestionItem {
  id: number
  text: string
}

const DEFAULTS = {
  starStories: [] as StarStory[],
  questions: [] as QuestionItem[],
  companyNotes: ''
}

export function InterviewPrepTool() {
  const [settings, set] = useToolSettings('interview-prep', DEFAULTS)
  const [starTitle, setStarTitle] = useState('')
  const [situation, setSituation] = useState('')
  const [task, setTask] = useState('')
  const [action, setAction] = useState('')
  const [result, setResult] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [preview, setPreview] = useState('')

  const addStarStory = useCallback(() => {
    if (!situation.trim() || !task.trim() || !action.trim() || !result.trim()) {
      toast.error('Fill in all four STAR fields first.')
      return
    }
    const story: StarStory = {
      id: Date.now(),
      situation: situation.trim(),
      task: task.trim(),
      action: action.trim(),
      result: result.trim()
    }
    set({ starStories: [...settings.starStories, story] })
    setSituation('')
    setTask('')
    setAction('')
    setResult('')
    toast.success('STAR story added.')
  }, [situation, task, action, result, settings.starStories, set])

  const removeStarStory = useCallback((id: number) => {
    set({ starStories: settings.starStories.filter(s => s.id !== id) })
  }, [settings.starStories, set])

  const addQuestion = useCallback(() => {
    if (!questionText.trim()) {
      toast.error('Type a question first.')
      return
    }
    const q: QuestionItem = { id: Date.now(), text: questionText.trim() }
    set({ questions: [...settings.questions, q] })
    setQuestionText('')
    toast.success('Question added.')
  }, [questionText, settings.questions, set])

  const removeQuestion = useCallback((id: number) => {
    set({ questions: settings.questions.filter(q => q.id !== id) })
  }, [settings.questions, set])

  const generatePreview = useCallback(() => {
    let text = 'INTERVIEW PREP SHEET\n\n'
    text += '=== STAR STORIES ===\n'
    if (settings.starStories.length === 0) {
      text += '(none added)\n'
    } else {
      settings.starStories.forEach((s, i) => {
        text += `\nStory ${i + 1}:\n`
        text += `Situation: ${s.situation}\n`
        text += `Task: ${s.task}\n`
        text += `Action: ${s.action}\n`
        text += `Result: ${s.result}\n`
      })
    }
    text += '\n=== QUESTIONS TO ASK ===\n'
    if (settings.questions.length === 0) {
      text += '(none added)\n'
    } else {
      settings.questions.forEach((q, i) => {
        text += `${i + 1}. ${q.text}\n`
      })
    }
    text += '\n=== COMPANY NOTES ===\n'
    text += settings.companyNotes.trim() || '(none added)'
    return text
  }, [settings])

  const runPreview = useCallback(() => {
    const text = generatePreview()
    setPreview(text)
    if (!settings.starStories.length && !settings.questions.length && !settings.companyNotes.trim()) {
      toast.error('Add at least one item to create a sheet.')
    }
  }, [generatePreview, settings])

  const copySheet = useCallback(() => {
    if (!preview) {
      toast.error('Generate the preview first.')
      return
    }
    copyWithFeedback(preview)
  }, [preview])

  const downloadSheet = useCallback(() => {
    if (!preview) {
      toast.error('Generate the preview first.')
      return
    }
    const blob = new Blob([preview], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'interview-prep-sheet.txt')
  }, [preview])

  const clearAll = useCallback(() => {
    set({ starStories: [], questions: [], companyNotes: '' })
    setPreview('')
    toast.success('All cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays on this device — your stories, questions, and notes never leave this tab." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Badge>STAR</Badge> Story
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="situation">Situation</Label>
            <Textarea id="situation" value={situation} onChange={(e) => setSituation(e.target.value)} placeholder="Describe the context..." className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task">Task</Label>
            <Textarea id="task" value={task} onChange={(e) => setTask(e.target.value)} placeholder="What was your responsibility?" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="action">Action</Label>
            <Textarea id="action" value={action} onChange={(e) => setAction(e.target.value)} placeholder="What steps did you take?" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="result">Result</Label>
            <Textarea id="result" value={result} onChange={(e) => setResult(e.target.value)} placeholder="What was the outcome?" className="min-h-11" />
          </div>
          <Button onClick={addStarStory} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add Story
          </Button>
          {settings.starStories.length > 0 && (
            <div className="space-y-2">
              <Separator />
              {settings.starStories.map((s, i) => (
                <div key={s.id} className="flex items-start gap-2 rounded-md border p-3">
                  <div className="flex-1 text-sm">
                    <span className="font-medium">Story {i + 1}:</span> {s.situation} — {s.task} — {s.action} — {s.result}
                  </div>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeStarStory(s.id)} aria-label={`Remove story ${i + 1}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Questions to Ask</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="question">Question</Label>
            <Input id="question" value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="What do you want to ask?" className="min-h-11" />
          </div>
          <Button onClick={addQuestion} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add Question
          </Button>
          {settings.questions.length > 0 && (
            <div className="space-y-2">
              <Separator />
              {settings.questions.map((q, i) => (
                <div key={q.id} className="flex items-center gap-2 rounded-md border p-3">
                  <span className="flex-1 text-sm">{i + 1}. {q.text}</span>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeQuestion(q.id)} aria-label={`Remove question ${i + 1}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="company-notes">Research and key facts</Label>
            <Textarea id="company-notes" value={settings.companyNotes} onChange={(e) => set({ companyNotes: e.target.value })} placeholder="Products, culture, recent news..." className="min-h-32" />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={runPreview} className="min-h-11 flex-1">Generate Sheet</Button>
        <Button variant="outline" onClick={copySheet} className="min-h-11 flex-1" disabled={!preview}>
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={downloadSheet} className="min-h-11 flex-1" disabled={!preview}>
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>

      {preview && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap break-words rounded-md border bg-background p-4 text-sm">{preview}</pre>
          </CardContent>
        </Card>
      )}

      <TwoStepClear
        question="Clear all stories, questions, and notes?"
        onErase={clearAll}
        confirmLabel="Clear all"
        keepLabel="Keep"
      />
    </div>
  )
}