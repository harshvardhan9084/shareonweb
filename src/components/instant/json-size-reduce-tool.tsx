'use client'

// JSON Slimmer — removes empty fields and prunes arrays to shrink JSON payloads.
// All processing happens in this tab using plain browser APIs; no data leaves the device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonSizeReduceTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [reducedSize, setReducedSize] = useState(0)
  const [settings, setSettings] = useToolSettings('json-size-reduce', { pruneArrays: true })

  const isEmptyValue = (v: unknown): boolean => {
    if (v === null || v === undefined) return true
    if (typeof v === 'string') return v.trim() === ''
    if (Array.isArray(v)) return v.length === 0 || v.every(isEmptyValue)
    if (typeof v === 'object') return Object.keys(v).length === 0 || Object.values(v).every(isEmptyValue)
    return false
  }

  const slim = (input: unknown): unknown => {
    if (Array.isArray(input)) {
      const filtered = input
        .map(slim)
        .filter((item) => !isEmptyValue(item))
      return settings.pruneArrays ? filtered : input.map(slim)
    }
    if (input !== null && typeof input === 'object') {
      const out: Record<string, unknown> = {}
      for (const [key, val] of Object.entries(input)) {
        const cleaned = slim(val)
        if (!isEmptyValue(cleaned)) out[key] = cleaned
      }
      return out
    }
    return input
  }

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(value)
      const cleaned = slim(parsed)
      const out = JSON.stringify(cleaned, null, 2)
      setResult(out)
      setOriginalSize(value.length)
      setReducedSize(out.length)
      if (out.length >= value.length) {
        toast('No size reduction found — JSON already lean.')
      } else {
        toast.success(`Saved ${value.length - out.length} bytes.`)
      }
    } catch {
      toast.error('Invalid JSON — check your input.')
    }
  }, [value, settings.pruneArrays])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, safeFilename('slimmed.json'))
  }, [result])

  const clearAll = useCallback(() => {
    setValue('')
    setResult('')
    setOriginalSize(0)
    setReducedSize(0)
  }, [])

  const savings = originalSize > 0 ? Math.max(0, originalSize - reducedSize) : 0
  const percent = originalSize > 0 ? Math.round((savings / originalSize) * 100) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="JSON is processed in this tab with plain JavaScript. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='{"name": "", "items": [null, {"id": 1}, {}]}'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex items-center gap-3">
        <Switch
          id="prune-arrays"
          checked={settings.pruneArrays}
          onCheckedChange={(checked) => setSettings({ pruneArrays: checked })}
        />
        <Label htmlFor="prune-arrays" className="cursor-pointer">Prune empty array items</Label>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Slim JSON</Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 w-full sm:w-auto">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted-foreground">Original: {originalSize} bytes</span>
            <span className="text-muted-foreground">Reduced: {reducedSize} bytes</span>
            <span className="font-medium text-emerald-600">Saved {savings} bytes ({percent}%)</span>
          </div>
          <div className="relative">
            <pre className="max-h-80 overflow-auto rounded-md border border-border bg-background p-4 text-xs leading-relaxed">
              <code>{result}</code>
            </pre>
            <div className="absolute right-2 top-2 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-1 h-3.5 w-3.5" /> Copy
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-1 h-3.5 w-3.5" /> Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}