'use client'

// Tailwind Class Sorter — sorts and deduplicates Tailwind class lists by layer
// order using a local priority map. Everything runs in this tab with plain
// browser APIs, so no class data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { removeUnknown: false }

const LAYER_ORDER = [
  'layout', 'flexbox', 'grid', 'spacing', 'sizing', 'typography',
  'backgrounds', 'borders', 'effects', 'filters', 'tables', 'transitions',
  'transforms', 'interactivity', 'svg', 'accessibility'
]

const LAYER_PATTERNS: Record<string, RegExp> = {
  layout: /^(block|inline|flex|grid|hidden|contents|absolute|relative|fixed|sticky|z-|top|right|bottom|left|inset|container|columns|break-)/,
  flexbox: /^(flex-|justify-|items-|content-|self-|order-|gap-)/,
  grid: /^(grid-|col-|row-|auto-)/,
  spacing: /^(p|m|space|divide|gap)-/,
  sizing: /^(w|h|min-w|min-h|max-w|max-h|size)-/,
  typography: /^(font-|text-|leading-|tracking-|align-|whitespace-|break-|truncate|italic|not-italic|underline|line-through|no-underline|uppercase|lowercase|capitalize|normal-case|indent-)/,
  backgrounds: /^(bg-|from-|via-|to-|bg-gradient)/,
  borders: /^(border|rounded|divide-|ring-|outline|shadow-)/,
  effects: /^(opacity-|mix-blend-|bg-blend-)/,
  filters: /^(filter|blur-|brightness-|contrast-|drop-shadow-|grayscale|hue-rotate-|invert|saturate-|sepia)/,
  tables: /^(border-collapse|border-separate|table-|caption-)/,
  transitions: /^(transition|duration-|ease-|delay-|animate-)/,
  transforms: /^(transform|scale-|rotate-|translate-|skew-|origin-)/,
  interactivity: /^(cursor-|pointer-events-|select-|resize-|scroll-|snap-|touch-|will-change-|appearance-|accent-|caret-|outline-none|scroll-m-|scroll-p-)/,
  svg: /^(fill-|stroke-|stroke-)/,
  accessibility: /^(sr-only|not-sr-only|focus-|focus-within-|focus-visible-|active-|hover-|visited-|motion-|group-|peer-)/
}

const ORDER_MAP = new Map(LAYER_ORDER.map((layer, i) => [layer, i]))

function getLayer(cls: string): number {
  for (const [layer, pattern] of Object.entries(LAYER_PATTERNS)) {
    if (pattern.test(cls)) return ORDER_MAP.get(layer) ?? 0
  }
  return LAYER_ORDER.length
}

export function TailwindShorthandTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'single' | 'multi'>('single')
  const [settings, set] = useToolSettings('tailwind-shorthand', DEFAULTS)

  const process = useCallback((text: string) => {
    const classes = text.split(/\s+/).filter(Boolean)
    if (classes.length === 0) return ''
    const seen = new Set<string>()
    const unique = classes.filter((cls) => {
      if (seen.has(cls)) return false
      seen.add(cls)
      return true
    })
    if (settings.removeUnknown) {
      return unique.filter((cls) => getLayer(cls) < LAYER_ORDER.length).sort((a, b) => getLayer(a) - getLayer(b)).join(' ')
    }
    return unique.sort((a, b) => getLayer(a) - getLayer(b)).join(' ')
  }, [settings.removeUnknown])

  const singleResult = useMemo(() => process(input), [input, process])

  const [multiInput, setMultiInput] = useState('')
  const [multiResults, setMultiResults] = useState<{ original: string; sorted: string }[]>([])

  const runMulti = useCallback(() => {
    const lines = multiInput.split(/\n+/).map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste at least one line of classes.')
      return
    }
    setMultiResults(lines.map((line) => ({ original: line, sorted: process(line) })))
  }, [multiInput, process])

  const downloadSingle = useCallback(() => {
    if (!singleResult) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([singleResult], { type: 'text/plain' }), 'tailwind-classes.txt')
  }, [singleResult])

  const downloadMulti = useCallback(() => {
    if (multiResults.length === 0) {
      toast.error('Run the sorter first.')
      return
    }
    const content = multiResults.map((r) => `${r.original}\n→ ${r.sorted}`).join('\n\n')
    downloadBlob(new Blob([content], { type: 'text/plain' }), 'tailwind-sorted.txt')
  }, [multiResults])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your class lists never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="mode">Mode</Label>
        <Select value={mode} onValueChange={(v) => setMode(v as 'single' | 'multi')}>
          <SelectTrigger id="mode" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="single">Single list</SelectItem>
            <SelectItem value="multi">Multiple lines</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <Label htmlFor="removeUnknown" className="text-sm font-medium">Remove unknown classes</Label>
        <input
          id="removeUnknown"
          type="checkbox"
          checked={settings.removeUnknown}
          onChange={(e) => set({ removeUnknown: e.target.checked })}
          className="h-5 w-5"
        />
      </div>

      {mode === 'single' ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="single-input">Class list</Label>
            <Input
              id="single-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. p-4 text-lg bg-blue-500 p-4"
              className="min-h-11"
            />
          </div>
          {singleResult && (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{singleResult}</code>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(singleResult)}>
                  Copy
                </Button>
              </div>
              <Button variant="outline" className="min-h-11" onClick={downloadSingle}>
                Download .txt
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="multi-input">One class list per line</Label>
            <Textarea
              id="multi-input"
              value={multiInput}
              onChange={(e) => setMultiInput(e.target.value)}
              placeholder={'p-4 text-lg\nflex items-center gap-2\nbg-red-500 text-white'}
              rows={5}
              className="min-h-32"
            />
          </div>
          <Button onClick={runMulti} className="min-h-11 w-full sm:w-auto">
            Sort lines
          </Button>
          {multiResults.length > 0 && (
            <div className="space-y-3">
              {multiResults.map((r, i) => (
                <div key={i} className="rounded-md border bg-background p-3 text-sm">
                  <p className="text-muted-foreground">Original:</p>
                  <code className="block break-all">{r.original}</code>
                  <p className="mt-2 text-muted-foreground">Sorted:</p>
                  <code className="block break-all">{r.sorted}</code>
                </div>
              ))}
              <Button variant="outline" className="min-h-11" onClick={downloadMulti}>
                Download all results
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
