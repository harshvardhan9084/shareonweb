'use client'

// Service Script Cue Sheet — splits a pasted service script into numbered
// speaker/action/slide cues with inline editing and text/CSV export.
// Everything runs in this tab via plain string and Blob APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { showSpeaker: true, showAction: true, showSlide: true }

const EXAMPLE = `Opening — Pastor John
Welcome everyone to our service today.
[SLIDE] Title slide
Call to worship — Worship Team
Let's stand and sing together.
[ACTION] Lights up
Prayer — Pastor John
Lord, we thank you for this day.`

type Cue = { id: number; type: 'speaker' | 'action' | 'slide'; text: string }

function parseScript(raw: string): Cue[] {
  return raw.split(/\r?\n/).map((line, i) => {
    const trimmed = line.trim()
    if (!trimmed) return { id: i, type: 'speaker' as const, text: '' }
    if (/^\[slide\]/i.test(trimmed)) return { id: i, type: 'slide' as const, text: trimmed.replace(/^\[slide\]\s*/i, '') }
    if (/^\[action\]/i.test(trimmed)) return { id: i, type: 'action' as const, text: trimmed.replace(/^\[action\]\s*/i, '') }
    if (/\s—\s|\s-\s/.test(trimmed)) return { id: i, type: 'speaker' as const, text: trimmed }
    return { id: i, type: 'speaker' as const, text: trimmed }
  }).filter(c => c.text !== '')
}

function cuesToText(cues: Cue[]): string {
  return cues.map((c, i) => `${i + 1}. [${c.type.toUpperCase()}] ${c.text}`).join('\n')
}

function cuesToCSV(cues: Cue[]): string {
  const header = 'Number,Type,Text\n'
  const rows = cues.map((c, i) => `${i + 1},"${c.type}","${c.text.replace(/"/g, '""')}"`).join('\n')
  return header + rows
}

export function ServiceScriptCueSheetTool() {
  const [script, setScript] = useState('')
  const [cues, setCues] = useState<Cue[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('service-script-cue-sheet', DEFAULTS)

  const run = useCallback(() => {
    const source = script.trim() || EXAMPLE
    const parsed = parseScript(source)
    if (parsed.length === 0) {
      toast.error('No cues found — paste a script first.')
      return
    }
    setCues(parsed)
    setHasRun(true)
    if (!script.trim()) toast.info('Showing example template — paste your script to replace it.')
  }, [script])

  const updateCue = useCallback((id: number, field: 'type' | 'text', value: string) => {
    setCues(prev => prev.map(c => c.id === id ? { ...c, [field]: field === 'type' ? (value as Cue['type']) : value } : c))
  }, [])

  const visibleCues = useMemo(() => cues.filter(c => 
    (c.type === 'speaker' && settings.showSpeaker) ||
    (c.type === 'action' && settings.showAction) ||
    (c.type === 'slide' && settings.showSlide)
  ), [cues, settings])

  const exportText = useCallback(() => {
    if (!hasRun) { toast.error('Generate the cue sheet first.'); return }
    const text = cuesToText(visibleCues)
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'service-cue-sheet.txt')
  }, [visibleCues, hasRun])

  const exportCSV = useCallback(() => {
    if (!hasRun) { toast.error('Generate the cue sheet first.'); return }
    const csv = cuesToCSV(visibleCues)
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'service-cue-sheet.csv')
  }, [visibleCues, hasRun])

  const copyText = useCallback(() => {
    if (!hasRun) { toast.error('Generate the cue sheet first.'); return }
    copyWithFeedback(cuesToText(visibleCues))
  }, [visibleCues, hasRun])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your script is parsed and edited entirely in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="script-input">Paste your service script</Label>
        <Textarea
          id="script-input"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder={EXAMPLE}
          rows={8}
          className="min-h-32 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">Use [SLIDE] or [ACTION] tags for those cues. Lines with “—” are treated as speaker cues.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate Cue Sheet</Button>
        <TwoStepClear
          question="Clear all cues?"
          onErase={() => { setScript(''); setCues([]); setHasRun(false) }}
        />
      </div>

      {hasRun && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="show-speaker"
                checked={settings.showSpeaker}
                onChange={(e) => set({ showSpeaker: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="show-speaker" className="text-sm">Speakers</Label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="show-action"
                checked={settings.showAction}
                onChange={(e) => set({ showAction: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="show-action" className="text-sm">Actions</Label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="show-slide"
                checked={settings.showSlide}
                onChange={(e) => set({ showSlide: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="show-slide" className="text-sm">Slides</Label>
            </div>
          </div>

          <div className="rounded-md border border-border">
            <div className="grid grid-cols-12 gap-2 border-b border-border bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground">
              <span className="col-span-1">#</span>
              <span className="col-span-2">Type</span>
              <span className="col-span-9">Cue text</span>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {visibleCues.map((cue, i) => (
                <div key={cue.id} className="grid grid-cols-12 gap-2 border-b border-border px-3 py-2 last:border-b-0">
                  <span className="col-span-1 text-sm text-muted-foreground">{i + 1}</span>
                  <div className="col-span-2">
                    <select
                      value={cue.type}
                      onChange={(e) => updateCue(cue.id, 'type', e.target.value)}
                      className="min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm"
                      aria-label={`Cue ${i + 1} type`}
                    >
                      <option value="speaker">Speaker</option>
                      <option value="action">Action</option>
                      <option value="slide">Slide</option>
                    </select>
                  </div>
                  <input
                    value={cue.text}
                    onChange={(e) => updateCue(cue.id, 'text', e.target.value)}
                    className="col-span-9 min-h-11 rounded-md border border-border bg-background px-2 text-sm"
                    aria-label={`Cue ${i + 1} text`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyText} className="min-h-11">Copy Text</Button>
            <Button variant="outline" onClick={exportText} className="min-h-11">Download .txt</Button>
            <Button variant="outline" onClick={exportCSV} className="min-h-11">Download .csv</Button>
          </div>
        </div>
      )}
    </div>
  )
}