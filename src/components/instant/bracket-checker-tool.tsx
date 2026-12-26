'use client'

// Bracket Balance Checker — scans text for balanced brackets, braces,
// parentheses, and quotes, reporting the first mismatch with location.
// All analysis happens in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const OPENERS: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
  '<': '>',
}

const CLOSERS: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
  '>': '<',
}

const QUOTES = new Set(['\'', '"', '`'])

interface Mismatch {
  line: number
  col: number
  expected: string
  found: string
  detail: string
}

function analyze(text: string): { balanced: boolean; mismatch?: Mismatch; pairs: number } {
  const stack: { char: string; line: number; col: number }[] = []
  let pairs = 0
  let inString: string | null = null
  let inLineComment = false
  let inBlockComment = false
  let line = 1
  let col = 1

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inLineComment) {
      if (ch === '\n') inLineComment = false
    } else if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false
        i++
        col++
      }
    } else if (inString) {
      if (ch === '\\') {
        i++
        col++
      } else if (ch === inString) {
        inString = null
      }
    } else {
      if (ch === '/' && next === '/') {
        inLineComment = true
        i++
        col++
      } else if (ch === '/' && next === '*') {
        inBlockComment = true
        i++
        col++
      } else if (QUOTES.has(ch)) {
        inString = ch
      } else if (OPENERS[ch]) {
        stack.push({ char: ch, line, col })
      } else if (CLOSERS[ch]) {
        const top = stack.pop()
        if (!top || top.char !== CLOSERS[ch]) {
          return {
            balanced: false,
            mismatch: {
              line,
              col,
              expected: top ? OPENERS[top.char] : 'nothing',
              found: ch,
              detail: top
                ? `Expected '${OPENERS[top.char]}' to close '${top.char}' opened at line ${top.line}, col ${top.col}`
                : `Unexpected closing '${ch}' with no matching opener`,
            },
            pairs,
          }
        }
        pairs++
      }
    }

    if (ch === '\n') {
      line++
      col = 1
    } else {
      col++
    }
  }

  if (inString) {
    return {
      balanced: false,
      mismatch: {
        line,
        col,
        expected: inString,
        found: 'end of input',
        detail: `Unclosed string starting with '${inString}'`,
      },
      pairs,
    }
  }

  if (stack.length > 0) {
    const top = stack[stack.length - 1]
    return {
      balanced: false,
      mismatch: {
        line: top.line,
        col: top.col,
        expected: OPENERS[top.char],
        found: 'end of input',
        detail: `Unclosed '${top.char}' opened at line ${top.line}, col ${top.col}`,
      },
      pairs,
    }
  }

  return { balanced: true, pairs }
}

export function BracketCheckerTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('bracket-checker', { includePairs: true })

  const result = useMemo(() => analyze(text), [text])

  const report = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some code first.')
      return ''
    }
    const lines = [
      'Bracket Balance Report',
      '======================',
      `Balanced: ${result.balanced ? 'YES' : 'NO'}`,
      `Paired groups: ${result.pairs}`,
    ]
    if (result.mismatch) {
      const m = result.mismatch
      lines.push(`Mismatch at line ${m.line}, col ${m.col}`)
      lines.push(`  Found: ${m.found}`)
      lines.push(`  Expected: ${m.expected}`)
      lines.push(`  Detail: ${m.detail}`)
    }
    return lines.join('\n')
  }, [text, result])

  const copyReport = useCallback(() => {
    const r = report()
    if (r) copyWithFeedback(r)
  }, [report])

  const downloadReport = useCallback(() => {
    const r = report()
    if (!r) return
    downloadBlob(new Blob([r], { type: 'text/plain' }), safeFilename('bracket-report.txt'))
  }, [report])

  const clear = useCallback(() => {
    setText('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="code-input">Code or config</Label>
        <Textarea
          id="code-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your code here…"
          className="min-h-40 font-mono"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={result.balanced ? 'default' : 'destructive'} className="min-h-11 px-3">
          {result.balanced ? '✓ Balanced' : '✗ Mismatch'}
        </Badge>
        {result.mismatch && (
          <Badge variant="outline" className="min-h-11 px-3">
            line {result.mismatch.line}, col {result.mismatch.col}
          </Badge>
        )}
        <Badge variant="outline" className="min-h-11 px-3">
          {result.pairs} paired
        </Badge>
      </div>
      {result.mismatch && (
        <p className="text-sm text-muted-foreground" role="status">
          {result.mismatch.detail}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={copyReport} disabled={!text.trim()} className="min-h-11">
          Copy report
        </Button>
        <Button onClick={downloadReport} disabled={!text.trim()} variant="outline" className="min-h-11">
          <Download className="mr-2 size-4" />
          Download
        </Button>
        <Button onClick={clear} disabled={!text} variant="ghost" className="min-h-11">
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}
