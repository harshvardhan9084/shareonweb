'use client'

// JSON to SQL — converts JSON records into parameterized INSERT statements.
// All parsing and generation happens locally in this tab.

import { useCallback, useState } from 'react'
import { Database, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonToSqlTool() {
  const [value, setValue] = useState('')
  const [tableName, setTableName] = useState('my_table')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('json-to-sql', { tableName: 'my_table' })

  const generate = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    let records: Record<string, unknown>[]
    try {
      const parsed: unknown = JSON.parse(value)
      if (!Array.isArray(parsed)) {
        toast.error('Input must be a JSON array of objects.')
        return
      }
      records = parsed as Record<string, unknown>[]
      if (records.length === 0) {
        toast.error('The array is empty.')
        return
      }
      if (records.some((r) => typeof r !== 'object' || r === null || Array.isArray(r))) {
        toast.error('Every element must be a JSON object.')
        return
      }
    } catch {
      toast.error('Invalid JSON.')
      return
    }
    const fields = Object.keys(records[0])
    if (fields.length === 0) {
      toast.error('Records have no fields.')
      return
    }
    const table = (tableName.trim() || settings.tableName).replace(/[^a-zA-Z0-9_]/g, '_')
    const colList = fields.map((f) => `"${f.replace(/"/g, '""')}"`).join(', ')
    const lines = records.map((r) => {
      const vals = fields.map((f) => {
        const v = r[f]
        if (v === null || v === undefined) return 'NULL'
        if (typeof v === 'number') return String(v)
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
        return `?` // parameter placeholder
      })
      return `  (${vals.join(', ')})`
    })
    const out = `INSERT INTO ${table} (${colList}) VALUES\n${lines.join(',\n')};`
    setResult(out)
  }, [value, tableName, settings.tableName])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(result, safeFilename(`${tableName || 'insert'}.sql`), 'text/sql')
  }, [result, tableName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON array of objects</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='[{"id": 1, "name": "Alice"}, {"id": 2, "name": "Bob"}]'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="table-name">Table name</Label>
        <Input
          id="table-name"
          value={tableName}
          onChange={(e) => setTableName(e.target.value)}
          placeholder="my_table"
          className="min-h-11"
        />
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        <Database className="mr-2 h-4 w-4" />
        Generate SQL
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <TwoStepClear onClear={() => { setResult(''); setValue('') }} />
          </div>
        </div>
      )}
    </div>
  )
}