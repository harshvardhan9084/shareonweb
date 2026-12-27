'use client'

// Regex AST Viewer — parses a regular expression into an interactive AST tree,
// highlights matches in sample text, and exports the tree as JSON. All parsing
// and matching happens on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { flags: 'g' }

interface AstNode {
  type: string
  text: string
  start: number
  children?: AstNode[]
  quantifier?: string
}

function parseRegex(pattern: string): AstNode {
  const root: AstNode = { type: 'Pattern', text: pattern, start: 0, children: [] }
  const stack: AstNode[] = [root]
  let i = 0
  while (i < pattern.length) {
    const ch = pattern[i]
    const top = stack[stack.length - 1]
    if (ch === '(') {
      const node: AstNode = { type: 'Group', text: '(', start: i, children: [] }
      top.children!.push(node)
      stack.push(node)
      i++
    } else if (ch === ')') {
      if (stack.length > 1) stack.pop()
      top.text = pattern.slice(top.start, i + 1)
      i++
    } else if (ch === '[') {
      let j = i + 1
      while (j < pattern.length && pattern[j] !== ']') j++
      if (j >= pattern.length) j = pattern.length - 1
      top.children!.push({ type: 'CharacterClass', text: pattern.slice(i, j + 1), start: i })
      i = j + 1
    } else if (ch === '\\') {
      const text = i + 1 < pattern.length ? pattern.slice(i, i + 2) : ch
      const type = /[1-9]/.test(pattern[i + 1] || '') ? 'Backreference' : 'Escape'
      top.children!.push({ type, text, start: i })
      i += text.length
    } else if (ch === '|') {
      top.children!.push({ type: 'Alternation', text: '|', start: i })
      i++
    } else if (ch === '^' || ch === '$') {
      top.children!.push({ type: 'Anchor', text: ch, start: i })
      i++
    } else if ('*+?'.includes(ch)) {
      const prev = top.children![top.children!.length - 1]
      if (prev) {
        prev.quantifier = ch
        prev.text += ch
      }
      i++
    } else if (ch === '{') {
      let j = i + 1
      while (j < pattern.length && pattern[j] !== '}') j++
      if (j >= pattern.length) j = pattern.length - 1
      const prev = top.children![top.children!.length - 1]
      if (prev) {
        prev.quantifier = pattern.slice(i, j + 1)
        prev.text += prev.quantifier
      }
      i = j + 1
    } else {
      top.children!.push({ type: 'Literal', text: ch, start: i })
      i++
    }
  }
  return root
}

function findError(pattern: string): { index: number; message: string } | null {
  let depth = 0
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]
    if (ch === '(') {
      depth++
      if (pattern[i + 1] === '?') {
        if (!'imsu'.includes(pattern[i + 2] || '')) {
          return { index: i, message: 'Invalid group modifier' }
        }
      }
    } else if (ch === ')') {
      depth--
      if (depth < 0) return { index: i, message: 'Unmatched closing parenthesis' }
    } else if (ch === '[') {
      let j = i + 1
      while (j < pattern.length && pattern[j] !== ']') j++
      if (j >= pattern.length) return { index: i, message: 'Unterminated character class' }
      i = j
    } else if (ch === '\\') {
      if (i + 1 >= pattern.length) return { index: i, message: 'Trailing backslash' }
      i++
    }
  }
  if (depth > 0) return { index: pattern.length - 1, message: 'Unclosed group' }
  return null
}

function AstTree({ node, depth }: { node: AstNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2)
  const hasChildren = node.children && node.children.length > 0
  return (
    <div className="ml-4">
      <div className="flex items-center gap-2 py-1">
        <button
          type="button"
          onClick={() => hasChildren && setOpen(!open)}
          className={`min-h-11 min-w-11 rounded-md border px-2 text-sm ${hasChildren ? 'cursor-pointer hover:bg-muted' : 'cursor-default opacity-40'}`}
          aria-label={hasChildren ? (open ? 'Collapse node' : 'Expand node') : `${node.type} node`}
        >
          {hasChildren ? (open ? '−' : '+') : '•'}
        </button>
        <Badge variant="outline" className="font-mono text-xs">{node.type}</Badge>
        <code className="text-sm break-all">{node.text}</code>
        {node.quantifier && <Badge className="text-xs">*{node.quantifier}</Badge>}
      </div>
      {open && hasChildren && node.children!.map((child, idx) => (
        <AstTree key={idx} node={child} depth={depth + 1} />
      ))}
    </div>
  )
}

