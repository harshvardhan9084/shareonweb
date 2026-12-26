'use client'

// Duplicate Line Remover — removes duplicate lines from pasted text, with
// optional case-insensitive and trim-aware matching. Everything happens in
// this tab; no data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextDedupeLinesTool() {
  const [value, setValue] = useState('')
  const [copied, setCopied] = useState(false)

  const settings = useToolSettings('sow-text-dedupe-lines-settings-v1', {
    caseInsensitive: false,
    trimAware: false,
  })

  const result = useMemo(() => {
    if (!value.trim()) return ''
    const seen = new Set<string>()
    const out: string[] = []
    const lines = value.split(/\r?\n/)

    for (const rawLine of lines) {
      const line = settings.trimAware ? rawLine.trim() : rawLine
      const key = settings.caseInsensitive ? line.toLowerCase() : line
      if (!seen.has(key)) {
        seen.add(key)
        out.push(line)
      }
    }
    return out.join('\n')
  }, [value, settings.caseInsensitive, settings.trimAware])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('deduped-lines.txt'))
    toast.success('Downloaded deduplicated lines.')
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Cleared input.')
  }, [])

  const lineCount = useMemo(() => {
    if (!value.trim()) return 0
    return value.split(/\r?\n/).length
  }, [value])

  const uniqueCount = useMemo(() => {
    if (!result) return 0
    return result.split(/\r?\n/).length
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="dedupe-input">Your text</Label>
        <Textarea
          id="dedupe-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type text with duplicate lines here…"
          className="min-h-44 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {lineCount > 0
            ? `${lineCount} line${lineCount === 1 ? '' : 's'} in input`
            : 'Waiting for input…'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Switch
            id="case-sensitive-toggle"
            checked={settings.caseInsensitive}
            onCheckedChange={(checked) =>
              settings.set({ ...settings, caseInsensitive: checked })
            }
          />
          <Label htmlFor="case-sensitive-toggle" className="text-sm">
            Case-insensitive
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="trim-toggle"
            checked={settings.trimAware}
            onCheckedChange={(checked) =>
              settings.set({ ...settings, trimAware: checked })
            }
          />
          <Label htmlFor="trim-toggle" className="text-sm">
            Trim whitespace
          </Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Result</Label>
        <div className="rounded-md border bg-muted/30 p-3">
          {result ? (
            <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap font-mono text-sm">
              {result}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              Deduplicated lines will appear here.
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {uniqueCount > 0
            ? `${uniqueCount} unique line${uniqueCount === 1 ? '' : 's'}`
            : ''}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={handleCopy}
          disabled={!result}
          className="min-h-11 flex-1 sm:flex-none"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          onClick={handleDownload}
          disabled={!result}
          variant="outline"
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Download className="h-4 w-4" />
          Download
        </Button>
        <Button
          onClick={handleClear}
          variant="ghost"
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Trash2 className="h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}
