'use client'

// Line Sorter — sorts lines alphabetically, by length, numerically, or shuffled.
// Everything runs in this tab with plain browser APIs — no text leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'alpha' as 'alpha' | 'length' | 'numeric' | 'shuffle',
  descending: false,
  ignoreCase: true,
}

export function LineSorterTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('line-sorter', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split(/\r?\n/)
    const trimmed = lines.map((l) => l.trimEnd())
    if (trimmed.length === 0 || (trimmed.length === 1 && trimmed[0] === '')) {
      toast.error('Paste some lines first.')
      return
    }
    let out = [...trimmed]
    if (settings.mode === 'shuffle') {
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[out[i], out[j]] = [out[j], out[i]]
      }
    } else {
      if (settings.mode === 'alpha') {
        out.sort((a, b) => settings.ignoreCase ? a.localeCompare(b, undefined, { sensitivity: 'base' }) : a.localeCompare(b))
      } else if (settings.mode === 'length') {
        out.sort((a, b) => a.length - b.length)
      } else if (settings.mode === 'numeric') {
        out.sort((a, b) => {
          const an = parseFloat(a.replace(/[^0-9.\-]/g, '')) || 0
          const bn = parseFloat(b.replace(/[^0-9.\-]/g, '')) || 0
          return an - bn
        })
      }
      if (settings.descending) out.reverse()
    }
    const joined = out.join('\n')
    setResult(joined)
    if (!joined) toast.error('Nothing to sort.')
  }, [input, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'sorted-lines.txt')
  }, [result])

  const canCopy = useMemo(() => result.length > 0, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is sorted in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="line-sorter-input">Lines</Label>
        <Textarea
          id="line-sorter-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="One line per row…"
          className="min-h-32 font-mono"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Sort mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v as typeof settings.mode })}>
            <SelectTrigger id="line-sorter-mode" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="alpha">Alphabetical</SelectItem>
              <SelectItem value="length">By length</SelectItem>
              <SelectItem value="numeric">Numeric</SelectItem>
              <SelectItem value="shuffle">Shuffle</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.mode !== 'shuffle' && (
          <div className="space-y-2">
            <Label>Order</Label>
            <div className="flex h-11 items-center gap-3 rounded-md border px-3">
              <Switch
                id="line-sorter-descending"
                checked={settings.descending}
                onCheckedChange={(v) => set({ descending: v })}
              />
              <Label htmlFor="line-sorter-descending" className="font-normal">Descending</Label>
            </div>
          </div>
        )}
      </div>
      {settings.mode === 'alpha' && (
        <div className="flex h-11 items-center gap-3 rounded-md border px-3">
          <Switch
            id="line-sorter-ignore-case"
            checked={settings.ignoreCase}
            onCheckedChange={(v) => set({ ignoreCase: v })}
          />
          <Label htmlFor="line-sorter-ignore-case" className="font-normal">Ignore case</Label>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Sort lines</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={() => {
            setInput('')
            setResult('')
          }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-sm">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)} disabled={!canCopy}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!canCopy}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
