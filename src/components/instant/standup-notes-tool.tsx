'use client'

// Standup Notes — scaffolds a daily standup note with yesterday/today/blocks.
// Everything runs locally: no network, no server, no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function StandupNotesTool() {
  const [yesterday, setYesterday] = useState('')
  const [today, setToday] = useState('')
  const [blocks, setBlocks] = useState('')
  const [settings, setSettings] = useToolSettings('standup-notes', { lastDate: '' })

  const note = useMemo(() => {
    const lines: string[] = []
    if (yesterday.trim()) lines.push('Yesterday: ' + yesterday.trim())
    if (today.trim()) lines.push('Today: ' + today.trim())
    if (blocks.trim()) lines.push('Blocks: ' + blocks.trim())
    return lines.join('\n')
  }, [yesterday, today, blocks])

  const hasContent = yesterday.trim() || today.trim() || blocks.trim()

  const handleCopy = useCallback(() => {
    if (!note) {
      toast.error('Add something first.')
      return
    }
    copyWithFeedback(note)
  }, [note])

  const handleDownload = useCallback(() => {
    if (!note) {
      toast.error('Add something first.')
      return
    }
    const blob = new Blob([note], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('standup-notes.txt'))
  }, [note])

  const handleClear = useCallback(() => {
    setYesterday('')
    setToday('')
    setBlocks('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your notes stay on this device." />
      <div className="space-y-2">
        <Label htmlFor="yesterday">Yesterday</Label>
        <Textarea
          id="yesterday"
          placeholder="What did you finish yesterday?"
          value={yesterday}
          onChange={(e) => setYesterday(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="today">Today</Label>
        <Textarea
          id="today"
          placeholder="What are you working on today?"
          value={today}
          onChange={(e) => setToday(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="blocks">Blocks</Label>
        <Textarea
          id="blocks"
          placeholder="Anything in your way?"
          value={blocks}
          onChange={(e) => setBlocks(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <TwoStepClear onConfirm={handleClear} className="min-h-11" />
      </div>
      {hasContent && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="whitespace-pre-wrap break-words rounded-md border bg-background p-3 text-sm">
            {note}
          </pre>
        </div>
      )}
    </div>
  )
}