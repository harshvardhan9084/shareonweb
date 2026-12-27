'use client'

// Command Cheat Sheet — turns a pasted list of chat commands into a filterable,
// sortable table with color-coded permission levels. Fully on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { permissionFilter: 'all' }

type CommandEntry = {
  name: string
  description: string
  permission: string
}

const PERMISSION_COLORS: Record<string, string> = {
  viewer: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  sub: 'bg-sky-100 text-sky-800 border-sky-300',
  mod: 'bg-violet-100 text-violet-800 border-violet-300',
}

function parseCommands(text: string): CommandEntry[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const commands: CommandEntry[] = []
  for (const line of lines) {
    const match = line.match(/^(![A-Za-z0-9_]+)(?:\s+([\s\S]*))?$/)
    if (!match) continue
    const name = match[1]
    const rest = match[2] ?? ''
    const permMatch = rest.match(/\[(viewer|sub|mod)\]\s*/i)
    let permission = 'viewer'
    let description = rest
    if (permMatch) {
      permission = permMatch[1].toLowerCase()
      description = rest.replace(/\[(viewer|sub|mod)\]\s*/i, '').trim()
    }
    commands.push({ name, description, permission })
  }
  return commands
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function buildHtml(commands: CommandEntry[]): string {
  const rows = commands.map((c) => `    <tr><td><code>${escapeHtml(c.name)}</code></td><td>${escapeHtml(c.description) || '<em>No description</em>'}</td><td><span class="perm ${escapeHtml(c.permission)}">${escapeHtml(c.permission)}</span></td></tr>`).join('\n')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Command Cheat Sheet</title><style>body{font-family:system-ui,sans-serif;padding:24px;max-width:800px;margin:0 auto}h1{font-size:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:8px 12px;border-bottom:1px solid #e5e7eb}th{background:#f9fafb;font-weight:600}code{background:#f3f4f6;padding:2px 6px;border-radius:4px}.perm{display:inline-block;padding:2px 10px;border-radius:9999px;font-size:12px;font-weight:600}.viewer{background:#d1fae5;color:#065f46}.sub{background:#e0f2fe;color:#075985}.mod{background:#ede9fe;color:#5b21b6}</style></head><body><h1>Command Cheat Sheet</h1><table><thead><tr><th>Command</th><th>Description</th><th>Permission</th></tr></thead><tbody>\n${rows}\n  </tbody></table></body></html>`
}

export function StreamCommandCheatSheetTool() {
  const [text, setText] = useState('')
  const [commands, setCommands] = useState<CommandEntry[]>([])
  const [query, setQuery] = useState('')
  const [settings, set] = useToolSettings('stream-command-cheat-sheet', DEFAULTS)

  const run = useCallback(() => {
    const parsed = parseCommands(text)
    if (parsed.length === 0) {
      setCommands([])
      toast.error('No valid commands found. Use !command format.')
      return
    }
    setCommands(parsed.sort((a, b) => a.name.localeCompare(b.name)))
    toast.success(`Found ${parsed.length} command${parsed.length === 1 ? '' : 's'}.`)
  }, [text])

  const filtered = useMemo(() => {
    let list = commands
    if (settings.permissionFilter !== 'all') {
      list = list.filter((c) => c.permission === settings.permissionFilter)
    }
    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    }
    return list
  }, [commands, query, settings.permissionFilter])

  const handleDownloadHtml = useCallback(() => {
    if (filtered.length === 0) return
    const html = buildHtml(filtered)
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, 'command-cheat-sheet.html')
  }, [filtered])

  const handlePrint = useCallback(() => {
    if (filtered.length === 0) return
    const html = buildHtml(filtered)
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Popup blocked. Allow popups to print.')
      return
    }
    win.document.write(html)
    win.document.close()
    win.focus()
    win.print()
  }, [filtered])

  const handleCopy = useCallback(() => {
    if (filtered.length === 0) return
    const text = filtered.map((c) => `${c.name} — ${c.description || 'No description'} [${c.permission}]`).join('\n')
    copyWithFeedback(text)
  }, [filtered])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your pasted commands are parsed in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="commands-input">Paste commands</Label>
        <textarea
          id="commands-input"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="!hello [viewer] Says hi\n!clip [mod] Saves a clip\n!lurk [sub] Shows lurk message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Format: !command [permission] description. Permission defaults to viewer.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Build table</Button>
        <Button variant="outline" onClick={handleCopy} disabled={filtered.length === 0} className="min-h-11 w-full sm:w-auto">Copy list</Button>
        <Button variant="outline" onClick={handlePrint} disabled={filtered.length === 0} className="min-h-11 w-full sm:w-auto">Print / PDF</Button>
        <Button variant="outline" onClick={handleDownloadHtml} disabled={filtered.length === 0} className="min-h-11 w-full sm:w-auto">Download HTML</Button>
      </div>
      {commands.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2 flex-1">
              <Label htmlFor="filter-query">Filter</Label>
              <Input id="filter-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search commands…" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="permission-select">Permission</Label>
              <Select value={settings.permissionFilter} onValueChange={(v) => set({ permissionFilter: v })}>
                <SelectTrigger id="permission-select" className="min-h-11 w-full sm:w-40">
                  <span>{settings.permissionFilter === 'all' ? 'All levels' : settings.permissionFilter}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All levels</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="sub">Sub</SelectItem>
                  <SelectItem value="mod">Mod</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No commands match your filter.</p>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium">Command</th>
                    <th className="px-4 py-3 text-left font-medium">Description</th>
                    <th className="px-4 py-3 text-left font-medium">Permission</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.name} className="border-b last:border-0">
                      <td className="px-4 py-3"><code className="rounded bg-muted px-2 py-0.5">{c.name}</code></td>
                      <td className="px-4 py-3">{c.description || <em className="text-muted-foreground">No description</em>}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`${PERMISSION_COLORS[c.permission] ?? ''} capitalize`}>{c.permission}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{filtered.length} of {commands.length} commands</p>
          </div>
        </div>
      )}
    </div>
  )
}
