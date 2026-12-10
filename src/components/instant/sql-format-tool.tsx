'use client'

// SQL Formatter — the installed sql-formatter library (v15) re-indents a
// query live as you type, with a 250 ms debounce so every keystroke does not
// re-tokenize. Dialect, indent width and keyword casing are control choices
// that persist; the SQL text itself never does. Errors are the library's own
// messages (it reports the offending position) shown as-is, honestly. All of
// it runs in this tab — there is no upload code on this page.

import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { format } from 'sql-formatter'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type Dialect = 'sql' | 'postgresql' | 'mysql' | 'sqlite' | 'mariadb' | 'bigquery'
type Indent = 2 | 4 | 'tab'

interface SqlFormatSettings {
  dialect: Dialect
  indent: Indent
  uppercase: boolean
}

const DEFAULTS: SqlFormatSettings = {
  dialect: 'sql',
  indent: 2,
  uppercase: true,
}

const DIALECTS: Array<{ id: Dialect; label: string }> = [
  { id: 'sql', label: 'Standard SQL' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'mariadb', label: 'MariaDB' },
  { id: 'bigquery', label: 'BigQuery' },
]

const INDENTS: Array<{ id: Indent; label: string }> = [
  { id: 2, label: '2 spaces' },
  { id: 4, label: '4 spaces' },
  { id: 'tab', label: 'Tab' },
]

const SAMPLE_SQL = `select c.id, c.name, count(o.id) as order_count, sum(o.total) as revenue from customers c left join orders o on o.customer_id = c.id where o.placed_at >= '2026-01-01' and c.region in ('emea', 'apac') group by c.id, c.name having count(o.id) > 2 order by revenue desc limit 20;`

// ---------------------------------------------------------------- component --

export function SqlFormatTool() {
  const [settings, set] = useToolSettings<SqlFormatSettings>('sqlformat', DEFAULTS)
  const { dialect, indent, uppercase } = settings
  const [input, setInput] = useState('')
  // The formatted text is state, not a render-time computation: the effect
  // below fills it inside a 250 ms timer callback (never in the effect body),
  // so typing stays smooth and the timer is cancelled on every change and on
  // unmount.
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (input.trim() === '') {
        setOutput('')
        setError('')
        return
      }
      try {
        setOutput(
          format(input, {
            language: dialect,
            tabWidth: indent === 'tab' ? 2 : indent,
            useTabs: indent === 'tab',
            keywordCase: uppercase ? 'upper' : 'preserve',
          }),
        )
        setError('')
      } catch (e) {
        setOutput('')
        setError(e instanceof Error ? e.message : 'The formatter could not parse this input.')
      }
    }, 250)
    return () => window.clearTimeout(t)
  }, [input, dialect, indent, uppercase])

  const stats = useMemo(() => {
    if (!output) return null
    const lines = output.split('\n').length
    return { inChars: input.length, outChars: output.length, lines }
  }, [output, input])

  const copy = async () => {
    if (!output) return
    const ok = await copyWithFeedback(output)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } else {
      toast.error('Copy failed — select the formatted SQL and copy it manually.')
    }
  }

  const download = () => {
    if (!output) return
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), safeFilename('formatted-query.sql', 'formatted-query.sql'))
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Format options">
          <div className="flex items-center gap-2">
            <Label htmlFor="sql-format-dialect" className="text-xs text-muted-foreground">Dialect</Label>
            <select
              id="sql-format-dialect"
              data-testid="sql-format-dialect"
              value={dialect}
              onChange={(e) => set({ dialect: e.target.value as Dialect })}
              className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
            >
              {DIALECTS.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Indent width">
            <span className="text-xs text-muted-foreground">Indent</span>
            {INDENTS.map((i) => (
              <button
                key={String(i.id)}
                type="button"
                data-testid={`sql-format-indent-${String(i.id)}`}
                aria-pressed={indent === i.id}
                onClick={() => set({ indent: i.id })}
                className={cn(
                  'min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors',
                  indent === i.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                )}
              >
                {i.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={uppercase}
              onCheckedChange={(v) => set({ uppercase: v })}
              aria-label="Uppercase keywords"
              data-testid="sql-format-uppercase"
            />
            <span>Uppercase keywords</span>
          </label>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor="sql-format-input">Paste your SQL</Label>
            <PasteButton target="SQL input" onPaste={setInput} />
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="sql-format-sample" onClick={() => setInput(SAMPLE_SQL)}>
              Try a sample
            </Button>
          </div>
          <Textarea
            id="sql-format-input"
            data-testid="sql-format-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="select * from where it gets interesting…"
            rows={7}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{input.length.toLocaleString('en-US')} chars</p>
          {input.length > 2_000_000 && (
            <p role="alert" data-testid="sql-format-too-large" className="mt-2 text-sm text-destructive">
              This input is over the 2 MB cap ({input.length.toLocaleString('en-US')} chars) — re-tokenizing that much SQL in one tab
              would stall the page. Split the script and format it in pieces.
            </p>
          )}
        </div>

        <PrivacyStrip detail="Formatting runs in this tab with the sql-formatter library — nothing is uploaded, there is no upload code on this page. Only your panel choices (dialect, indent, keyword casing) persist in this browser as sow-sqlformat-settings-v1; the tool never stores the data itself, everything runs in this tab." />
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3" data-testid="sql-format-error">
          <p role="alert" className="text-sm text-destructive">{error}</p>
          <p className="mt-1 text-xs text-muted-foreground">This is the formatter library's own parse error, passed on unchanged.</p>
        </div>
      ) : output ? (
        <div className="rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Formatted</h2>
            {stats && (
              <p data-testid="sql-format-stats" role="status" aria-live="polite" className="text-xs tabular-nums text-muted-foreground">
                {stats.inChars.toLocaleString('en-US')} chars in → {stats.outChars.toLocaleString('en-US')} chars out · {stats.lines.toLocaleString('en-US')} lines
              </p>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="sql-format-copy" onClick={copy}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="sql-format-download" onClick={download}>
                <Download className="size-3.5" aria-hidden="true" />
                Download .sql
              </Button>
            </div>
          </div>
          <pre
            data-testid="sql-format-output"
            role="status"
            tabIndex={0}
            aria-label="Formatted SQL, scrollable"
            className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
          >{output}</pre>
        </div>
      ) : (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste a query — the formatted result appears about a quarter-second after you stop typing, computed in this tab.
        </p>
      )}
    </div>
  )
}
