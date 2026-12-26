'use client'

// Keybinding Cheat Maker — turn editor shortcuts into a printable markdown
// cheat sheet. Everything runs on this device; no servers involved.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function KeybindingsCheatsheetTool() {
  const [title, setTitle] = useState('My Keybindings')
  const [shortcuts, setShortcuts] = useState([{ key: '', desc: '' }])
  const [settings, setSettings] = useToolSettings('keybindings-cheatsheet', { lastTitle: 'My Keybindings' })

  const updateShortcut = useCallback((idx: number, field: 'key' | 'desc', value: string) => {
    setShortcuts((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)))
  }, [])

  const addShortcut = useCallback(() => {
    setShortcuts((prev) => [...prev, { key: '', desc: '' }])
  }, [])

  const removeShortcut = useCallback((idx: number) => {
    setShortcuts((prev) => (prev.length === 1 ? [{ key: '', desc: '' }] : prev.filter((_, i) => i !== idx)))
  }, [])

  const buildMarkdown = useCallback(() => {
    const valid = shortcuts.filter((s) => s.key.trim() && s.desc.trim())
    if (!title.trim()) {
      toast.error('Give your cheat sheet a title first.')
      return ''
    }
    if (valid.length === 0) {
      toast.error('Add at least one shortcut with both key and description.')
      return ''
    }
    const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim()
    const lines = [`# ${esc(title)}`, '', '| Key | Description |', '| --- | --- |']
    valid.forEach((s) => lines.push(`| ${esc(s.key)} | ${esc(s.desc)} |`))
    return lines.join('\n')
  }, [title, shortcuts])

  const [result, setResult] = useState('')

  const generate = useCallback(() => {
    const md = buildMarkdown()
    if (md) {
      setResult(md)
      setSettings({ lastTitle: title })
    }
  }, [buildMarkdown, title, settings])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate the markdown first.')
      return
    }
    const filename = safeFilename(title.trim() || 'keybindings') + '.md'
    downloadBlob(new Blob([result], { type: 'text/markdown' }), filename)
    toast.success('Downloaded as ' + filename)
  }, [result, title])

  const clearAll = useCallback(() => {
    setShortcuts([{ key: '', desc: '' }])
    setTitle(settings.lastTitle || 'My Keybindings')
    setResult('')
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="cheat-title">Cheat sheet title</Label>
        <Input
          id="cheat-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. VS Code Shortcuts"
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Shortcuts</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addShortcut}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
        {shortcuts.map((sc, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              aria-label={`Shortcut key ${i + 1}`}
              value={sc.key}
              onChange={(e) => updateShortcut(i, 'key', e.target.value)}
              placeholder="e.g. Ctrl+S"
              className="min-h-11 sm:w-40"
            />
            <Input
              aria-label={`Shortcut description ${i + 1}`}
              value={sc.desc}
              onChange={(e) => updateShortcut(i, 'desc', e.target.value)}
              placeholder="e.g. Save file"
              className="min-h-11 flex-1"
            />
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11 shrink-0"
              onClick={() => removeShortcut(i)}
              aria-label={`Remove shortcut ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={generate} className="min-h-11 flex-1">
          Generate Markdown
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Trash2 className="mr-1 h-4 w-4" /> Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-1 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-1 h-4 w-4" /> Download .md
            </Button>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}