'use client'

// HTTP Status Reference — a searchable lookup for every HTTP status code with
// when-to-use guidance. The full dataset lives in this file, so search works
// entirely on-device with no network calls.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showAll: false }

interface StatusEntry {
  code: number
  title: string
  category: string
  description: string
  useWhen: string
  avoidWhen: string
}

const STATUSES: StatusEntry[] = [
  { code: 100, title: 'Continue', category: 'Informational', description: 'The server has received the request headers and the client should proceed to send the body.', useWhen: 'Use when a client sends an Expect: 100-continue header and the server is willing to accept the body.', avoidWhen: 'Don\'t use it for ordinary requests without the Expect header.' },
  { code: 101, title: 'Switching Protocols', category: 'Informational', description: 'The server is switching protocols as requested by the client, typically to WebSocket.', useWhen: 'Use during WebSocket handshakes when upgrading from HTTP.', avoidWhen: 'Don\'t use it for normal REST responses.' },
  { code: 102, title: 'Processing', category: 'Informational', description: 'The server has received and is processing the request, but no response is available yet.', useWhen: 'Use for long-running operations to prevent client timeouts.', avoidWhen: 'Don\'t use it if you can respond quickly.' },
  { code: 200, title: 'OK', category: 'Success', description: 'The request succeeded. The meaning depends on the HTTP method used.', useWhen: 'Use for successful GET, PUT, or POST requests that return content.', avoidWhen: 'Don\'t use it for created resources — use 201 instead.' },
  { code: 201, title: 'Created', category: 'Success', description: 'The request succeeded and a new resource was created as a result.', useWhen: 'Use after successful POST requests that create a resource.', avoidWhen: 'Don\'t use it when the resource already existed — use 200.' },
  { code: 202, title: 'Accepted', category: 'Success', description: 'The request has been accepted for processing, but processing is not complete.', useWhen: 'Use for async jobs or queue-based operations.', avoidWhen: 'Don\'t use it when the result is immediately available.' },
  { code: 204, title: 'No Content', category: 'Success', description: 'The request succeeded but there is no content to send back.', useWhen: 'Use after successful DELETE requests or updates that return nothing.', avoidWhen: 'Don\'t use it when a body is expected.' },
  { code: 301, title: 'Moved Permanently', category: 'Redirection', description: 'The requested resource has been permanently moved to a new URL.', useWhen: 'Use when a page has permanently changed its URL and you want SEO to transfer.', avoidWhen: 'Don\'t use it for temporary moves — use 302.' },
  { code: 302, title: 'Found', category: 'Redirection', description: 'The resource is temporarily located at a different URL.', useWhen: 'Use for temporary redirects, like after a form submission.', avoidWhen: 'Don\'t use it for permanent moves — use 301.' },
  { code: 304, title: 'Not Modified', category: 'Redirection', description: 'The resource has not changed since the last request.', useWhen: 'Use for caching when the client sends If-None-Match or If-Modified-Since.', avoidWhen: 'Don\'t send a body with this response.' },
  { code: 400, title: 'Bad Request', category: 'Client Error', description: 'The server cannot process the request due to a client error.', useWhen: 'Use for malformed syntax or invalid request structure.', avoidWhen: 'Don\'t use it for auth failures — use 401.' },
  { code: 401, title: 'Unauthorized', category: 'Client Error', description: 'Authentication is required and has failed or not been provided.', useWhen: 'Use when the user is not authenticated.', avoidWhen: 'Don\'t use it when the user is authenticated but lacks permission — use 403.' },
  { code: 403, title: 'Forbidden', category: 'Client Error', description: 'The server understood the request but refuses to authorize it.', useWhen: 'Use when the user is authenticated but lacks permission.', avoidWhen: 'Don\'t use it when authentication is the issue — use 401.' },
  { code: 404, title: 'Not Found', category: 'Client Error', description: 'The requested resource could not be found.', useWhen: 'Use when a URL does not exist or the resource was deleted.', avoidWhen: 'Don\'t leak existence of private resources — return 404 for them too.' },
  { code: 409, title: 'Conflict', category: 'Client Error', description: 'The request conflicts with the current state of the resource.', useWhen: 'Use for duplicate resources or version conflicts.', avoidWhen: 'Don\'t use it for validation errors — use 422.' },
  { code: 410, title: 'Gone', category: 'Client Error', description: 'The resource is permanently gone and will not be available again.', useWhen: 'Use when a resource was intentionally removed forever.', avoidWhen: 'Don\'t use it if the resource might return — use 404.' },
  { code: 418, title: 'I\'m a teapot', category: 'Client Error', description: 'An April Fools\' joke defined in RFC 2324.', useWhen: 'Use when the server refuses to brew coffee because it is a teapot.', avoidWhen: 'Don\'t use it in production APIs.' },
  { code: 422, title: 'Unprocessable Content', category: 'Client Error', description: 'The server understands the request but cannot process the instructions.', useWhen: 'Use for semantic validation errors, like invalid field values in a JSON body.', avoidWhen: 'Don\'t use it for malformed syntax — use 400.' },
  { code: 429, title: 'Too Many Requests', category: 'Client Error', description: 'The user has sent too many requests in a given amount of time.', useWhen: 'Use for rate limiting.', avoidWhen: 'Don\'t forget to include a Retry-After header.' },
  { code: 500, title: 'Internal Server Error', category: 'Server Error', description: 'The server encountered an unexpected condition.', useWhen: 'Use for unhandled exceptions on the server.', avoidWhen: 'Don\'t leak stack traces in the response body.' },
  { code: 502, title: 'Bad Gateway', category: 'Server Error', description: 'The server got an invalid response from an upstream server.', useWhen: 'Use when a proxy or gateway receives a bad upstream response.', avoidWhen: 'Don\'t use it for your own server errors — use 500.' },
  { code: 503, title: 'Service Unavailable', category: 'Server Error', description: 'The server is not ready to handle the request.', useWhen: 'Use during maintenance or when overloaded.', avoidWhen: 'Don\'t forget to include a Retry-After header when possible.' },
  { code: 504, title: 'Gateway Timeout', category: 'Server Error', description: 'The server did not receive a timely response from an upstream server.', useWhen: 'Use when an upstream server times out.', avoidWhen: 'Don\'t use it for client-side timeouts.' }
]

