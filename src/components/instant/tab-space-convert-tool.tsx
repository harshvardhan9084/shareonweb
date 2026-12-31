'use client'

// Tabs to Spaces — converts indentation between tabs and spaces at any width.
// All conversion happens locally with string manipulation; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  direction: 'tab-to-space' as 'tab-to-space' | 'space-to-tab',
  width: 4,
}

function convertIndent(input: string, direction: string, width: number): string {
  if (!input) return ''
  const lines = input.split('\n')
  const tabStr = ' '.repeat(width)
  return lines
    .map((line) => {
      const match = line.match(/^[ \t]*/)
      if (!match) return line
      const indent = match[0]
      let converted: string
      if (direction === 'tab-to-space') {
        converted = indent.replace(/\t/g, tabStr)
      } else {
        // spaces to tabs: count leading spaces, convert in chunks of width
        const spaceCount = (indent.match(/ /g) || []).length
        const tabs = Math.floor(spaceCount / width)
        const remainder = spaceCount % width
        converted = '\t'.repeat(tabs) + ' '.repeat(remainder)
      }
      return converted + line.slice(indent.length)
    })
    .join('\n')
}

export function TabSpaceConvertTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('tab-space-convert', DEFAULTS)

  const output = useMemo(() => convertIndent(input, settings.direction, settings.width), [input, settings.direction, settings.width])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'converted.txt')
  }, [output])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your code is processed in this tab and never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="direction-select">Direction</Label>
          <Select
            value={settings.direction}
            onValueChange={(v) => set({ direction: v as 'tab-to-space' | 'space-to-tab' })}
          >
            <SelectTrigger id="direction-select" className="min-h-11 w-full">
              <span>{settings.direction === 'tab-to-space' ? 'Tabs → Spaces' : 'Spaces → Tabs'}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="width-select">Tab width</Label>
          <Select
            value={String(settings.width)}
            onValueChange={(v) => set({ width: Number(v) })}
          >
            <SelectTrigger id="width-select" className="min-h-11 w-full">
              <span>{settings.width} spaces</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="input-area">Input code</Label>
          <TwoStepClear onErase={() => setInput('')} question="Clear input?" />
        </div>
        <Textarea
          id="input-area"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste code with tabs or spaces here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="output-area">Output</Label>
        <Textarea
          id="output-area"
          value={output}
          readOnly
          placeholder="Converted code appears here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          Download
        </Button>
      </div>
    </div>
  )
}
