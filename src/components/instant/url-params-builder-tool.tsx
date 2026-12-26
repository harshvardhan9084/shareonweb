'use client'

// Query Builder — builds URLs with properly encoded query parameters from key-value
// rows. Everything runs on this device: no network calls, no servers.

import { useCallback, useState } from 'react'
import { Plus, Trash2, Download, Copy, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ParamRow {
  key: string
  value: string
  enabled: boolean
}

const emptyRow = (): ParamRow => ({ key: '', value: '', enabled: true })

function encodeParam(key: string, value: string): string {
  return encodeURIComponent(key) + '=' + encodeURIComponent(value)
}

export function UrlParamsBuilderTool() {
  const [baseUrl, setBaseUrl] = useState('')
  const [rows, setRows] = useState<ParamRow[]>([emptyRow()])
  const [settings, setSettings] = useToolSettings('url-params-builder-v1', { autoEncode: true })

  const updateRow = useCallback((index: number, patch: Partial<ParamRow>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }, [])

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, emptyRow()])
  }, [])

  const removeRow = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const clearAll = useCallback(() => {
    setRows([emptyRow()])
    toast.success('Cleared all rows.')
  }, [])

  const buildUrl = useCallback((): string => {
    const active = rows.filter((r) => r.enabled && (r.key.trim() || r.value.trim()))
    if (!active.length) return baseUrl
    const query = active
      .map((r) => encodeParam(r.key.trim(), r.value.trim()))
      .join('&')
    const separator = baseUrl.includes('?') ? '&' : '?'
    return baseUrl + separator + query
  }, [baseUrl, rows])

  const result = buildUrl()

  const hasAnyValue = baseUrl.trim().length > 0 || rows.some((r) => r.key.trim() || r.value.trim())

  const handleCopy = useCallback(() => {
    if (!hasAnyValue) {
      toast.error('Add a URL or at least one parameter first.')
      return
    }
    copyWithFeedback(result)
  }, [hasAnyValue, result])

  const handleDownload = useCallback(() => {
    if (!hasAnyValue) {
      toast.error('Nothing to download yet.')
      return
    }
    const name = safeFilename(baseUrl.split('?')[0].split('/').pop() || 'query-url', 'txt')
    downloadBlob(new Blob([result], { type: 'text/plain' }), name)
  }, [hasAnyValue, result, baseUrl])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your URL and parameters never leave your browser." />

      <div className="space-y-2">
        <Label htmlFor="base-url">Base URL</Label>
        <Input
          id="base-url"
          type="url"
          placeholder="https://example.com/path"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="min-h-11 font-mono text-sm"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">Parameters</Label>
          <Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" onClick={clearAll}>
            <Trash2 className="mr-1 size-4" />
            Clear all
          </Button>
        </div>

        {rows.map((row, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 gap-2">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`param-key-${index}`} className="text-xs text-muted-foreground">Key</Label>
                <Input
                  id={`param-key-${index}`}
                  value={row.key}
                  onChange={(e) => updateRow(index, { key: e.target.value })}
                  placeholder="param"
                  className="min-h-11 font-mono text-sm"
                />
              </div>
              <div className="flex-1 space-y-1">
                <Label htmlFor={`param-value-${index}`} className="text-xs text-muted-foreground">Value</Label>
                <Input
                  id={`param-value-${index}`}
                  value={row.value}
                  onChange={(e) => updateRow(index, { value: e.target.value })}
                  placeholder="value"
                  className="min-h-11 font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex items-center gap-1 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => updateRow(index, { enabled: !row.enabled })}
                className="flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted"
                aria-label={row.enabled ? 'Disable parameter' : 'Enable parameter'}
              >
                {row.enabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 text-muted-foreground"
                onClick={() => removeRow(index)}
                aria-label="Remove row"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}

        <Button variant="outline" className="min-h-11 w-full" onClick={addRow}>
          <Plus className="mr-2 size-4" />
          Add parameter
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="result-url" className="text-sm font-medium">Encoded URL</Label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <Switch
                id="auto-encode"
                checked={settings.autoEncode}
                onCheckedChange={(checked) => setSettings('autoEncode', checked)}
                aria-label="Auto encode"
              />
              <Label htmlFor="auto-encode" className="text-xs text-muted-foreground">Auto encode</Label>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-1.5 size-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-1.5 size-4" />
              Download
            </Button>
          </div>
        </div>
        <div className="relative">
          <code className="block min-h-11 w-full break-all rounded-md border bg-background p-3 pr-10 text-sm">
            {hasAnyValue ? result : 'Your encoded URL will appear here…'}
          </code>
          {hasAnyValue && (
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Copy URL"
            >
              <Check className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}