export function HttpStatusCodesTool() {
  const [query, setQuery] = useState('')
  const [settings, set] = useToolSettings('http-status-codes', DEFAULTS)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return settings.showAll ? STATUSES : []
    return STATUSES.filter((s) =>
      s.code.toString().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.useWhen.toLowerCase().includes(q)
    )
  }, [query, settings.showAll])

  const copyEntry = (entry: StatusEntry) => {
    const text = `${entry.code} ${entry.title} — ${entry.description}\nWhen to use: ${entry.useWhen}\nAvoid when: ${entry.avoidWhen}`
    copyWithFeedback(text)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The status code list lives in this page. Searching filters it locally — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="status-search">Search status codes</Label>
        <Input
          id="status-search"
          placeholder="e.g. 404, redirect, conflict..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.showAll}
            onChange={(e) => set({ showAll: e.target.checked })}
            className="size-4"
          />
          Show all codes
        </label>
      </div>
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {query ? 'No matching status codes. Try another search or show all.' : 'Type a code or keyword to search.'}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((entry) => (
            <div key={entry.code} className="rounded-lg border border-border p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="font-mono">{entry.code}</Badge>
                  <span className="font-medium">{entry.title}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyEntry(entry)}
                >
                  Copy
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">{entry.description}</p>
              <div className="text-sm">
                <span className="font-medium">Use when: </span>
                <span className="text-muted-foreground">{entry.useWhen}</span>
              </div>
              <div className="text-sm">
                <span className="font-medium">Avoid when: </span>
                <span className="text-muted-foreground">{entry.avoidWhen}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
