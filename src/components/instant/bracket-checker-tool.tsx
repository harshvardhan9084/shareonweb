'use client'

// Bracket Balance Checker — scans text for balanced brackets and quotes,
// flags the first mismatch with position, and offers copy/download. All local.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeQuotes: true }

interface PairCounts {
  '(': number
  ')': number
  '[': number
  ']': number
  '{': number
  '}': number
  '"': number
  "'": number
}

interface CheckResult {
  balanced: boolean
  char: string
  line: number
  col: number
  pairs: PairCounts
}

function checkBrackets(text: string, includeQuotes: boolean): CheckResult {
  const stack: { char: string; line: number; col: number }[] = []
  const pairs: PairCounts = { '(': 0, ')': 0, '[': 0, ']': 0, '{': 0, '}': 0, '"': 0, "'": 0 }
  const open: Record<string, string> = { ')': '(', ']': '[', '}': '{', '"': '"', "'": "'" }
  const close: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }
  let line = 1
  let col = 1
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '\n') {
      line++
      col = 1
      continue
    }
    if (ch in close) {
      pairs[ch as keyof PairCounts]++
      stack.push({ char: ch, line, col })
    } else if (ch in open) {
      pairs[ch as keyof PairCounts]++
      const top = stack[stack.length - 1]
      if (!top || top.char !== open[ch]) {
        return { balanced: false, char: ch, line, col, pairs }
      }
      stack.pop()
    }
    col++
  }
  if (stack.length > 0) {
    const top = stack[stack.length - 1]
    return { balanced: false, char: top.char, line: top.line, col: top.col, pairs }
  }
  return { balanced: true, char: '', line: 0, col: 0, pairs }
}

export function BracketCheckerTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<CheckResult | null>(null)
  const [settings, set] = useToolSettings('bracket-checker', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste or type some code or config first.')
      setResult(null)
      return
    }
    setResult(checkBrackets(text, settings.includeQuotes))
  }, [text, settings.includeQuotes])

  const downloadReport = useCallback(() => {
    if (!result) return
    const lines = [
      'Bracket Balance Report',
      '======================',
      `Status: ${result.balanced ? 'Balanced' : 'Unbalanced'}`,
      `First issue: ${result.balanced ? 'none' : `${result.char} at line ${result.line}, column ${result.col}`}`,
      'Pair counts:',
      ...Object.entries(result.pairs).map(([k, v]) => `  ${k}: ${v}`),
      '',
      'Generated locally in your browser.',
    ]
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain' }), 'bracket-report.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scanning happens in this tab with plain text parsing. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="source">Code or config</Label>
        <Textarea
          id="source"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setResult(null)
          }}
          placeholder="Paste your code or config here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Check balance</Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={() => { setText(''); setResult(null) }}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>
      {result && (
        <div className="space-y-3 rounded-md border border-border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.balanced ? 'default' : 'destructive'}>
              {result.balanced ? '✓ Balanced' : '✗ Unbalanced'}
            </Badge>
            {!result.balanced && (
              <span className="text-sm text-muted-foreground">
                First issue: <span className="font-mono font-semibold text-foreground">{result.char}</span> at line {result.line}, column {result.col}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {(Object.entries(result.pairs) as [keyof PairCounts, number][]).map(([k, v]) => (
              <span key={k} className="rounded bg-background px-2 py-1 font-mono text-muted-foreground">
                {k}: {v}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback([
              'Bracket Balance Report',
              `Status: ${result.balanced ? 'Balanced' : 'Unbalanced'}`,
              `First issue: ${result.balanced ? 'none' : `${result.char} at line ${result.line}, column ${result.col}`}`,
              `Pair counts: ${Object.entries(result.pairs).map(([k, v]) => `${k}=${v}`).join(', ')}`,
            ].join('\n'))}>
              Copy report
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadReport}>
              Download
            </Button>
          </div>
        </div>
      )}
      {!result && text.trim() && (
        <p className="text-sm text-muted-foreground">Click “Check balance” to run the check.</p>
      )}
    </div>
  )
}