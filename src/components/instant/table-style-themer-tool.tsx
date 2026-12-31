'use client'

// Table Style Themer — paste CSV or JSON, preview a styled table, and
// generate a complete CSS block with responsive overflow rules. Everything
// happens in this tab via plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  striped: true,
  borderStyle: 'solid',
  headerBg: '#1e293b',
  headerText: '#ffffff',
  fontSize: 14,
  padding: 8,
}

function parseCSV(text: string): string[][] {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim() !== '')
  return lines.map((line) => {
    const cells: string[] = []
    let cur = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++ }
          else inQuotes = false
        } else cur += ch
      } else {
        if (ch === '"') inQuotes = true
        else if (ch === ',') { cells.push(cur.trim()); cur = '' }
        else cur += ch
      }
    }
    cells.push(cur.trim())
    return cells
  })
}

function parseJSON(text: string): string[][] {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('Expected an array')
  if (data.length === 0) return []
  const first = data[0]
  if (typeof first === 'object' && first !== null) {
    const keys = Object.keys(first)
    const rows = data.map((row) => keys.map((k) => String(row[k] ?? '')))
    return [keys, ...rows]
  }
  return data.map((row) =>
    Array.isArray(row) ? row.map(String) : [String(row)]
  )
}

export function TableStyleThemerTool() {
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<string[][] | null>(null)
  const [settings, set] = useToolSettings('table-style-themer', DEFAULTS)

  const parse = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some CSV or JSON data first.')
      setRows(null)
      return
    }
    try {
      let parsed: string[][]
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        parsed = parseJSON(trimmed)
      } else {
        parsed = parseCSV(trimmed)
      }
      if (parsed.length === 0) {
        toast.error('No rows found in the data.')
        setRows(null)
        return
      }
      setRows(parsed)
      toast.success('Table preview updated.')
    } catch {
      toast.error('Invalid CSV or JSON. Check the format.')
      setRows(null)
    }
  }, [input])

  const css = useMemo(() => {
    if (!rows) return ''
    const stripe = settings.striped ? `\n  tbody tr:nth-child(even) { background: #f1f5f9; }` : ''
    return `.data-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: ${settings.fontSize}px;\n  border: 1px ${settings.borderStyle} #cbd5e1;\n}\n.data-table th {\n  background: ${settings.headerBg};\n  color: ${settings.headerText};\n  padding: ${settings.padding}px;\n  text-align: left;\n  border: 1px ${settings.borderStyle} #cbd5e1;\n}\n.data-table td {\n  padding: ${settings.padding}px;\n  border: 1px ${settings.borderStyle} #e2e8f0;\n}\n.data-table tbody tr:nth-child(even) { background: #f1f5f9; }\n@media (max-width: 640px) {\n  .table-wrapper { overflow-x: auto; }\n  .data-table { min-width: 480px; }\n}`
  }, [rows, settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your data is parsed in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="data-input">CSV or JSON data</Label>
        <Textarea
          id="data-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="name,role,team\nAlex,Designer,Core\nSam,Engineer,Core"
          className="min-h-32 font-mono"
        />
        <div className="flex gap-2">
          <Button onClick={parse} className="min-h-11">Preview</Button>
          <TwoStepClear
            question="Clear input and preview?"
            onErase={() => { setInput(''); setRows(null) }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-md border p-3">
          <Label htmlFor="striped">Row striping</Label>
          <Switch
            id="striped"
            checked={settings.striped}
            onCheckedChange={(v) => set({ striped: v })}
          />
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <Label>Border style</Label>
          <Select
            value={settings.borderStyle}
            onValueChange={(v) => set({ borderStyle: v })}
          >
            <SelectTrigger id="border-style" className="min-h-11">
              <span className="capitalize">{settings.borderStyle}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid">Solid</SelectItem>
              <SelectItem value="dashed">Dashed</SelectItem>
              <SelectItem value="dotted">Dotted</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-md border p-3">
          <Label htmlFor="header-bg">Header background</Label>
          <Input
            id="header-bg"
            type="color"
            value={settings.headerBg}
            onChange={(e) => set({ headerBg: e.target.value })}
            className="h-11 w-full"
          />
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <Label htmlFor="header-text">Header text color</Label>
          <Input
            id="header-text"
            type="color"
            value={settings.headerText}
            onChange={(e) => set({ headerText: e.target.value })}
            className="h-11 w-full"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-md border p-3">
          <Label>Font size — {settings.fontSize}px</Label>
          <Slider
            min={10}
            max={24}
            step={1}
            value={[settings.fontSize]}
            onValueChange={(v) => set({ fontSize: v[0] })}
            className="py-2"
          />
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <Label>Cell padding — {settings.padding}px</Label>
          <Slider
            min={2}
            max={20}
            step={1}
            value={[settings.padding]}
            onValueChange={(v) => set({ padding: v[0] })}
            className="py-2"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Preview</Label>
        {rows ? (
          <div className="table-wrapper overflow-x-auto rounded-md border">
            <table className="w-full border-collapse text-left" style={{ fontSize: settings.fontSize, border: `1px ${settings.borderStyle} #cbd5e1` }}>
              <thead>
                <tr>
                  {rows[0].map((h, i) => (
                    <th key={i} style={{ background: settings.headerBg, color: settings.headerText, padding: settings.padding, border: `1px ${settings.borderStyle} #cbd5e1` }}>
                      {h || ' '}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(1).map((row, r) => (
                  <tr key={r} style={settings.striped && r % 2 === 0 ? { background: '#f1f5f9' } : undefined}>
                    {row.map((cell, c) => (
                      <td key={c} style={{ padding: settings.padding, border: `1px ${settings.borderStyle} #e2e8f0` }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">
            No rows to display — paste data and press Preview.
          </div>
        )}
      </div>

      {css && (
        <div className="space-y-2">
          <Label>Generated CSS</Label>
          <div className="flex items-start gap-2">
            <pre className="flex-1 overflow-x-auto rounded-md border bg-background p-3 text-xs">{css}</pre>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(css)}>
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}