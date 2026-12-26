'use client'

// SQL Escape — escapes a string for a SQL literal in four common dialects.
// All escaping logic runs locally in the browser; no input ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Dialect = 'mysql' | 'postgres' | 'sqlserver' | 'sqlite'

const DIALECTS: { value: Dialect; label: string }[] = [
  { value: 'mysql', label: 'MySQL' },
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'sqlserver', label: 'SQL Server' },
  { value: 'sqlite', label: 'SQLite' },
]

function escapeSql(input: string, dialect: Dialect): string {
  switch (dialect) {
    case 'mysql':
      return input
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\0/g, '\\0')
        .replace(/\x1a/g, '\\Z')
    case 'postgres':
      return input.replace(/'/g, "''")
    case 'sqlserver':
      return input.replace(/'/g, "''")
    case 'sqlite':
      return input.replace(/'/g, "''")
  }
}

export function SqlEscapeTool() {
  const [value, setValue] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('sql-escape', { dialect: 'mysql' as Dialect })

  const dialect = settings.dialect

  const result = useMemo(() => escapeSql(value, dialect), [value, dialect])

  const handleDialectChange = useCallback(
    (next: string) => {
      setSettings({ dialect: next as Dialect })
    },
    [settings],
  )

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — enter some text first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter some text first.')
      return
    }
    const filename = safeFilename(`escaped-${dialect}.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, dialect])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Escaping happens locally in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="sql-input">String to escape</Label>
        <Input
          id="sql-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={'e.g. O\'Reilly\'s "rock" song'}
          className="min-h-11 font-mono"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="sql-dialect">Dialect</Label>
        <Select value={dialect} onValueChange={handleDialectChange}>
          <SelectTrigger id="sql-dialect" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Select dialect" />
          </SelectTrigger>
          <SelectContent>
            {DIALECTS.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Escaped result</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <code className="min-h-11 flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">
            {result || '…'}
          </code>
          <div className="flex flex-row gap-2 sm:flex-col">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <TwoStepClear onClear={handleClear} label="Clear all" />
      </div>
    </div>
  )
}