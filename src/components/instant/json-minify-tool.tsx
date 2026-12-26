'use client'

// JSON Minifier — strips whitespace from JSON and reports bytes saved.
// Uses the browser's native JSON.parse/stringify, so everything stays on-device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonMinifyTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [minifiedSize, setMinifiedSize] = useState(0)
  const [copied, setCopied] = useState(false)

  const [settings, setSettings] = useToolSettings('json-minify', {
    autoRun: true,
  })

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(trimmed)
      const minified = JSON.stringify(parsed)
      setOutput(minified)
      setOriginalSize(new TextEncoder().encode(trimmed).length)
      setMinifiedSize(new TextEncoder().encode(minified).length)
    } catch {
      toast.error('That is not valid JSON — check for missing commas or quotes.')
      setOutput('')
    }
  }, [input])

  const savedBytes = Math.max(0, originalSize - minifiedSize)
  const savedPercent = originalSize > 0 ? Math.round((savedBytes / originalSize) * 100) : 0

  const handleCopy = useCallback(() => {
    if (!output) return
    copyWithFeedback(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) return
    downloadBlob(output, safeFilename('minified.json'), 'application/json')
  }, [output])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value)
      if (settings.autoRun && e.target.value.trim()) {
        try {
          const parsed = JSON.parse(e.target.value.trim())
          const minified = JSON.stringify(parsed)
          setOutput(minified)
          setOriginalSize(new TextEncoder().encode(e.target.value.trim()).length)
          setMinifiedSize(new TextEncoder().encode(minified).length)
        } catch {
          // silent while typing
        }
      }
    },
    [settings.autoRun]
  )

  const resultCard = useMemo(() => {
    if (!output) return null
    return (
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-medium">Saved {savedBytes.toLocaleString()} bytes ({savedPercent}%)</div>
          <div className="flex gap-2">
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
        <Progress value={savedPercent} className="h-2" />
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-muted-foreground">Original</div>
          <div className="text-right">{originalSize.toLocaleString()} bytes</div>
          <div className="text-muted-foreground">Minified</div>
          <div className="text-right">{minifiedSize.toLocaleString()} bytes</div>
        </div>
        <pre className="max-h-48 overflow-auto rounded-md bg-background p-3 text-xs break-all whitespace-pre-wrap">
          {output}
        </pre>
      </div>
    )
  }, [output, savedBytes, savedPercent, originalSize, minifiedSize, handleCopy, handleDownload, copied])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={handleInputChange}
          placeholder='{"name": "example", "count": 42}'
          className="min-h-40 font-mono text-sm"
          spellCheck={false}
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Minify
      </Button>
      {resultCard}
    </div>
  )
}
