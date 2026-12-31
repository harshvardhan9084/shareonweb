'use client'

// Text Mind Map — turns a nested outline into an indented mind-map text.
// Runs fully in the browser; no network requests, no uploads.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  style: 'box',
  indent: 2,
  connector: '─',
  showConnectors: true,
}

const STYLES = [
  { value: 'box', label: 'Box' },
  { value: 'none', label: 'Plain' },
  { value: 'bullet', label: 'Bullet' },
]

export function MindMapTextTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('mind-map-text', DEFAULTS)

  const lines = useMemo(() => input.split('\n'), [input])

  const buildMap = useCallback(() => {
    const map: string[] = []
    let prevDepth = -1

    for (const raw of lines) {
      const trimmed = raw.trim()
      if (!trimmed) continue

      const depth = raw.match(/^\s*/)?.[0].length ?? 0
      const indentStr = ' '.repeat(Math.min(depth * settings.indent, 80))
      const prefix =
        settings.showConnectors && depth > 0
          ? `${settings.connector} `
          : ''

      let styled = trimmed
      if (settings.style === 'box') {
        styled = `[ ${trimmed} ]`
      } else if (settings.style === 'bullet') {
        styled = `• ${trimmed}`
      }

      if (settings.showConnectors && depth > prevDepth) {
        map.push(`${indentStr}${prefix}${styled}`)
      } else {
        map.push(`${indentStr}${styled}`)
      }
      prevDepth = depth
    }

    return map.join('\n')
  }, [lines, settings])

  const result = useMemo(() => buildMap(), [buildMap])

  const handleDownload = useCallback(() => {
    if (!result.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'mind-map.txt')
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result.trim()) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This mind map is built in your browser — nothing leaves this tab." />

      <div className="space-y-2">
        <Label htmlFor="outline">Your outline</Label>
        <Textarea
          id="outline"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="  Main topic\n    Subtopic\n      Detail"
          className="min-h-40 font-mono text-sm"
        />
        <TwoStepClear
          question="Are you sure you want to clear the outline?"
          onErase={() => {
            setInput('')
            toast.success('Cleared.')
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="style-select">Box style</Label>
          <Select
            value={settings.style}
            onValueChange={(v) => set({ style: v })}
          >
            <SelectTrigger id="style-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose style" />
            </SelectTrigger>
            <SelectContent>
              {STYLES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="indent-slider">Indent width: {settings.indent}</Label>
          <Slider
            id="indent-slider"
            min={1}
            max={6}
            step={1}
            value={[settings.indent]}
            onValueChange={(v) => set({ indent: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Label htmlFor="connector-input">Connector character</Label>
          <input
            id="connector-input"
            type="text"
            maxLength={2}
            value={settings.connector}
            onChange={(e) => set({ connector: e.target.value || '─' })}
            className="min-h-11 w-20 rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="show-connectors"
            checked={settings.showConnectors}
            onCheckedChange={(v) => set({ showConnectors: v })}
          />
          <Label htmlFor="show-connectors">Show connectors</Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="result-preview">Mind map preview</Label>
        <pre
          id="result-preview"
          className="max-h-72 overflow-auto rounded-md border border-border bg-background p-4 font-mono text-sm whitespace-pre-wrap"
        >
          {result || 'Your mind map will appear here.'}
        </pre>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          Download .txt
        </Button>
      </div>
    </div>
  )
}