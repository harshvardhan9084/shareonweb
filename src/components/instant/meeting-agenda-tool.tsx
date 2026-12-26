'use client'

// Meeting Agenda Builder — creates a timeboxed agenda with owners and pre-reads.
// All data stays on this device; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Topic = {
  id: number
  title: string
  minutes: number
  owner: string
  preread: string
}

export function MeetingAgendaTool() {
  const [settings, setSettings] = useToolSettings('meeting-agenda', {
    meetingTitle: 'Weekly Team Sync',
    topics: [
      { id: 1, title: 'Project updates', minutes: 10, owner: 'Team', preread: '' },
      { id: 2, title: 'Blockers discussion', minutes: 10, owner: 'All', preread: '' },
      { id: 3, title: 'Next steps', minutes: 10, owner: 'Lead', preread: '' },
    ],
  })

  const [meetingTitle, setMeetingTitle] = useState(settings.meetingTitle)
  const [topics, setTopics] = useState<Topic[]>(settings.topics)
  const [copied, setCopied] = useState(false)

  const totalMinutes = topics.reduce((sum, t) => sum + (Number.isFinite(t.minutes) ? t.minutes : 0), 0)
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  const totalLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`

  const updateTopic = useCallback((id: number, field: keyof Topic, value: string | number) => {
    setTopics(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t))
  }, [])

  const addTopic = useCallback(() => {
    setTopics(prev => [...prev, { id: Date.now(), title: '', minutes: 5, owner: '', preread: '' }])
  }, [])

  const removeTopic = useCallback((id: number) => {
    setTopics(prev => prev.filter(t => t.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setTopics([])
    setMeetingTitle('')
  }, [])

  const buildAgenda = useCallback((): string => {
    const lines: string[] = []
    const title = meetingTitle.trim() || 'Meeting Agenda'
    lines.push(title)
    lines.push('='.repeat(Math.max(10, title.length)))
    lines.push('')
    lines.push(`Total time: ${totalLabel}`)
    lines.push('')

    topics.forEach((t, i) => {
      const titleText = t.title.trim()
      const ownerText = t.owner.trim()
      const prereadText = t.preread.trim()
      if (!titleText && !ownerText && !prereadText) return
      const minutesText = Number.isFinite(t.minutes) && t.minutes > 0 ? t.minutes : 1
      lines.push(`${i + 1}. ${titleText || 'Untitled'} (${minutesText} min)`)
      if (ownerText) lines.push(`   Owner: ${ownerText}`)
      if (prereadText) lines.push(`   Pre-read: ${prereadText}`)
      lines.push('')
    })

    return lines.join('\n').trim()
  }, [meetingTitle, topics, totalLabel])

  const handleCopy = useCallback(() => {
    const agenda = buildAgenda()
    if (!agenda || topics.length === 0) {
      toast.error('Add at least one topic first.')
      return
    }
    copyWithFeedback(agenda)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [buildAgenda, topics.length])

  const handleDownload = useCallback(() => {
    const agenda = buildAgenda()
    if (!agenda || topics.length === 0) {
      toast.error('Add at least one topic first.')
      return
    }
    const blob = new Blob([agenda], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${safeFilename(meetingTitle.trim() || 'meeting-agenda')}.txt`)
  }, [buildAgenda, meetingTitle, topics.length])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="meeting-title">Meeting title</Label>
        <Input
          id="meeting-title"
          value={meetingTitle}
          onChange={e => setMeetingTitle(e.target.value)}
          placeholder="e.g. Weekly Product Review"
          className="min-h-11"
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Topics</Label>
          <Button variant="outline" size="sm" onClick={addTopic} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add topic
          </Button>
        </div>

        {topics.length === 0 && (
          <p className="text-sm text-muted-foreground">No topics yet. Add one to get started.</p>
        )}

        {topics.map((topic, idx) => (
          <div key={topic.id} className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Topic {idx + 1}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeTopic(topic.id)}
                aria-label={`Remove topic ${idx + 1}`}
                className="min-h-11"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`topic-title-${topic.id}`}>Title</Label>
              <Input
                id={`topic-title-${topic.id}`}
                value={topic.title}
                onChange={e => updateTopic(topic.id, 'title', e.target.value)}
                placeholder="What will we discuss?"
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`topic-minutes-${topic.id}`}>Minutes</Label>
                <Input
                  id={`topic-minutes-${topic.id}`}
                  type="number"
                  min={1}
                  max={240}
                  value={topic.minutes}
                  onChange={e => updateTopic(topic.id, 'minutes', Math.max(1, Number(e.target.value) || 1))}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`topic-owner-${topic.id}`}>Owner</Label>
                <Input
                  id={`topic-owner-${topic.id}`}
                  value={topic.owner}
                  onChange={e => updateTopic(topic.id, 'owner', e.target.value)}
                  placeholder="Who leads this?"
                  className="min-h-11"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`topic-preread-${topic.id}`}>Pre-read (optional)</Label>
              <Textarea
                id={`topic-preread-${topic.id}`}
                value={topic.preread}
                onChange={e => updateTopic(topic.id, 'preread', e.target.value)}
                placeholder="Link or note to read beforehand"
                className="min-h-11"
                rows={2}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4">
        <div>
          <p className="text-sm text-muted-foreground">Total time</p>
          <p className="text-lg font-semibold">{totalLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleCopy} className="min-h-11">
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11">
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          <TwoStepClear onConfirm={clearAll} />
        </div>
      </div>
    </div>
  )
}
