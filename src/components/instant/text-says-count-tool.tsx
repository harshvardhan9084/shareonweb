'use client'

// Says Count Tagger — tag dialogue lines with speaker names, count lines
// and words per speaker, and export as text or CSV. All processing is
// done in the browser with plain JavaScript.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { defaultName: 'Speaker' }

export function TextSaysCountTool() {
  const [text, setText] = useState('')
  const [tags, setTags] = useState<{ name: string; line: string }[]>([])
  const [tagged, setTagged] = useState(false)
  const [settings, set] = useToolSettings('text-says-count', DEFAULTS)

  const runTag = useCallback(() => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste some dialogue first.')
      return
    }
    const next = lines.map((line) => ({ name: settings.defaultName, line }))
    setTags(next)
    setTagged(true)
    toast.success(`Tagged ${next.length} lines.`)
  }, [text, settings.defaultName])

  const updateTag = useCallback((i: number, name: string) => {
    setTags((prev) => prev.map((t, idx) => (idx === i ? { ...t, name } : t)))
  }, [])

  const counts = useCallback(() => {
    const map = new Map<string, { lines: number; words: number }>()
    for (const t of tags) {
      const key = t.name.trim() || 'Unnamed'
      const words = t.line.split(/\s+/).filter(Boolean).length
      const cur = map.get(key) || { lines: 0, words: 0 }
      map.set(key, { lines: cur.lines + 1, words: cur.words + words })
    }
    return Array.from(map.entries()).map(([name, v]) => ({ name, ...v }))
  }, [tags])

  const copyPlain = useCallback(() => {
    const plain = tags.map((t) => `${t.name}: ${t.line}`).join('\n')
    if (!plain) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(plain)
  }, [tags])

  const exportCsv = useCallback(() => {
    if (tags.length === 0) {
      toast.error('Tag something first.')
      return
    }
    const rows = [['Speaker', 'Line', 'Words']]
    for (const t of tags) {
      const words = t.line.split(/\s+/).filter(Boolean).length
      rows.push([t.name.replace(/"/g, '""'), t.line.replace(/"/g, '""'), String(words)])
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'says-count.csv')
  }, [tags])

  const clearAll = useCallback(() => {
    setText('')
    setTags([])
    setTagged(false)
  }, [])

  const summary = counts()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="script-input">Script or dialogue</Label>
        <Textarea
          id="script-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your script here… one line per spoken line."
          className="min-h-40"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="default-name">Default speaker name</Label>
        <Input
          id="default-name"
          value={settings.defaultName}
          onChange={(e) => set({ defaultName: e.target.value })}
          className="min-h-11 max-w-xs"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={runTag} className="min-h-11">Tag lines</Button>
        {tagged && (
          <>
            <Button variant="outline" className="min-h-11" onClick={copyPlain}>Copy plain text</Button>
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>Export CSV</Button>
            <TwoStepClear
              question="Clear all tagged lines?"
              onErase={clearAll}
            />
          </>
        )}
      </div>

      {tagged && (
        <div className="space-y-3">
          <div className="rounded-md border border-border p-3">
            <h3 className="text-sm font-medium mb-2">Summary</h3>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {summary.map((s) => (
                <div key={s.name} className="rounded border bg-background p-2">
                  <div className="font-medium truncate">{s.name}</div>
                  <div className="text-muted-foreground">{s.lines} lines · {s.words} words</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {tags.map((t, i) => (
              <div key={i} className="flex items-start gap-2">
                <Input
                  aria-label={`Speaker name for line ${i + 1}`}
                  value={t.name}
                  onChange={(e) => updateTag(i, e.target.value)}
                  className="min-h-11 w-32 shrink-0"
                />
                <p className="flex-1 rounded-md border border-border bg-background p-3 text-sm">{t.line}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}