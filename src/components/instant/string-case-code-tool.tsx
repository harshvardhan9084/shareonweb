'use client'

// Code Case Converter — converts identifiers between snake_case, camelCase,
// and CONST_CASE. All parsing and formatting is done locally with plain
// string methods; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type CaseTarget = 'snake' | 'camel' | 'constant'

function splitWords(input: string): string[] {
  const trimmed = input.trim()
  if (!trimmed) return []
  return trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase())
}

function toCase(words: string[], target: CaseTarget): string {
  if (target === 'snake') return words.join('_')
  if (target === 'constant') return words.join('_').toUpperCase()
  return words
    .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('')
}

export function StringCaseCodeTool() {
  const [value, setValue] = useState('')
  const [target, setTarget] = useState<CaseTarget>('snake')
  const [settings, setSettings] = useToolSettings('string-case-code', { defaultTarget: 'snake' as CaseTarget })

  const words = useMemo(() => splitWords(value), [value])
  const result = useMemo(() => toCase(words, target), [words, target])

  const run = useCallback(() => {
    if (!words.length) {
      toast.error('Type a word or identifier first.')
      return
    }
    setTarget(settings.defaultTarget)
  }, [words.length, settings.defaultTarget])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('code-case-' + result))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="case-input">Identifier input</Label>
        <Input
          id="case-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. myVariableName or my_variable_name"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Target case</Label>
        <div className="flex flex-wrap gap-2">
          {(['snake', 'camel', 'constant'] as CaseTarget[]).map((c) => (
            <Button
              key={c}
              variant={target === c ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => setTarget(c)}
            >
              {c === 'snake' ? 'snake_case' : c === 'camel' ? 'camelCase' : 'CONST_CASE'}
            </Button>
          ))}
        </div>
      </div>

      <Button onClick={run} disabled={!value.trim()} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => copyWithFeedback(result)}
              aria-label="Copy result"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={handleDownload}
              aria-label="Download result"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {value && (
        <TwoStepClear
          onConfirm={handleClear}
          confirmLabel="Clear input"
          idleIcon={<Trash2 className="h-4 w-4" />}
          confirmIcon={<Check className="h-4 w-4" />}
        />
      )}
    </div>
  )
}