export function RegexAstViewerTool() {
  const [pattern, setPattern] = useState('(ab|cd)+[0-9]?')
  const [sample, setSample] = useState('ab12 cd34 ab')
  const [settings, set] = useToolSettings('regex-ast-viewer', DEFAULTS)

  const error = useMemo(() => findError(pattern), [pattern])

  const ast = useMemo(() => {
    if (error) return null
    try {
      return parseRegex(pattern)
    } catch {
      return null
    }
  }, [pattern, error])

  const matches = useMemo(() => {
    if (error || !pattern) return []
    try {
      const regex = new RegExp(pattern, settings.flags)
      const out: { start: number; end: number }[] = []
      let m: RegExpExecArray | null
      while ((m = regex.exec(sample)) !== null) {
        out.push({ start: m.index, end: m.index + m[0].length })
        if (m[0].length === 0) regex.lastIndex++
        if (!settings.flags.includes('g')) break
      }
      return out
    } catch {
      return []
    }
  }, [pattern, sample, settings.flags, error])

  const exportJson = useCallback(() => {
    if (!ast) {
      toast.error('Fix the regex error first.')
      return
    }
    const blob = new Blob([JSON.stringify(ast, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'regex-ast.json')
  }, [ast])

  const renderSample = (): ReactNode => {
    if (matches.length === 0) return <span>{sample}</span>
    const parts: ReactNode[] = []
    let last = 0
    matches.forEach((m, i) => {
      parts.push(<span key={`t${i}`}>{sample.slice(last, m.start)}</span>)
      parts.push(<mark key={`m${i}`} className="bg-yellow-200 rounded px-0.5">{sample.slice(m.start, m.end)}</mark>)
      last = m.end
    })
    parts.push(<span key="end">{sample.slice(last)}</span>)
    return <>{parts}</>
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your regex and sample text are parsed entirely in this tab — nothing leaves your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="regex-pattern">Regular Expression</Label>
          <Input
            id="regex-pattern"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="min-h-11 font-mono"
            placeholder="e.g. (ab|cd)+[0-9]?"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="regex-flags">Flags</Label>
          <Select value={settings.flags} onValueChange={(v) => set({ flags: v })}>
            <SelectTrigger id="regex-flags" className="min-h-11 w-full">
              <span>{settings.flags}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>
      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3">
          <p className="text-sm font-medium text-destructive">Error at position {error.index + 1}: {error.message}</p>
          <p className="mt-1 font-mono text-xs">
            {pattern.slice(0, error.index)}
            <span className="bg-destructive text-white px-1 rounded">{pattern[error.index] || ' '}</span>
            {pattern.slice(error.index + 1)}
          </p>
        </div>
      )}
      {ast && !error && (
        <>
          <div className="rounded-md border p-4">
            <h3 className="mb-2 text-sm font-medium">AST Tree</h3>
            <AstTree node={ast} depth={0} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportJson} variant="outline" className="min-h-11">Export JSON</Button>
          </div>
        </>
      )}
      <Separator />
      <div className="space-y-2">
        <Label htmlFor="regex-sample">Sample Text</Label>
        <Textarea
          id="regex-sample"
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          rows={4}
          className="min-h-11 font-mono"
        />
        <div className="rounded-md border bg-muted/50 p-3 text-sm whitespace-pre-wrap">
          {renderSample()}
        </div>
        <p className="text-xs text-muted-foreground">
          {matches.length} match{matches.length === 1 ? '' : 'es'} found
        </p>
      </div>
    </div>
  )
}