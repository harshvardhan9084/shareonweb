'use client'

// URL Parser — breaks any URL into scheme, host, path, and query parameters.
// Uses the browser's native URL API, so everything stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ParsedURL {
  scheme: string
  host: string
  port: string
  pathname: string
  query: Record<string, string>
  hash: string
}

export function UrlQueryParserTool() {
  const [input, setInput] = useState('')
  const settings = useToolSettings('sow-url-query-parser-settings-v1', { live: true })

  const parsed = useMemo<ParsedURL | null>(() => {
    const trimmed = input.trim()
    if (!trimmed) return null
    try {
      const url = new URL(trimmed)
      const query: Record<string, string> = {}
      url.searchParams.forEach((value, key) => {
        query[key] = value
      })
      return {
        scheme: url.protocol.replace(':', ''),
        host: url.hostname,
        port: url.port,
        pathname: url.pathname,
        query,
        hash: url.hash,
      }
    } catch {
      return null
    }
  }, [input])

  const buildOutput = useCallback((p: ParsedURL) => {
    const lines = [
      `Scheme: ${p.scheme}`,
      `Host: ${p.host}`,
      `Port: ${p.port || '(default)'}`,
      `Path: ${p.pathname || '/'}`,
      `Hash: ${p.hash || '(none)'}`,
      '',
      'Query parameters:',
    ]
    const entries = Object.entries(p.query)
    if (entries.length === 0) {
      lines.push('  (none)')
    } else {
      entries.forEach(([k, v]) => lines.push(`  ${k} = ${v}`))
    }
    return lines.join('\n')
  }, [])

  const handleCopy = useCallback(() => {
    if (!parsed) {
      toast.error('Enter a valid URL first.')
      return
    }
    copyWithFeedback(buildOutput(parsed))
  }, [parsed, buildOutput])

  const handleDownload = useCallback(() => {
    if (!parsed) {
      toast.error('Enter a valid URL first.')
      return
    }
    const blob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('url-parsed.json'))
  }, [parsed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the browser's native URL API. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="url-input">Enter a URL</Label>
        <Input
          id="url-input"
          type="text"
          placeholder="https://example.com/path?foo=bar&baz=1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-11 font-mono text-sm"
        />
      </div>

      {!parsed && input.trim() && (
        <p className="text-sm text-muted-foreground">That doesn't look like a valid URL. Try including the scheme (e.g. https://).</p>
      )}

      {parsed && (
        <div className="space-y-3">
          <div className="grid gap-2 rounded-lg border p-3 text-sm sm:grid-cols-2">
            <div>
              <span className="text-muted-foreground">Scheme</span>
              <p className="break-all font-medium">{parsed.scheme}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Host</span>
              <p className="break-all font-medium">{parsed.host}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Port</span>
              <p className="break-all font-medium">{parsed.port || '(default)'}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Path</span>
              <p className="break-all font-medium">{parsed.pathname || '/'}</p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-muted-foreground">Hash</span>
              <p className="break-all font-medium">{parsed.hash || '(none)'}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Query Parameters</h3>
              <Badge variant="secondary" className="ml-auto">{Object.keys(parsed.query).length}</Badge>
            </div>
            {Object.keys(parsed.query).length === 0 ? (
              <p className="text-sm text-muted-foreground">No query parameters found.</p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background">
                    <tr className="border-b text-left">
                      <th className="px-3 py-2 font-medium">Key</th>
                      <th className="px-3 py-2 font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(parsed.query).map(([key, value]) => (
                      <tr key={key} className="border-b last:border-0">
                        <td className="break-all px-3 py-2 font-mono">{key}</td>
                        <td className="break-all px-3 py-2 font-mono text-muted-foreground">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy Breakdown
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}