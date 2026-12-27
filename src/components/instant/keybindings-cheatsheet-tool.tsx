'use client'

// Keybinding Cheat Maker — turn editor shortcuts into a printable markdown
// cheat sheet. Everything stays in this tab: no upload, no server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { layout: 'table' }

interface Entry {
  id: number
  keys: string
  action: string
  section: string
}

export function KeybindingsCheatsheetTool() {
  const [entries, setEntries] = useState<Entry[]>([{ id: 1, keys: '', action: '', section: '' }])
  const [keys, setKeys] = useState('')
  const [action, setAction] = useState('')
  const [section, setSection] = useState('')
  const [settings, set] = useToolSettings('keybindings-cheatsheet', DEFAULTS)
  const [result, setResult] = useState('')

  const addEntry = useCallback(() => {
    if (!keys.trim() || !action.trim()) {
      toast.error('Fill in both the keys and what they do.')
      return
    }
    setEntries((prev) => [...prev, { id: Date.now(), keys: keys.trim(), action: action.trim(), section: section.trim() }])
    setKeys('')
    setAction('')
    setSection('')
  }, [keys, action, section])

  const removeEntry = useCallback((id: number) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const escapeMarkdown = useCallback((text: string) => {
    return text.replace(/([\\`*_{}[\]()#+.!|])/g, '\\$1')
  }, [])

  const generate = useCallback(() => {
    const valid = entries.filter((e) => e.keys.trim() && e.action.trim())
    if (valid.length === 0) {
      toast.error('Add at least one shortcut first.')
      return ''
    }
    const grouped: Record<string, Entry[]> = {}
    for (const e of valid) {
      const key = e.section.trim() || 'General'
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(e)
    }
    const lines: string[] = ['# Keyboard Shortcuts', '']
    for (const [sectionName, items] of Object.entries(grouped)) {
      lines.push(`## ${escapeMarkdown(sectionName)}`, '')
      if (settings.layout === 'table') {
        lines.push('| Shortcut | Action |', '| --- | --- |')
        for (const item of items) {
          lines.push(`| \`${escapeMarkdown(item.keys)}\` | ${escapeMarkdown(item.action)} |`)
        }
      } else {
        for (const item of items) {
          lines.push(`- **${escapeMarkdown(item.keys)}** — ${escapeMarkdown(item.action)}`)
        }
      }
      lines.push('')
    }
    const out = lines.join('\n')
    setResult(out)
    return out
  }, [entries, settings.layout, escapeMarkdown])

  const download = useCallback(() => {
    const out = generate()
    if (out) downloadBlob(new Blob([out], { type: 'text/markdown' }), 'keybindings-cheatsheet.md')
  }, [generate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="layout">Layout</Label>
        <Select value={settings.layout} onValueChange={(v) => set({ layout: v })}>
          <SelectTrigger id="layout" className="min-h-11 w-full sm:w-48">
            <span>{settings.layout === 'table' ? 'Table' : 'List'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="table">Table</SelectItem>
            <SelectItem value="list">List</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <h3 className="text-sm font-medium">Add a shortcut</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="keys-input">Shortcut keys</Label>
            <Input id="keys-input" placeholder="Ctrl+Shift+P" value={keys} onChange={(e) => setKeys(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="action-input">What it does</Label>
            <Input id="action-input" placeholder="Command palette" value={action} onChange={(e) => setAction(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="section-input">Section (optional)</Label>
            <Input id="section-input" placeholder="Editing" value={section} onChange={(e) => setSection(e.target.value)} className="min-h-11" />
          </div>
        </div>
        <Button onClick={addEntry} className="min-h-11">Add</Button>
      </div>

      {entries.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Current entries</h3>
          {entries.map((e) => (
            <div key={e.id} className="flex items-center gap-2 rounded-md border p-2">
              <code className="flex-1 text-xs break-all">{e.keys || '—'} <span className="text-muted-foreground">→</span> {e.action || '—'}</code>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeEntry(e.id)} aria-label={`Remove ${e.keys || 'entry'}`}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate</Button>
        <Button variant="outline" onClick={download} className="min-h-11">Download .md</Button>
        <TwoStepClear
          question="Clear all entries?"
          onErase={() => {
            setEntries([{ id: 1, keys: '', action: '', section: '' }])
            setResult('')
          }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="output">Markdown output</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
          </div>
          <Textarea id="output" readOnly value={result} className="min-h-64 font-mono text-xs" />
        </div>
      )}
    </div>
  )
}
