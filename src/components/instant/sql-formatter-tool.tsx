'use client'

// SQL Formatter — formats SQL queries with keyword casing and indentation.
// Everything runs in this tab; no server involvement, no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SqlFormatterTool() {
  const [sql, setSql] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('sql-formatter', {
    upper: true,
    indent: '2',
  })

  const keywords = useMemo(() => new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
    'DELETE', 'CREATE', 'TABLE', 'ALTER', 'DROP', 'INDEX', 'VIEW', 'JOIN',
    'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON', 'GROUP', 'BY',
    'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'ALL', 'DISTINCT', 'AS',
    'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'LIKE', 'CASE', 'WHEN',
    'THEN', 'ELSE', 'END', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'DEFAULT',
    'CHECK', 'UNIQUE', 'ASC', 'DESC', 'EXISTS', 'WITH', 'RECURSIVE', 'CAST',
    'COALESCE', 'NULLIF', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP',
    'EXPLAIN', 'ANALYZE', 'TRUNCATE', 'GRANT', 'REVOKE', 'COMMIT', 'ROLLBACK',
    'BEGIN', 'TRANSACTION', 'SAVEPOINT', 'RELEASE', 'RETURNING', 'OVER',
    'PARTITION', 'LATERAL', 'ILIKE', 'SIMILAR', 'TO', 'MATCH', 'USING', 'NATURAL'
  ]), [])

  const formatSql = useCallback((input: string): string => {
    if (!input.trim()) return ''
    const indentUnit = ' '.repeat(settings.indent === '2' ? 2 : 4)
    const tokens = input.match(/('[^']*'|"[^"]*"|`[^`]*`|\b\w+\b|\S)/g) || []
    const lines: string[] = []
    let depth = 0
    let pendingNewline = false
    let lastToken = ''

    for (const token of tokens) {
      const upper = token.toUpperCase()
      const isKeyword = keywords.has(upper)
      const display = isKeyword
        ? (settings.upper ? upper : token.toLowerCase())
        : token

      if (upper === ')' || upper === ']') {
        depth = Math.max(0, depth - 1)
        pendingNewline = true
      }

      if (pendingNewline) {
        lines.push('')
        pendingNewline = false
      }

      if (upper === 'SELECT' || upper === 'FROM' || upper === 'WHERE' ||
          upper === 'GROUP' || upper === 'ORDER' || upper === 'HAVING' ||
          upper === 'LIMIT' || upper === 'OFFSET' || upper === 'VALUES' ||
          upper === 'SET' || upper === 'ON' || upper === 'JOIN' ||
          upper === 'INNER' || upper === 'LEFT' || upper === 'RIGHT' ||
          upper === 'FULL' || upper === 'CROSS' || upper === 'UNION' ||
          upper === 'AND' || upper === 'OR' || upper === 'WHEN' ||
          upper === 'ELSE' || upper === 'END' || upper === 'RETURNING' ||
          upper === 'USING') {
        if (lines.length > 0 && lines[lines.length - 1].trim() !== '') {
          lines.push('')
        }
        lines.push(indentUnit.repeat(depth) + display)
        lastToken = upper
        continue
      }

      if (upper === 'INSERT' || upper === 'UPDATE' || upper === 'DELETE' ||
          upper === 'CREATE' || upper === 'ALTER' || upper === 'DROP' ||
          upper === 'TRUNCATE' || upper === 'WITH' || upper === 'EXPLAIN' ||
          upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK' ||
          upper === 'GRANT' || upper === 'REVOKE') {
        if (lines.length > 0 && lines[lines.length - 1].trim() !== '') {
          lines.push('')
        }
        lines.push(indentUnit.repeat(depth) + display)
        lastToken = upper
        continue
      }

      if (upper === '(' || upper === '[') {
        const currentLine = lines[lines.length - 1] || ''
        if (currentLine.trim() !== '') {
          lines[lines.length - 1] = currentLine + ' ' + display
        } else {
          lines.push(indentUnit.repeat(depth) + display)
        }
        depth += 1
        pendingNewline = true
        lastToken = upper
        continue
      }

      if (upper === ',' || upper === ';') {
        const currentLine = lines[lines.length - 1] || ''
        lines[lines.length - 1] = currentLine + display
        if (upper === ';') {
          lines.push('')
        } else {
          pendingNewline = true
        }
        lastToken = upper
        continue
      }

      if (upper === 'IN' && lastToken === 'NOT') {
        const currentLine = lines[lines.length - 1] || ''
        lines[lines.length - 1] = currentLine + ' ' + display
        lastToken = upper
        continue
      }

      const currentLine = lines[lines.length - 1] || ''
      if (currentLine.trim() === '') {
        lines[lines.length - 1] = indentUnit.repeat(depth) + display
      } else if (currentLine.endsWith('(') || currentLine.endsWith('[')) {
        lines[lines.length - 1] = currentLine + display
      } else {
        lines[lines.length - 1] = currentLine + ' ' + display
      }
      lastToken = upper
    }

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  }, [keywords, settings.upper, settings.indent])

  const handleInputChange = useCallback((value: string) => {
    setSql(value)
    setResult(formatSql(value))
  }, [formatSql])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet — enter some SQL first.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter some SQL first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('formatted.sql'))
    toast.success('Downloaded formatted SQL.')
  }, [result])

  const handleClear = useCallback(() => {
    setSql('')
    setResult('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No SQL is sent anywhere." />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="keyword-case">Keyword casing</Label>
          <Select
            id="keyword-case"
            value={settings.upper ? 'upper' : 'lower'}
            onValueChange={(v) => setSettings({ upper: v === 'upper' })}
          >
            <option value="upper">UPPERCASE</option>
            <option value="lower">lowercase</option>
          </Select>
        </div>
        <div className="space-y-2 flex-1">
          <Label htmlFor="indent-width">Indentation</Label>
          <Select
            id="indent-width"
            value={settings.indent}
            onValueChange={(v) => setSettings({ indent: v })}
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sql-input">SQL query</Label>
        <Textarea
          id="sql-input"
          value={sql}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="SELECT id, name FROM users WHERE active = 1 ORDER BY name;"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none" disabled={!result}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none" disabled={!result}>
          <Download className="h-4 w-4" />
          Download
        </Button>
        <TwoStepClear onClear={handleClear} disabled={!sql} className="min-h-11 flex-1 sm:flex-none" />
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Formatted output</Label>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm leading-relaxed">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}