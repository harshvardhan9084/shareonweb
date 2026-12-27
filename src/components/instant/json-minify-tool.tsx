'use client'

// JSON Minifier — removes all insignificant whitespace from JSON and
// reports the size saved. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Copy, Download, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function JsonMinifyTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [minifiedSize, setMinifiedSize] = useState(0)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [settings, set] = useToolSettings('json-minify', DEFAULTS)

  const minify = useCallback((text: string) => {
    const trimmed = text.trim()
    if (!trimmed) {
      setResult('')
      setOriginalSize(0)
      setMinifiedSize(0)
      return
    }
    try {
      const parsed = JSON.parse(trimmed)
      const compact = JSON.stringify(parsed)
      setOriginalSize(trimmed.length)
      setMinifiedSize(compact.length)
      setResult(compact)
    } catch {
      setResult('')
      setOriginalSize(0)
      setMinifiedSize(0)
      toast.error('Invalid JSON — check for missing commas or quotes.')
    }
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value)
    minify(e.target.value)
  }, [minify])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, 'minified.json')
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
    setOriginalSize(0)
    setMinifiedSize(0)
  }, [])

  const savedBytes = useMemo(() => originalSize - minifiedSize, [originalSize, minifiedSize])
  const savedPercent = useMemo(() => {
    if (originalSize <= 0) return 0
    return Math.round((savedBytes / originalSize) * 100)
  }, [originalSize, savedBytes])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your JSON is processed in this tab with the browser's own parser — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={handleChange}
          placeholder={'{\n  "name": "Example",\n  "count": 3\n}'}
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button onClick={handleDownload} disabled={!result} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11" aria-label="Clear input and result">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Original: {originalSize} bytes</Badge>
            <Badge variant="secondary">Minified: {minifiedSize} bytes</Badge>
            <Badge variant="default">Saved: {savedBytes} bytes ({savedPercent}%)</Badge>
          </div>
          <div className="rounded-md border bg-background p-3">
            <code className="break-all font-mono text-sm">{result}</code>
          </div>
        </div>
      )}
    </div>
  )
}
