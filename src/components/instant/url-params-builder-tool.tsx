'use client'

// Query Builder — build a URL with query parameters from key-value rows.
// All encoding happens in the browser; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Row {
  key: string
  value: string
}

const DEFAULTS = {}

export function UrlParamsBuilderTool() {
  const [baseUrl, setBaseUrl] = useState('')
  const [rows, setRows] = useState<Row[]>([{ key: '', value: '' }])
  const [settings] = useToolSettings('url-params-builder', DEFAULTS)

  const updateRow = useCallback((index: number, field: keyof Row, value: string) => {
    setRows(prev => prev.map((row, i) => i === index ? { ...row, [field]: value } : row))
  }, [])

  const addRow = useCallback(() => {
    setRows(prev => [...prev, { key: '', value: '' }])
  }, [])

  const removeRow = useCallback((index: number) => {
    setRows(prev => prev.length > 1 ? prev.filter((_, i) => i !== index) : prev)
  }, [])

  const clearAll = useCallback(() => {
    setRows([{ key: '', value: '' }])
    setBaseUrl('')
  }, [])

  const result = useMemo(() => {
    const params = rows.filter(r => r.key.trim() !== '')
    if (params.length === 0) return ''
    const qs = params
      .map(r => `${encodeURIComponent(r.key.trim())}=${encodeURIComponent(r.value)}`)
      .join('&')
    const separator = baseUrl.includes('?') ? '&' : '?'
    return `${baseUrl}${separator}${qs}`
  }, [baseUrl, rows])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Add at least one key first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Copy failed — try again.')
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain' })
    downloadBlob(blob, 'query-url.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="base-url">Base URL</Label>
        <Input
          id="base-url"
          placeholder="https://example.com/api"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="min-h-11 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Query Parameters</Label>
          <TwoStepClear question="Clear all parameters?" onErase={clearAll} />
        </div>
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                placeholder="key"
                value={row.key}
                onChange={(e) => updateRow(index, 'key', e.target.value)}
                className="min-h-11 w-1/3 font-mono text-sm"
                aria-label={`Parameter key ${index + 1}`}
              />
              <Input
                placeholder="value"
                value={row.value}
                onChange={(e) => updateRow(index, 'value', e.target.value)}
                className="min-h-11 flex-1 font-mono text-sm"
                aria-label={`Parameter value ${index + 1}`}
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removeRow(index)}
                disabled={rows.length === 1}
                aria-label={`Remove row ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" onClick={addRow} className="min-h-11 w-full">
          <Plus className="mr-2 h-4 w-4" /> Add row
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Live Result</Label>
        <code className="block min-h-[3rem] w-full break-all rounded-md border bg-background p-3 text-sm">
          {result || 'Your encoded URL will appear here…'}
        </code>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy URL
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}