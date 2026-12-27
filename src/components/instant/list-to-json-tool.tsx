'use client'

// List to JSON — turns line lists into JSON arrays or objects with a template.
// Everything runs on-device: no uploads, no servers, just your browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'array', key: 'item', root: false, rootName: 'data' }

export function ListToJsonTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('list-to-json', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    if (!lines.length) {
      setResult('')
      toast.error('Paste a list first — at least one non-empty line is needed.')
      return
    }

    let out
    if (settings.mode === 'object') {
      const obj = {}
      lines.forEach((line, i) => {
        const key = settings.key.trim() || `item${i + 1}`
        obj[key] = line
      })
      out = obj
    } else {
      out = lines
    }

    if (settings.root) {
      const rootName = settings.rootName.trim() || 'data'
      out = { [rootName]: out }
    }

    setResult(JSON.stringify(out, null, 2))
  }, [input, settings])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Generate a result first.')
      return
    }
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, 'list.json')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="list-input">Your list</Label>
        <Textarea
          id="list-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"apple\nbanana\ncherry"}
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Output shape</Label>
          <Select value={settings.mode} onValueChange={v => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11">
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="array">Array</SelectItem>
              <SelectItem value="object">Object</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'object' && (
          <div className="space-y-2">
            <Label htmlFor="key-input">Key template</Label>
            <Input
              id="key-input"
              value={settings.key}
              onChange={e => set({ key: e.target.value })}
              placeholder="item"
              className="min-h-11 font-mono"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          id="root-toggle"
          type="checkbox"
          checked={settings.root}
          onChange={e => set({ root: e.target.checked })}
          className="h-4 w-4"
        />
        <Label htmlFor="root-toggle" className="text-sm">Wrap in a root object</Label>
        {settings.root && (
          <Input
            value={settings.rootName}
            onChange={e => set({ rootName: e.target.value })}
            placeholder="data"
            className="ml-2 min-h-11 w-32 font-mono"
            aria-label="Root object name"
          />
        )}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>

      {result && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label>Result</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              Download
            </Button>
          </div>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
