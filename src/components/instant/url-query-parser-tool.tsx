'use client'

// URL Parser — breaks a URL into scheme, host, path, and query map.
// Uses the browser's built-in URL API; everything stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, PasteButton, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeFragment: true }

interface ParsedURL {
  scheme: string
  host: string
  port: string
  path: string
  query: [string, string][]
  fragment: string
  full: string
}

export function UrlQueryParserTool() {
  const [value, setValue] = useState('')
  const [parsed, setParsed] = useState<ParsedURL | null>(null)
  const [settings, set] = useToolSettings('url-query-parser', DEFAULTS)

  const parse = useCallback((input: string) => {
    const trimmed = input.trim()
    if (!trimmed) {
      setParsed(null)
      toast.error('Paste a URL first.')
      return
    }
    try {
      const url = new URL(trimmed)
      const query: [string, string][] = []
      url.searchParams.forEach((v, k) => query.push([k, v]))
      setParsed({
        scheme: url.protocol.replace(':', ''),
        host: url.hostname,
        port: url.port,
        path: url.pathname,
        query,
        fragment: url.hash.replace('#', ''),
        full: url.toString(),
      })
    } catch {
      setParsed(null)
      toast.error('That does not look like a valid URL.')
    }
  }, [])

  const breakdownText = useMemo(() => {
    if (!parsed) return ''
    const lines = [
      `URL: ${parsed.full}`,
      `Scheme: ${parsed.scheme}`,
      `Host: ${parsed.host}`,
    ]
    if (parsed.port) lines.push(`Port: ${parsed.port}`)
    lines.push(`Path: ${parsed.path}`)
    if (parsed.query.length) {
      lines.push('Query parameters:')
      parsed.query.forEach(([k, v]) => lines.push(`  ${k} = ${v}`))
    }
    if (settings.includeFragment && parsed.fragment) {
      lines.push(`Fragment: ${parsed.fragment}`)
    }
    return lines.join('\n')
  }, [parsed, settings.includeFragment])

  const blob = useMemo(() => {
    if (!breakdownText) return null
    return new Blob([breakdownText], { type: 'text/plain' })
  }, [breakdownText])

  const copyBreakdown = useCallback(() => {
    if (!breakdownText) return
    copyWithFeedback(breakdownText)
  }, [breakdownText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your URL never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="url-input">URL</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="url-input"
            placeholder="https://example.com/path?a=1&b=2"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Button onClick={() => parse(value)} className="min-h-11">
            Parse
          </Button>
          <PasteButton target="URL input" onPaste={(text) => { setValue(text); parse(text) }} />
          <TwoStepClear
            question="Clear the URL and parsed result?"
            onErase={() => { setValue(''); setParsed(null) }}
          />
        </div>
      </div>

      {parsed && (
        <div className="space-y-3">
          <div className="rounded-md border border-border p-3 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Scheme</span>
              <code className="break-all">{parsed.scheme}</code>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Host</span>
              <code className="break-all">{parsed.host}</code>
            </div>
            {parsed.port && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Port</span>
                <code className="break-all">{parsed.port}</code>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Path</span>
              <code className="break-all">{parsed.path}</code>
            </div>
            {settings.includeFragment && parsed.fragment && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Fragment</span>
                <code className="break-all">{parsed.fragment}</code>
              </div>
            )}
          </div>

          {parsed.query.length > 0 && (
            <div className="rounded-md border border-border overflow-hidden">
              <div className="bg-muted/50 px-3 py-2 text-sm font-medium">
                Query Parameters ({parsed.query.length})
              </div>
              <div className="divide-y divide-border">
                {parsed.query.map(([k, v], i) => (
                  <div key={i} className="flex justify-between gap-2 px-3 py-2 text-sm">
                    <code className="break-all text-muted-foreground">{k}</code>
                    <code className="break-all text-right">{v}</code>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyBreakdown}>
              Copy breakdown
            </Button>
            {blob && (
              <DownloadAllButton
                files={[{ name: 'url-breakdown.txt', blob }]}
                archiveName="url-breakdown.zip"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
