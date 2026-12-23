'use client'

// HTTP Status Code Explorer: the reference half of the conversation API
// Tester starts — it sends the request and reports what came back, this page
// names what came back. Forty-two codes from the RFCs with what they say,
// when real traffic hands them over and what to check first, filtered by
// class and keyword. A static table and a text filter in this tab: no
// library, no network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PrivacyStrip } from '@/components/instant/instant-kit'

interface StatusEntry {
  code: number
  name: string
  klass: 1 | 2 | 3 | 4 | 5
  what: string
  meet: string
  check?: string
}

const CODES: StatusEntry[] = [
  { code: 100, name: 'Continue', klass: 1, what: 'The headers are fine — send the body.', meet: 'Large uploads: the client asks first, the server waves it through.' },
  { code: 101, name: 'Switching Protocols', klass: 1, what: 'Agreed — from here the connection speaks a different protocol.', meet: 'Every WebSocket handshake, and upgrades to h2c.' },
  { code: 200, name: 'OK', klass: 2, what: 'The request worked and the response carries what you asked for.', meet: 'The everyday success of GET and POST.' },
  { code: 201, name: 'Created', klass: 2, what: 'Something new now exists, and the Location header names where.', meet: 'A POST that created a record — the check is that Location, not the body.' },
  { code: 202, name: 'Accepted', klass: 2, what: 'The request is queued, not finished — completion is promised elsewhere.', meet: 'Job queues and webhooks that acknowledge before processing.' },
  { code: 204, name: 'No Content', klass: 2, what: 'It worked, and there is deliberately nothing to read.', meet: 'Successful DELETEs and saves that return no body.' },
  { code: 206, name: 'Partial Content', klass: 2, what: 'Here is the range you asked for, not the whole thing.', meet: 'Video seeking and resumed downloads.' },
  { code: 301, name: 'Moved Permanently', klass: 3, what: 'This resource lives elsewhere now — permanently, so caches and search engines may re-point.', meet: 'Domain moves and URL rewrites; browsers re-POST some clients as GET, which is why 308 exists.' },
  { code: 302, name: 'Found', klass: 3, what: 'Look over there — for now; historically browsers switch the method to GET.', meet: 'Post-login redirects and temporary hops.' },
  { code: 303, name: 'See Other', klass: 3, what: 'Fetch the result with GET from that other URI.', meet: 'The post-redirect-get pattern after a form POST.' },
  { code: 304, name: 'Not Modified', klass: 3, what: 'Your cached copy is still good — use it, the body is empty by design.', meet: 'Conditional GETs with ETag or If-Modified-Since; the 304 IS the success.' },
  { code: 307, name: 'Temporary Redirect', klass: 3, what: 'Look over there, for now — and keep the method and body exactly as sent.', meet: 'The honest cousin of 302 for POSTs that must stay POSTs.' },
  { code: 308, name: 'Permanent Redirect', klass: 3, what: 'Moved permanently, keep the method and body as sent.', meet: 'The permanent cousin of 307 — domain moves that must not downgrade a POST.' },
  { code: 400, name: 'Bad Request', klass: 4, what: 'The server cannot parse the request itself — malformed syntax, not your credentials.', meet: 'Bad JSON, missing required fields, nonsense query strings.', check: 'Log the exact request body; the fix is almost always in what was sent.' },
  { code: 401, name: 'Unauthorized', klass: 4, what: 'Who are you? No valid credentials — the name is honest and misleading at once: it means unauthenticated.', meet: 'Missing, expired or malformed tokens and API keys.', check: 'The WWW-Authenticate header names what the server wanted.' },
  { code: 402, name: 'Payment Required', klass: 4, what: 'Reserved for payment and never standardized for use.', meet: 'Almost nothing — some APIs borrowed it for quota walls, and the page names that as borrowing.' },
  { code: 403, name: 'Forbidden', klass: 4, what: 'I know who you are, and the answer is still no.', meet: 'Valid credentials, insufficient permissions; private files, IP blocks.', check: 'This is authorization, not authentication — re-logging in will not help.' },
  { code: 404, name: 'Not Found', klass: 4, what: 'No resource at this address — and the server will not say whether it ever existed.', meet: 'Typos, deleted content, unregistered routes.', check: 'The most common code in the wild: check spelling, method and environment first.' },
  { code: 405, name: 'Method Not Allowed', klass: 4, what: 'This resource exists, but not for this verb.', meet: 'A PUT or DELETE sent to an endpoint that only accepts GET.', check: 'The Allow header lists exactly which methods the resource takes.' },
  { code: 406, name: 'Not Acceptable', klass: 4, what: 'None of the representations you asked for in Accept headers exist.', meet: 'Aggressive Accept headers and APIs that only speak JSON to an XML request.' },
  { code: 408, name: 'Request Timeout', klass: 4, what: 'The server got tired of waiting for the rest of the request.', meet: 'Slow clients and dead connections; often safe to retry.' },
  { code: 409, name: 'Conflict', klass: 4, what: 'The request collides with the resource\u2019s current state.', meet: 'Version mismatches, duplicate registrations, edits against stale copies.', check: 'The body usually names the collision; refetch and reapply.' },
  { code: 410, name: 'Gone', klass: 4, what: 'Existed once, deliberately removed, do not ask again.', meet: 'Retired endpoints — a stronger promise than 404.' },
  { code: 411, name: 'Length Required', klass: 4, what: 'The server insists on a Content-Length header.', meet: 'Chunked uploads to servers that refuse them.' },
  { code: 412, name: 'Precondition Failed', klass: 4, what: 'A condition in the headers (If-Match, If-Unmodified-Since) did not hold.', meet: 'Optimistic concurrency: someone edited before you did.' },
  { code: 413, name: 'Content Too Large', klass: 4, what: 'The payload exceeds what the server accepts.', meet: 'File uploads over the server\u2019s limit.', check: 'The limit is server policy — split the payload or raise the ceiling.' },
  { code: 414, name: 'URI Too Long', klass: 4, what: 'The URL itself is too big for the server to handle.', meet: 'Data stuffed into GET query strings instead of a body.' },
  { code: 415, name: 'Unsupported Media Type', klass: 4, what: 'The format of the body is not one this resource consumes.', meet: 'A form-urlencoded POST to a JSON-only endpoint, or the reverse.' },
  { code: 416, name: 'Range Not Satisfiable', klass: 4, what: 'The byte range you asked for does not exist.', meet: 'Resumed downloads with stale offsets, or seeking past the end.' },
  { code: 418, name: 'I\u2019m a teapot', klass: 4, what: 'A joke — born in an April Fools\u2019 RFC (2324), adopted by the ecosystem anyway and kept in modern collections.', meet: 'Easter eggs, and blocks by services that use it as a fingerprinting wall.' },
  { code: 422, name: 'Unprocessable Content', klass: 4, what: 'Syntactically fine, semantically wrong — the fields parsed and failed validation.', meet: 'Well-formed JSON that fails business rules; Rails and APIs that outgrow 400.' },
  { code: 425, name: 'Too Early', klass: 4, what: 'The server refuses to risk processing a request that might replay.', meet: 'Early data on TLS 1.3 connections.' },
  { code: 426, name: 'Upgrade Required', klass: 4, what: 'Speak a newer protocol and try again.', meet: 'Servers that require TLS or a newer HTTP version.' },
  { code: 428, name: 'Precondition Required', klass: 4, what: 'The server demands conditional headers to prevent lost updates.', meet: 'APIs that force optimistic concurrency on writes.' },
  { code: 429, name: 'Too Many Requests', klass: 4, what: 'You are rate-limited — slow down.', meet: 'Retry storms and scraped endpoints.', check: 'The Retry-After header names when; honouring it is the whole fix.' },
  { code: 431, name: 'Request Header Fields Too Large', klass: 4, what: 'The headers, not the body, overflowed the server\u2019s patience.', meet: 'Giant cookies accumulating across a domain.' },
  { code: 451, name: 'Unavailable For Legal Reasons', klass: 4, what: 'Blocked by law — the number honours Fahrenheit 451.', meet: 'Government-mandated takedowns and geo-legal blocks.' },
  { code: 500, name: 'Internal Server Error', klass: 5, what: 'The server broke inside itself — your request may have been fine.', meet: 'Unhandled exceptions; the classic catch-all.', check: 'The server logs hold the answer, not the response body.' },
  { code: 501, name: 'Not Implemented', klass: 5, what: 'The server does not know how to do this — ever.', meet: 'Unimplemented methods; a future the server never shipped.' },
  { code: 502, name: 'Bad Gateway', klass: 5, what: 'The proxy in front got garbage or nothing from the server behind it.', meet: 'Crashed upstreams behind load balancers and CDNs.', check: 'The failure is upstream of the thing you talk to — check the origin, not the edge.' },
  { code: 503, name: 'Service Unavailable', klass: 5, what: 'Temporarily unable — overload or maintenance, often with Retry-After.', meet: 'Deployments, autoscaling ceilings, deliberate load-shedding.' },
  { code: 504, name: 'Gateway Timeout', klass: 5, what: 'The proxy waited for the upstream and gave up.', meet: 'Slow queries behind a proxy with a hard deadline.', check: '502 means the upstream broke; 504 means it was too slow — different investigations.' },
  { code: 505, name: 'HTTP Version Not Supported', klass: 5, what: 'That protocol version is not spoken here.', meet: 'Old clients against modern servers, or the reverse.' },
  { code: 511, name: 'Network Authentication Required', klass: 5, what: 'You need to authenticate with the network first — captive portals, not apps.', meet: 'Hotel and airport Wi-Fi login walls intercepting traffic.' },
]

