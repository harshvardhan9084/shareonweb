'use client'

// HTTP Status Reference — a searchable reference of every standard HTTP status
// code with practical when-to-use guidance. All data is embedded in this file,
// so it works entirely offline in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface StatusEntry {
  code: number
  name: string
  category: '1xx' | '2xx' | '3xx' | '4xx' | '5xx'
  use: string
}

const STATUSES: StatusEntry[] = [
  { code: 100, name: 'Continue', category: '1xx', use: 'Client should continue sending the request body.' },
  { code: 101, name: 'Switching Protocols', category: '1xx', use: 'Server agrees to upgrade protocols, e.g. WebSocket.' },
  { code: 102, name: 'Processing', category: '1xx', use: 'Server has received and is processing the request, but no response yet.' },
  { code: 200, name: 'OK', category: '2xx', use: 'Standard success response for GET, PUT, or POST requests.' },
  { code: 201, name: 'Created', category: '2xx', use: 'A new resource was successfully created, usually after POST.' },
  { code: 202, name: 'Accepted', category: '2xx', use: 'Request accepted for processing, but processing is not complete.' },
  { code: 204, name: 'No Content', category: '2xx', use: 'Request succeeded, but there is no content to send back.' },
  { code: 301, name: 'Moved Permanently', category: '3xx', use: 'Resource permanently moved to a new URL; update your links.' },
  { code: 302, name: 'Found', category: '3xx', use: 'Temporary redirect; use for short-term moves only.' },
  { code: 304, name: 'Not Modified', category: '3xx', use: 'Use caching; the resource has not changed since last request.' },
  { code: 400, name: 'Bad Request', category: '4xx', use: 'The server cannot process the request due to client error.' },
  { code: 401, name: 'Unauthorized', category: '4xx', use: 'Authentication is required and has failed or not been provided.' },
  { code: 403, name: 'Forbidden', category: '4xx', use: 'Authenticated but lacks permission to access the resource.' },
  { code: 404, name: 'Not Found', category: '4xx', use: 'The requested resource does not exist on the server.' },
  { code: 405, name: 'Method Not Allowed', category: '4xx', use: 'The HTTP method used is not supported for this resource.' },
  { code: 409, name: 'Conflict', category: '4xx', use: 'Request conflicts with the current state of the resource.' },
  { code: 422, name: 'Unprocessable Entity', category: '4xx', use: 'Request is well-formed but contains semantic errors.' },
  { code: 429, name: 'Too Many Requests', category: '4xx', use: 'Client has sent too many requests in a given time period.' },
  { code: 500, name: 'Internal Server Error', category: '5xx', use: 'Generic server-side error; something went wrong.' },
  { code: 502, name: 'Bad Gateway', category: '5xx', use: 'Server got an invalid response from an upstream server.' },
  { code: 503, name: 'Service Unavailable', category: '5xx', use: 'Server is temporarily overloaded or under maintenance.' },
  { code: 504, name: 'Gateway Timeout', category: '5xx', use: 'Upstream server failed to respond in time.' },
]

const CATEGORY_COLORS: Record<StatusEntry['category'], string> = {
  '1xx': 'bg-blue-100 text-blue-800',
  '2xx': 'bg-green-100 text-green-800',
  '3xx': 'bg-yellow-100 text-yellow-800',
  '4xx': 'bg-orange-100 text-orange-800',
  '5xx': 'bg-red-100 text-red-800',
}

export function HttpStatusCodesTool() {
  const [query, setQuery] = useState('')
  const [settings, setSettings] = useToolSettings('http-status-codes', { showCategory: true })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return STATUSES
    return STATUSES.filter(
      (s) =>
        String(s.code).includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.use.toLowerCase().includes(q) ||
        s.category.includes(q),
    )
  }, [query])

  const handleDownload = useCallback(() => {
    const data = JSON.stringify(filtered, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    downloadBlob(blob, safeFilename(`http-status-${query.trim() || 'all'}.json`))
    toast.success(`Downloaded ${filtered.length} status code${filtered.length === 1 ? '' : 's'}.`)
  }, [filtered, query])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This reference is fully embedded in this page. Searches and downloads never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="status-search">Search status codes</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="status-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. 404, redirect, cache…"
            className="min-h-11 pl-9"
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {filtered.length} of {STATUSES.length} codes
        </p>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
      </div>
      <div className="space-y-2">
        {filtered.map((s) => (
          <div key={s.code} className="rounded-md border bg-background p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{s.code}</span>
                <span className="text-sm font-medium">{s.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {settings.showCategory && (
                  <Badge className={CATEGORY_COLORS[s.category]}>{s.category}</Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 px-2"
                  onClick={() => copyWithFeedback(`${s.code} ${s.name} — ${s.use}`)}
                >
                  Copy
                </Button>
              </div>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{s.use}</p>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No status codes match “{query}”. Try a number or keyword.
          </p>
        )}
      </div>
    </div>
  )
}
