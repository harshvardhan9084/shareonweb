'use client'

// Code Case Converter — convert identifiers between snake_case, camelCase and
// CONST_CASE. Pure string parsing in the browser; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 'camel' }

type Target = 'camel' | 'snake' | 'const'

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function convertLine(line: string, target: Target): string {
  const words = splitWords(line)
  if (words.length === 0) return ''
  switch (target) {
    case 'camel':
      return words
        .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('')
    case 'snake':
      return words.map((w) => w.toLowerCase()).join('_')
    case 'const':
      return words.map((w) => w.toUpperCase()).join('_')
  }
}

export function StringCaseCodeTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('string-case-code', DEFAULTS)

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste an identifier first.')
      return
    }
    const lines = value.split(/\r?\n/)
    const out = lines.map((line) => convertLine(line, settings.target as Target)).join('\n')
    setResult(out)
  }, [value, settings.target])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'converted-cases.txt')
  }, [result])

  const clear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing you type is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="case-input">Identifiers (one per line)</Label>
        <Textarea
          id="case-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="myVariableName&#10;another_name&#10;THIRD_CONST"
          rows={5}
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 sm:w-56">
          <Label htmlFor="case-target">Target case</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
            <SelectTrigger id="case-target" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="camel">camelCase</SelectItem>
              <SelectItem value="snake">snake_case</SelectItem>
              <SelectItem value="const">CONST_CASE</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={clear}
          className="min-h-11 w-full sm:w-auto"
        />
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="case-result">Result</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                Download
              </Button>
            </div>
          </div>
          <Textarea
            id="case-result"
            value={result}
            readOnly
            rows={5}
            className="min-h-32 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