const CLASS_LABEL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1xx informational',
  2: '2xx success',
  3: '3xx redirect',
  4: '4xx client error',
  5: '5xx server error',
}

const CLASSES = [1, 2, 3, 4, 5] as const

export function HttpStatusTool() {
  const [query, setQuery] = useState('')
  const [klass, setKlass] = useState<0 | 1 | 2 | 3 | 4 | 5>(0)
  const [selected, setSelected] = useState<number | null>(404)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CODES.filter((c) => {
      if (klass !== 0 && c.klass !== klass) return false
      if (q === '') return true
      const hay = `${c.code} ${c.name} ${c.what} ${c.meet} ${c.check ?? ''}`.toLowerCase()
      return q.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [query, klass])

  const entry = selected !== null ? CODES.find((c) => c.code === selected) ?? null : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setKlass(0)}
            aria-pressed={klass === 0}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              klass === 0 ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
            }`}
          >
            all {CODES.length}
          </button>
          {CLASSES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setKlass(c)}
              aria-pressed={klass === c}
              className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                klass === c ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
              }`}
            >
              {CLASS_LABEL[c].split(' ')[0]}
            </button>
          ))}
        </div>
        {selected !== null && entry !== null && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => navigator.clipboard?.writeText(`${entry.code} ${entry.name} — ${entry.what}`)}
          >
            Copy the selected row
          </Button>
        )}
      </div>

      <div className="space-y-1.5">
        <Input
          aria-label="Search status codes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="search the code or the words it taught you — 401, token, redirect, teapot…"
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {filtered.length} of {CODES.length} codes
        </p>
      </div>

      {filtered.length === 0 && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          nothing in the table matches — the reference runs 100 through 511, and the words live in the meanings, not just
          the names
        </p>
      )}

      {filtered.length > 0 && (
        <div className="max-h-96 overflow-y-auto rounded-xl border bg-card" data-testid="status-table">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Code</th>
                <th className="px-3 py-2 text-left font-medium">Name</th>
                <th className="hidden px-3 py-2 text-left font-medium sm:table-cell">What it says</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr
                  key={c.code}
                  onClick={() => setSelected(c.code)}
                  className={`cursor-pointer border-t transition-colors hover:bg-muted/60 ${
                    selected === c.code ? 'bg-primary/5' : ''
                  }`}
                >
                  <td className="px-3 py-2 font-mono font-semibold tabular-nums">{c.code}</td>
                  <td className="px-3 py-2">
                    {c.name}
                    <span className="block text-xs text-muted-foreground sm:hidden">{c.what}</span>
                  </td>
                  <td className="hidden max-w-md px-3 py-2 text-muted-foreground sm:table-cell">{c.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {entry !== null && (
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="status-detail" aria-live="polite">
          <p className="font-mono text-sm font-semibold">
            {entry.code} <span className="font-sans">{entry.name}</span>
          </p>
          <p className="mt-1.5 text-sm">{entry.what}</p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">You meet it when</dt>
              <dd>{entry.meet}</dd>
            </div>
            {entry.check && (
              <div>
                <dt className="text-xs text-muted-foreground">Check first</dt>
                <dd>{entry.check}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-muted-foreground">Class</dt>
              <dd>{CLASS_LABEL[entry.klass]}</dd>
            </div>
          </dl>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: these definitions mirror the HTTP RFCs&apos; meanings in plain words — the
        semantics live in the RFCs themselves, servers sometimes misuse a code, and a response body with its own error
        detail always wins over a table row.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: a static table and a text filter, computed per keystroke with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the search." />
    </div>
  )
}
