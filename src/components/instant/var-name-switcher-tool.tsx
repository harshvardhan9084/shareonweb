'use client'

// Variable Name Switcher — converts a list of variable names between
// camelCase, snake_case, kebab-case, and CONSTANT_CASE.
// All conversion happens locally in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { CaseSensitive, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type CaseStyle = 'camel' | 'snake' | 'kebab' | 'const'

const CASE_OPTIONS: { value: CaseStyle; label: string }[] = [
  { value: 'camel', label: 'camelCase' },
  { value: 'snake', label: 'snake_case' },
  { value: 'kebab', label: 'kebab-case' },
  { value: 'const', label: 'CONSTANT_CASE' },
]

function splitWords(name: string): string[] {
  const cleaned = name.replace(/[^a-zA-Z0-9]+/g, ' ').trim()
  if (!cleaned) return []
  return cleaned
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
}

function convertName(name: string, style: CaseStyle): string {
  const words = splitWords(name)
  if (words.length === 0) return name.trim()

  switch (style) {
    case 'camel':
      return words
        .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join('')
    case 'snake':
      return words.join('_')
    case 'kebab':
      return words.join('-')
    case 'const':
      return words.join('_').toUpperCase()
  }
}

export function VarNameSwitcherTool() {
  const [input, setInput] = useState('')
  const [style, setStyle] = useState<CaseStyle>('camel')

  const [settings, setSettings] = useToolSettings('var-name-switcher', {
    style: 'camel' as CaseStyle,
  })

  const applyStyle = useCallback(
    (s: CaseStyle) => {
      setStyle(s)
      settings.style = s
    },
    [settings],
  )

  const output = useMemo(() => {
    const lines = input.split('\n')
    return lines.map((line) => convertName(line, style)).join('\n')
  }, [input, style])

  const handleDownload = useCallback(() => {
    if (!output.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    const filename = safeFilename('variable-names-' + style + '.txt')
    downloadBlob(output, filename, 'text/plain')
  }, [output, style])

  const handleCopy = useCallback(() => {
    if (!output.trim()) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  const handleClear = useCallback(() => {
    setInput('')
    toast.success('Cleared input and output.')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversion happens locally in your browser — no code is ever sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="var-input">Variable names (one per line)</Label>
          <Textarea
            id="var-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={'userName\nuser_id\napi-key\nMAX_COUNT'}
            className="min-h-32 font-mono text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="var-style">Target style</Label>
          <Select value={style} onValueChange={(v) => applyStyle(v as CaseStyle)}>
            <SelectTrigger id="var-style" className="min-h-11">
              <SelectValue placeholder="Choose a style" />
            </SelectTrigger>
            <SelectContent>
              {CASE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="space-y-2 pt-4">
            <Label htmlFor="var-output">Converted output</Label>
            <Textarea
              id="var-output"
              value={output}
              readOnly
              className="min-h-32 font-mono text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={handleCopy}
          className="min-h-11 gap-2"
          disabled={!output.trim()}
        >
          <Copy className="h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="min-h-11 gap-2"
          disabled={!output.trim()}
        >
          <Download className="h-4 w-4" />
          Download
        </Button>
        <TwoStepClear onClear={handleClear} />
      </div>

      <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
        <p className="flex items-center gap-2 font-medium text-foreground">
          <CaseSensitive className="h-4 w-4" />
          How it works
        </p>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Each line is split into words on case boundaries, underscores, hyphens, and spaces.</li>
          <li>Words are re-joined using the style you picked.</li>
          <li>Non-alphanumeric characters between words are dropped.</li>
        </ol>
      </div>
    </div>
  )
}