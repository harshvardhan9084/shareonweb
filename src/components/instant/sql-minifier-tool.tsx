'use client'

// SQL Minifier — compresses SQL to a single line while safely preserving
// string literals. Runs entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { removeComments: true }

function minifySql(sql: string, removeComments: boolean): string {
  // Step 1: strip comments (line and block) while preserving strings.
  let cleaned = ''
  let i = 0
  let inSingle = false
  let inDouble = false
  let inBacktick = false
  let inLineComment = false
  let inBlockComment = false

  while (i < sql.length) {
    const ch = sql[i]
    const next = sql[i + 1]

    if (inLineComment) {
      if (ch === '\n') inLineComment = false
      i++
      continue
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false
        i += 2
      } else {
        i++
      }
      continue
    }
    if (inSingle) {
      cleaned += ch
      if (ch === '\\' && next) {
        cleaned += next
        i += 2
        continue
      }
      if (ch === "'") inSingle = false
      i++
      continue
    }
    if (inDouble) {
      cleaned += ch
      if (ch === '\\' && next) {
        cleaned += next
        i += 2
        continue
      }
      if (ch === '"') inDouble = false
      i++
      continue
    }
    if (inBacktick) {
      cleaned += ch
      if (ch === '`') inBacktick = false
      i++
      continue
    }

    if (removeComments && ch === '-' && next === '-') {
      inLineComment = true
      i += 2
      continue
    }
    if (removeComments && ch === '/' && next === '*') {
      inBlockComment = true
      i += 2
      continue
    }
    if (ch === "'") {
      inSingle = true
      cleaned += ch
      i++
      continue
    }
    if (ch === '"') {
      inDouble = true
      cleaned += ch
      i++
      continue
    }
    if (ch === '`') {
      inBacktick = true
      cleaned += ch
      i++
      continue
    }

    // Collapse whitespace runs to a single space.
    if (/\s/.test(ch)) {
      if (cleaned.length && !/\s/.test(cleaned[cleaned.length - 1])) {
        cleaned += ' '
      }
      i++
      continue
    }

    cleaned += ch
    i++
  }

  // Step 2: trim and collapse internal spaces around punctuation.
  let result = cleaned.trim().replace(/\s*([,;()])\s*/g, '$1')
  // Remove spaces after opening parentheses and before closing.
  result = result.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
  return result
}

export function SqlMinifierTool() {
  const [sql, setSql] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('sql-minifier', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = sql.trim()
    if (!trimmed) {
      toast.error('Paste or type some SQL first.')
      return
    }
    const out = minifySql(trimmed, settings.removeComments)
    setResult(out)
  }, [sql, settings.removeComments])

  const handlePaste = useCallback((text: string) => {
    setSql(text)
    const out = minifySql(text.trim(), settings.removeComments)
    if (text.trim()) setResult(out)
  }, [settings.removeComments])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your SQL never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="sql-input">SQL input</Label>
        <Textarea
          id="sql-input"
          value={sql}
          onChange={(e) => {
            setSql(e.target.value)
            if (e.target.value.trim()) {
              setResult(minifySql(e.target.value, settings.removeComments))
            } else {
              setResult('')
            }
          }}
          placeholder="SELECT * FROM users WHERE name = 'Alice'; -- comment"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Minify</Button>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={settings.removeComments}
            onChange={(e) => set({ removeComments: e.target.checked })}
            className="h-4 w-4"
          />
          Remove comments
        </label>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Minified result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">
              {result}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <DownloadAllButton
              files={[{ name: 'minified.sql', blob: new Blob([result], { type: 'text/plain' }) }]}
              archiveName="minified-sql.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
