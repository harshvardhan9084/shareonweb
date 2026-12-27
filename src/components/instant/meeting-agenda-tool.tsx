'use client'

// Meeting Agenda Builder — create a timeboxed agenda with owners and pre-reads.
// Everything runs in the browser: no data leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  meetingTitle: 'Weekly Team Sync',
  items: [
    { id: '1', title: 'Check-in', minutes: 5, owner: 'All', preread: '' },
    { id: '2', title: 'Project updates', minutes: 15, owner: 'Team leads', preread: '' },
    { id: '3', title: 'Decisions & next steps', minutes: 10, owner: 'Facilitator', preread: '' }
  ]
}

interface AgendaItem {
  id: string
  title: string
  minutes: number
  owner: string
  preread: string
}

export function MeetingAgendaTool() {
  const [settings, set] = useToolSettings('meeting-agenda', DEFAULTS)
  const [title, setTitle] = useState(settings.meetingTitle)
  const [items, setItems] = useState<AgendaItem[]>(settings.items)

  const totalMinutes = items.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0)

  const addItem = useCallback(() => {
    const newItem: AgendaItem = {
      id: crypto.randomUUID(),
      title: '',
      minutes: 5,
      owner: '',
      preread: ''
    }
    setItems(prev => [...prev, newItem])
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems(prev => prev.filter(item => item.id !== id))
  }, [])

  const updateItem = useCallback((id: string, patch: Partial<AgendaItem>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item))
  }, [])

  const buildAgenda = useCallback((): string => {
    const lines: string[] = []
    lines.push(title.trim() || 'Meeting Agenda')
    lines.push(''.repeat(Math.min(title.trim().length || 12, 40)))
    lines.push('')
    lines.push(`Total time: ${totalMinutes} min`)
    lines.push('')
    items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.title.trim() || 'Untitled item'} (${Number(item.minutes) || 0} min)`)
      if (item.owner.trim()) lines.push(`   Owner: ${item.owner.trim()}`)
      if (item.preread.trim()) lines.push(`   Pre-read: ${item.preread.trim()}`)
      lines.push('')
    })
    return lines.join('\n').trim()
  }, [title, items, totalMinutes])

  const handleCopy = useCallback(async () => {
    if (items.length === 0) {
      toast.error('Add at least one agenda item first.')
      return
    }
    const ok = await copyWithFeedback(buildAgenda())
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [buildAgenda, items.length])

  const handleDownload = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one agenda item first.')
      return
    }
    const blob = new Blob([buildAgenda()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(title.trim() || 'meeting-agenda', 'meeting-agenda') + '.txt')
  }, [buildAgenda, items.length, title])

  const handleSave = useCallback(() => {
    set({ meetingTitle: title, items })
    toast.success('Agenda saved on this device.')
  }, [title, items, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your agenda is built and stored only in this browser tab." />

      <div className="space-y-2">
        <Label htmlFor="meeting-title">Meeting title</Label>
        <Input
          id="meeting-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Weekly Team Sync"
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm">{items.length} items</Badge>
          <Badge variant="outline" className="text-sm">{totalMinutes} min total</Badge>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>
          <Plus className="mr-2 h-4 w-4" /> Add item
        </Button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">No agenda items yet. Add one to get started.</p>
        )}
        {items.map((item) => (
          <Card key={item.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start gap-2">
                <div className="flex-1 space-y-2">
                  <Input
                    value={item.title}
                    onChange={(e) => updateItem(item.id, { title: e.target.value })}
                    placeholder="Item title"
                    aria-label={`Item ${items.indexOf(item) + 1} title`}
                    className="min-h-11"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor={`minutes-${item.id}`}>Minutes</Label>
                      <Input
                        id={`minutes-${item.id}`}
                        type="number"
                        min="0"
                        step="5"
                        value={item.minutes}
                        onChange={(e) => updateItem(item.id, { minutes: Number(e.target.value) })}
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`owner-${item.id}`}>Owner</Label>
                      <Input
                        id={`owner-${item.id}`}
                        value={item.owner}
                        onChange={(e) => updateItem(item.id, { owner: e.target.value })}
                        placeholder="Who leads this?"
                        className="min-h-11"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`preread-${item.id}`}>Pre-read (optional)</Label>
                    <Textarea
                      id={`preread-${item.id}`}
                      value={item.preread}
                      onChange={(e) => updateItem(item.id, { preread: e.target.value })}
                      placeholder="Link or note to read before the meeting"
                      className="min-h-11 resize-none"
                      rows={2}
                    />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove item ${items.indexOf(item) + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy agenda
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
        <Button variant="secondary" onClick={handleSave} className="min-h-11">
          Save on device
        </Button>
      </div>
    </div>
  )
}
