'use client'

// Minutes Formatter — turns rough meeting notes into clean, structured minutes with
// action items. Everything runs in this tab; nothing leaves your device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MeetingMinutesTool() {
  const [notes, setNotes] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const settings = useToolSettings('sow-meeting-minutes-settings-v1', { title: 'Meeting Minutes' })

  const formatMinutes = useCallback(() => {
    const text = notes.trim()
    if (!text) {
      toast.error('Paste some meeting notes first.')
      return
    }

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const attendees: string[] = []
    const decisions: string[] = []
    const actions: string[] = []
    const summary: string[] = []

    lines.forEach(line => {
      const lower = line.toLowerCase()
      if (lower.startsWith('attendee') || lower.startsWith('people:')) {
        attendees.push(line.replace(/^[^:]+:/, '').trim())
      } else if (lower.startsWith('decide') || lower.startsWith('decision:')) {
        decisions.push(line.replace(/^[^:]+:/, '').trim())
      } else if (lower.startsWith('action') || lower.startsWith('todo') || lower.includes('action item')) {
        actions.push(line.replace(/^[^:]+:/, '').trim())
      } else {
        summary.push(line)
      }
    })

    const now = new Date()
    const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

    const out = [
      settings.title || 'Meeting Minutes',
      '='.repeat(Math.min(settings.title?.length || 14, 60)),
      '',
      `Date: ${dateStr}`,
      ''
    ]

    if (attendees.length) {
      out.push('Attendees:', ...attendees.map(a => `- ${a}`), '')
    }

    if (summary.length) {
      out.push('Summary:', ...summary.map(s => `- ${s}`), '')
    }

    if (decisions.length) {
      out.push('Decisions:', ...decisions.map(d => `- ${d}`), '')
    }

    if (actions.length) {
      out.push('Action Items:', ...actions.map(a => `- [ ] ${a}`), '')
    } else {
      out.push('Action Items:', '- [ ] (none noted)', '')
    }

    const final = out.join('\n')
    setResult(final)
    setCopied(false)
  }, [notes, settings.title])

  const handleCopy = useCallback(async () => {
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    const filename = safeFilename(settings.title || 'meeting-minutes') + '.txt'
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, settings.title])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="notes">Rough meeting notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Paste notes here… e.g., attendees: Alice, Bob; decision: use React; action: Alice to draft plan"
          className="min-h-40 min-w-full"
        />
      </div>
      <Button onClick={formatMinutes} className="min-h-11 w-full sm:w-auto">
        Format Minutes
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>Formatted minutes</Label>
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md border bg-background p-3 text-sm">
            {result}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
