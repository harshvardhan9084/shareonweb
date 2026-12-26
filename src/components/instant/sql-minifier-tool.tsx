'use client'

// SQL Minifier — compresses SQL to a single line while safely keeping
// string literals and quoted identifiers intact. All processing happens
// right in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SqlMinifierTool() {
  const [input, setInput] = useState('')
  const settings = useToolSettings('sow-sql-minifier-settings-v1', { removeComments: true })

  const minify = useCallback((sql: string, removeComments: boolean): string => {
    if (!sql.trim()) return ''
    let out = ''
    let i = 0
    const n = sql.length
    let inString = false
    let stringChar = ''
    let inLineComment = false
    let inBlockComment = false
    let pendingSpace = false
    let lastChar = ''

    const push = (ch: string) => {
      out += ch
      lastChar = ch
    }

    const pushSpace = () => {
      if (!pendingSpace && out.length > 0 && !/\s$/.test(out)) {
        out += ' '
        pendingSpace = true
      }
    }

    while (i < n) {
      const ch = sql[i]
      const next = sql[i + 1]

      // inside string literal
      if (inString) {
        push(ch)
        if (ch === '\\' && next) {
          push(next)
          i += 2
          continue
        }
        if (ch === stringChar) {
          inString = false
        }
        i++
        continue
      }

      // line comment
      if (inLineComment) {
        if (ch === '\n') {
          inLineComment = false
          pushSpace()
        }
        i++
        continue
      }

      // block comment
      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false
          i += 2
          pushSpace()
        } else {
          i++
        }
        continue
      }

      // start line comment
      if (removeComments && ch === '-' && next === '-') {
        inLineComment = true
        i += 2
        continue
      }

      // start block comment
      if (removeComments && ch === '/' && next === '*') {
        inBlockComment = true
        i += 2
        continue
      }

      // start string
      if (ch === '\'' || ch === '"') {
        inString = true
        stringChar = ch
        pushSpace()
        push(ch)
        i++
        continue
      }

      // whitespace
      if (/\s/.test(ch)) {
        pushSpace()
        i++
        continue
      }

      // punctuation — no space before
      if ('(),;'.includes(ch)) {
        out = out.replace(/\s+$/, '')
        pendingSpace = false
        push(ch)
        i++
        continue
      }

      // operators and other chars
      pushSpace()
      push(ch)
      i++
    }

    return out.trim()
  }, [])

  const result = useMemo(() => minify(input, settings.removeComments), [input, minify, settings.removeComments])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet. Paste some SQL first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('minified.sql'))
  }, [result])

  const originalSize = input.length
  const minifiedSize = result.length
  const saved = originalSize > 0 ? Math.round(((originalSize - minifiedSize) / originalSize) * 100) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No SQL is ever sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="sql-input">SQL input</Label>
        <Textarea
          id="sql-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="SELECT id, name FROM users WHERE ..."
          className="min-h-40 font-mono text-sm"
        />
      </div>

      {input.trim() && (
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="min-h-6">
            {saved}% smaller
          </Badge>
          <Badge variant="outline" className="min-h-6">
            {originalSize.toLocaleString()} → {minifiedSize.toLocaleString()} chars
          </Badge>
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <Label htmlFor="sql-output">Minified output</Label>
          <div className="rounded-md border bg-background p-3">
            <code id="sql-output" className="block break-all font-mono text-sm leading-relaxed">
              {result}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}

      {!input.trim() && (
        <p className="text-sm text-muted-foreground">
          Paste your SQL above to see it minified instantly.
        </p>
      )}
    </div>
  )
}
