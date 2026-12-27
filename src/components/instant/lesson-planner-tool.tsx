'use client'

// Lesson Planner — builds a suggested lesson structure from a topic, duration,
// and student count, with adjustable time segments and copy/download output.
// All logic runs in the browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  topic: '',
  duration: 60,
  students: 25,
  intro: 10,
  instruction: 25,
  activity: 20,
  assessment: 5,
}

export function LessonPlannerTool() {
  const [settings, set] = useToolSettings('lesson-planner', DEFAULTS)
  const [topic, setTopic] = useState('')

  const segments = useMemo(
    () => [
      { key: 'intro', label: 'Introduction', minutes: settings.intro },
      { key: 'instruction', label: 'Instruction', minutes: settings.instruction },
      { key: 'activity', label: 'Activity', minutes: settings.activity },
      { key: 'assessment', label: 'Assessment', minutes: settings.assessment },
    ],
    [settings.intro, settings.instruction, settings.activity, settings.assessment]
  )

  const total = segments.reduce((sum, s) => sum + s.minutes, 0)
  const mismatch = total !== settings.duration

  const updateSegment = useCallback(
    (key: string, value: number) => {
      set({ [key]: value })
    },
    [set]
  )

  const buildPlan = useCallback(() => {
    const name = topic.trim() || 'Untitled Lesson'
    const lines = [
      `# Lesson Plan: ${name}`,
      '',
      `- **Class duration:** ${settings.duration} minutes`,
      `- **Students:** ${settings.students}`,
      `- **Total planned time:** ${total} minutes`,
      ...(mismatch ? [`- **Warning:** planned time does not match class duration`] : []),
      '',
      '## Timeline',
      '',
      ...segments.map(
        (s) =>
          `### ${s.label} — ${s.minutes} min\n\nSuggested focus: ${s.label.toLowerCase()} phase for ${s.minutes} minutes.`
      ),
    ]
    return lines.join('\n')
  }, [topic, settings.duration, settings.students, total, mismatch, segments])

  const handleCopy = useCallback(() => {
    if (!topic.trim()) {
      toast.error('Enter a topic first.')
      return
    }
    void copyWithFeedback(buildPlan())
  }, [topic, buildPlan])

  const handleDownload = useCallback(() => {
    if (!topic.trim()) {
      toast.error('Enter a topic first.')
      return
    }
    const blob = new Blob([buildPlan()], { type: 'text/markdown' })
    downloadBlob(blob, safeFilename(`${topic.trim()} lesson plan`, 'lesson-plan') + '.md')
  }, [topic, buildPlan])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your lesson plan never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="topic">Topic</Label>
        <Input
          id="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. Photosynthesis"
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="duration">Class duration (minutes): {settings.duration}</Label>
          <Slider
            id="duration"
            value={[settings.duration]}
            min={15}
            max={180}
            step={5}
            onValueChange={(v) => set({ duration: v[0] })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="students">Number of students: {settings.students}</Label>
          <Slider
            id="students"
            value={[settings.students]}
            min={1}
            max={60}
            step={1}
            onValueChange={(v) => set({ students: v[0] })}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-md border p-4">
        <h3 className="text-sm font-medium">Time Allocation</h3>
        {segments.map((s) => (
          <div key={s.key} className="space-y-1">
            <div className="flex items-center justify-between">
              <Label htmlFor={`segment-${s.key}`} className="text-sm">
                {s.label}
              </Label>
              <span className="text-sm text-muted-foreground">{s.minutes} min</span>
            </div>
            <Slider
              id={`segment-${s.key}`}
              value={[s.minutes]}
              min={0}
              max={settings.duration}
              step={1}
              onValueChange={(v) => updateSegment(s.key, v[0])}
            />
          </div>
        ))}
        <div className="pt-2 text-sm">
          <span className="font-medium">Total:</span> {total} / {settings.duration} minutes
          {mismatch && (
            <span className="ml-2 text-destructive">⚠ Doesn&apos;t match class duration</span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">Copy Plan</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          Download Markdown
        </Button>
      </div>
    </div>
  )
}
