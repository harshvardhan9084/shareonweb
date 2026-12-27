'use client'

// SQL Escape — escapes strings for SQL literals per dialect.
// This is a pure text transformation done locally; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { dialect: 'mysql' }

function escapeForDialect(input: string, dialect: string): string {
  if (dialect === 'mysql') {
    return input.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\0/g, '\\0')
  }
  if (dialect === 'postgres') {
    return input.replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\0/g, '\\0')
  }
  if (dialect === 'sqlite') {
    return input.replace(/'/g, "''")
  }
  if (dialect === 'sqlserver') {
    return input.replace(/'/g, "''")
  }
  return input
}

export function SqlEscapeTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('sql-escape', DEFAULTS)

  const run = useCallback(() => {
    if (!value) {
      toast.error('Type or paste a string to escape first.')
      setResult('')
      return
    }
    setResult(escapeForDialect(value, settings.dialect))
  }, [value, settings.dialect])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The text you type is processed only on this device." />
      <div className="space-y-2">
        <Label htmlFor="sql-input">String to escape</Label>
        <Input
          id="sql-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. It's a test — with a backslash \\ and newline"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dialect-select">SQL dialect</Label>
        <Select value={settings.dialect} onValueChange={(v) => set({ dialect: v })}>
          <SelectTrigger id="dialect-select" className="min-h-11 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mysql">MySQL</SelectItem>
            <SelectItem value="postgres">PostgreSQL</SelectItem>
            <SelectItem value="sqlite">SQLite</SelectItem>
            <SelectItem value="sqlserver">SQL Server</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Escape</Button>
        <TwoStepClear
          question="Clear the input and result?"
          onErase={handleClear}
          className="min-h-11 w-full sm:w-auto"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="sql-escape-result">Escaped result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm min-h-11">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}