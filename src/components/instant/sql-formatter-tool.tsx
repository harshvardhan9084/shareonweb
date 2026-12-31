'use client'

// SQL Formatter — pretty-prints SQL queries with keyword casing and
// indentation options. Everything runs in the browser with plain text parsing.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  keywordCase: 'upper',
  indentStyle: 'spaces',
  indentWidth: 2,
}

const KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT',
  'OFFSET', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS',
  'ON', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'LIKE',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE',
  'ALTER', 'DROP', 'INDEX', 'VIEW', 'UNION', 'ALL', 'DISTINCT', 'CASE',
  'WHEN', 'THEN', 'ELSE', 'END', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'DEFAULT', 'UNIQUE', 'CHECK', 'CONSTRAINT', 'WITH', 'RECURSIVE', 'EXISTS',
  'CAST', 'COALESCE', 'NULLIF', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP',
]

const KEYWORD_SET = new Set(KEYWORDS)

function formatSql(sql: string, keywordCase: string, indentStyle: string, indentWidth: number): string {
  const indentUnit = indentStyle === 'tabs' ? '\t' : ' '.repeat(indentWidth)
  const tokens = sql.match(/\s+|'[^']*'|"[^"]*"|`[^`]*`|[^\s'"]+/g) || []
  let depth = 0
  let out = ''

  for (const raw of tokens) {
    if (/^\s+$/.test(raw)) continue
    const isString = raw.startsWith('\'') || raw.startsWith('"') || raw.startsWith('`')
    const upper = raw.toUpperCase()
    const isKeyword = !isString && KEYWORD_SET.has(upper)
    const token = isKeyword && keywordCase === 'upper' ? upper : isKeyword && keywordCase === 'lower' ? raw.toLowerCase() : raw

    if (token === ')') depth = Math.max(0, depth - 1)

    if (out && !out.endsWith('\n') && !out.endsWith(' ')) {
      out += ' '
    }

    if (token === '(') {
      out += token
      depth++
      out += '\n' + indentUnit.repeat(depth)
      continue
    }

    if (token === ')') {
      out += '\n' + indentUnit.repeat(depth) + token
      continue
    }

    if (token === ',') {
      out = out.replace(/\s+$/, '')
      out += token + '\n' + indentUnit.repeat(depth)
      continue
    }

    if (isKeyword && ['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS', 'UNION', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP', 'WITH'].includes(upper)) {
      if (out && !out.endsWith('\n')) out += '\n'
      out += indentUnit.repeat(depth) + token + '\n' + indentUnit.repeat(depth + 1)
      continue
    }

    if (isKeyword && ['AND', 'OR', 'ON', 'WHEN', 'THEN', 'ELSE', 'SET', 'VALUES', 'INTO'].includes(upper)) {
      out += '\n' + indentUnit.repeat(depth + 1) + token
      continue
    }

    out += token
  }

  return out.trim()
}

export function SqlFormatterTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('sql-formatter', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Enter a SQL query to format.')
      return
    }
    const formatted = formatSql(trimmed, settings.keywordCase, settings.indentStyle, settings.indentWidth)
    setResult(formatted)
  }, [input, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain' })
    downloadBlob(blob, 'formatted.sql')
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your SQL is parsed and formatted in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="keyword-case">Keyword casing</Label>
          <Select
            value={settings.keywordCase}
            onValueChange={(v: string) => set({ keywordCase: v })}
          >
            <SelectTrigger id="keyword-case" className="min-h-11">
              {settings.keywordCase === 'upper' ? 'UPPERCASE' : settings.keywordCase === 'lower' ? 'lowercase' : 'As typed'}
            </SelectTrigger>
            <SelectContent className="max-h-64">
            <SelectItem value="upper">UPPERCASE</SelectItem>
            <SelectItem value="lower">lowercase</SelectItem>
            <SelectItem value="none">As typed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="indent-style">Indent style</Label>
          <Select
            value={settings.indentStyle}
            onValueChange={(v: string) => set({ indentStyle: v })}
          >
            <SelectTrigger id="indent-style" className="min-h-11">
              {settings.indentStyle === 'tabs' ? 'Tabs' : 'Spaces'}
            </SelectTrigger>
            <SelectContent className="max-h-64">
            <SelectItem value="spaces">Spaces</SelectItem>
            <SelectItem value="tabs">Tabs</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.indentStyle === 'spaces' && (
          <div className="space-y-2">
            <Label htmlFor="indent-width">Indent width</Label>
            <Select
              value={String(settings.indentWidth)}
              onValueChange={(v: string) => set({ indentWidth: Number(v) })}
            >
              <SelectTrigger id="indent-width" className="min-h-11">
                {settings.indentWidth} spaces
              </SelectTrigger>
              <SelectContent className="max-h-64">
              <SelectItem value="2">2 spaces</SelectItem>
              <SelectItem value="4">4 spaces</SelectItem>
              <SelectItem value="8">8 spaces</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="sql-input">SQL query</Label>
        <Textarea
          id="sql-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="SELECT id, name FROM users WHERE active = 1 ORDER BY name;"
          className="min-h-40 font-mono"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Format</Button>
        <TwoStepClear
          question="Clear SQL input and result?"
          onErase={handleClear}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="sql-result">Formatted result</Label>
          <Textarea
            id="sql-result"
            value={result}
            readOnly
            className="min-h-40 font-mono"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .sql
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
