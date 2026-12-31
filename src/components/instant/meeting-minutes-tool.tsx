'use client'

// Minutes Formatter — turns rough meeting notes into clean, structured minutes
// with decisions and action items. Everything runs in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  includeDate: true,
}

interface ActionItem {
  text: string
}

interface MinutesResult {
  decisions: string[]
  actions: ActionItem[]
  discussion: string[]
}

function extractMinutes(raw: string): MinutesResult {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const decisions: string[] = []
  const actions: ActionItem[] = []
  const discussion: string[] = []

  for (const line of lines) {
    const clean = line.replace(/^[-*•]\s*/, '')
    const lower = clean.toLowerCase()

    if (lower.startsWith('decision:') || lower.startsWith('decided:')) {
      decisions.push(clean.replace(/^(decision|decided):\s*/i, ''))
    } else if (lower.startsWith('action:') || lower.startsWith('todo:') || lower.startsWith('to-do:')) {
      actions.push({ text: clean.replace(/^(action|todo|to-do):\s*/i, '') })
    } else if (/\(action\)|\[action\]|@\w+/i.test(clean)) {
      actions.push({ text: clean.replace(/\(action\)|\[action\]/gi, '').trim() })
    } else if (lower.startsWith('decision') || lower.startsWith('decided')) {
      decisions.push(clean.replace(/^(decision|decided)\s*/i, ''))
    } else if (/(^|\s)(will|shall)\s+(\w+)/i.test(clean)) {
      actions.push({ text: clean })
    } else {
      discussion.push(clean)
    }
  }

  return { decisions, actions, discussion }
}

function formatMinutes(raw: string, includeDate: boolean): string {
  const { decisions, actions, discussion } = extractMinutes(raw)
  const lines: string[] = []

  const now = new Date()
  const dateStr = includeDate
    ? now.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : ''

  if (dateStr) lines.push(`Meeting Minutes — ${dateStr}`)
  else lines.push('Meeting Minutes')

  lines.push('='.repeat(40), '')

  if (decisions.length) {
    lines.push('Decisions', '-'.repeat(20))
    decisions.forEach((d, i) => lines.push(`${i + 1}. ${d}`))
    lines.push('')
  }

  if (actions.length) {
    lines.push('Action Items', '-'.repeat(20))
    actions.forEach((a, i) => lines.push(`${i + 1}. ${a.text}`))
    lines.push('')
  }

  if (discussion.length) {
    lines.push('Discussion', '-'.repeat(20))
    discussion.forEach((d, i) => lines.push(`${i + 1}. ${d}`))
  }

  return lines.join('\n')
}

export function MeetingMinutesTool() {
  const [notes, setNotes] = useState('')
  const [result, setResult] = useState('')
  const [parsed, setParsed] = useState<MinutesResult | null>(null)
  const [settings, set] = useToolSettings('meeting-minutes', DEFAULTS)

  const run = useCallback(() => {
    if (!notes.trim()) {
      toast.error('Paste or type some meeting notes first.')
      return
    }

    const minutes = formatMinutes(notes, settings.includeDate)
    setResult(minutes)
    setParsed(extractMinutes(notes))
  }, [notes, settings.includeDate])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'meeting-minutes.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your notes never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="meeting-notes">Rough Notes</Label>
        <Textarea
          id="meeting-notes"
          placeholder="Paste your rough notes here... e.g.&#10;- Decision: move to quarterly reviews&#10;- Action: @alice send updated timeline&#10;- Discussed budget for next quarter"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="min-h-44"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Format Minutes
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1 sm:flex-none"
          onClick={() => {
            setNotes('')
            setResult('')
            setParsed(null)
          }}
        >
          Clear
        </Button>
      </div>

      {parsed && parsed.actions.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Action Items</Badge>
              <span className="text-sm text-muted-foreground">
                {parsed.actions.length} found
              </span>
            </div>
            <ul className="space-y-1 text-sm">
              {parsed.actions.map((a, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-muted-foreground">•</span>
                  <span>{a.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result && (
        <>
          <Separator />
          <div className="space-y-2">
            <Label>Formatted Minutes</Label>
            <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">
              {result}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11 flex-1 sm:flex-none"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                className="min-h-11 flex-1 sm:flex-none"
                onClick={handleDownload}
              >
                Download
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
