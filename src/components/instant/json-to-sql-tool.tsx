'use client'

// JSON to SQL — turns an array of JSON objects into parameterized INSERT
// statements. Everything happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useFilePick, copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  table: 'users',
  placeholder: '$1' as '$1' | '?' | ':name',
}

type PlaceholderStyle = '$1' | '?' | ':name'

export function JsonToSqlTool() {
  const [jsonInput, setJsonInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-sql', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setJsonInput(text)
      toast.success('File loaded')
    }
    reader.readAsText(file)
  }, [])

  const { pick, input } = useFilePick('.json', false, false, handleFiles)

  const generate = useCallback(() => {
    if (!jsonInput.trim()) {
      toast.error('Paste JSON or pick a file first.')
      return
    }

    let data: unknown
    try {
      data = JSON.parse(jsonInput)
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      return
    }

    const records = Array.isArray(data) ? data : [data]
    if (records.length === 0) {
      toast.error('JSON array is empty.')
      return
    }

    const first = records[0]
    if (typeof first !== 'object' || first === null || Array.isArray(first)) {
      toast.error('JSON records must be objects.')
      return
    }

    const keys = Object.keys(first as Record<string, unknown>)
    if (keys.length === 0) {
      toast.error('JSON records have no columns.')
      return
    }

    const table = settings.table.trim() || 'users'
    const style = settings.placeholder
    const cols = keys.join(', ')

    const placeholderFor = (i: number) => {
      if (style === '$1') return `$${i + 1}`
      if (style === '?') return '?'
      return `:${keys[i]}`
    }

    const lines = records.map((rec) => {
      const row = rec as Record<string, unknown>
      const values = keys.map((k, i) => {
        const v = row[k]
        if (v === null || v === undefined) return 'NULL'
        if (typeof v === 'number') return String(v)
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
        if (typeof v === 'object') {
          const s = JSON.stringify(v)
          return `'${s.replace(/'/g, "''")}'`
        }
        return `'${String(v).replace(/'/g, "''")}'`
      })
      const ph = keys.map((_, i) => placeholderFor(i)).join(', ')
      return `INSERT INTO ${table} (${cols}) VALUES (${ph}) /* ${values.join(', ')} */;`
    })

    const out = lines.join('\n')
    setResult(out)
    if (!out) toast.error('Nothing generated.')
  }, [jsonInput, settings])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Generate SQL first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), `${settings.table || 'output'}.sql`)
  }, [result, settings.table])

  const outputFiles = useMemo(
    () => (result ? [{ name: `${settings.table || 'output'}.sql`, blob: new Blob([result], { type: 'text/plain' }) }] : []),
    [result, settings.table],
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your JSON is parsed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="json-input">JSON records</Label>
        <Textarea
          id="json-input"
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='[{"id": 1, "name": "Ada"}, {"id": 2, "name": "Grace"}]'
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="table-name">Table name</Label>
          <Input
            id="table-name"
            value={settings.table}
            onChange={(e) => set({ table: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="placeholder-style">Placeholder style</Label>
          <Select value={settings.placeholder} onValueChange={(v) => set({ placeholder: v as PlaceholderStyle })}>
            <SelectTrigger id="placeholder-style" className="min-h-11 w-full">
              <SelectValue placeholder="Choose style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="$1">PostgreSQL ($1)</SelectItem>
              <SelectItem value="?">MySQL / SQLite (?)</SelectItem>
              <SelectItem value=":name">Named (:name)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate SQL</Button>
        <Button variant="outline" onClick={pick} className="min-h-11">Pick JSON file</Button>
        {input}
        <Button variant="outline" onClick={download} className="min-h-11">Download .sql</Button>
        <Button variant="ghost" onClick={() => { setJsonInput(''); setResult('') }} className="min-h-11">Clear</Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Generated SQL</Label>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-mono text-xs">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy SQL</Button>
            <DownloadAllButton files={outputFiles} archiveName="json-to-sql.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
