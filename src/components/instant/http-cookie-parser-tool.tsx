'use client'

// Cookie Inspector — parse raw HTTP headers for Cookie and Set-Cookie lines,
// extract each cookie's attributes, and flag issues. All parsing happens in
// this browser tab; nothing is transmitted anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { Badge } from '@/components/ui/badge'

const DEFAULTS = { includeEmpty: true }

interface ParsedCookie {
  name: string
  value: string
  domain: string
  path: string
  expires: string
  secure: boolean
  httpOnly: boolean
  sameSite: string
  priority: string
  malformed: boolean
  duplicate: boolean
  noExpiry: boolean
}

function parseCookies(text: string): { cookies: ParsedCookie[]; rawLines: string[] } {
  const lines = text.split(/\r?\n/)
  const rawLines: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (/^set-cookie:\s*/i.test(trimmed) || /^cookie:\s*/i.test(trimmed)) {
      rawLines.push(trimmed)
    }
  }

  const cookies: ParsedCookie[] = []
  const seenNames = new Map<string, number>()

  for (const line of rawLines) {
    const isSetCookie = /^set-cookie:/i.test(line)
    const headerValue = line.replace(/^(set-cookie|cookie):\s*/i, '')
    const parts = headerValue.split(';')
    if (parts.length === 0) continue

    const first = parts[0].trim()
    const eqIdx = first.indexOf('=')
    if (eqIdx <= 0) {
      cookies.push({ name: first, value: '', domain: '', path: '', expires: '', secure: false, httpOnly: false, sameSite: '', priority: '', malformed: true, duplicate: false, noExpiry: false })
      continue
    }

    const name = first.slice(0, eqIdx).trim()
    const value = first.slice(eqIdx + 1).trim()
    let domain = ''
    let path = ''
    let expires = ''
    let secure = false
    let httpOnly = false
    let sameSite = ''
    let priority = ''
    let malformed = false

    for (let i = 1; i < parts.length; i++) {
      const part = parts[i].trim()
      if (!part) continue
      const eq = part.indexOf('=')
      const key = (eq === -1 ? part : part.slice(0, eq)).trim().toLowerCase()
      const val = eq === -1 ? '' : part.slice(eq + 1).trim()
      switch (key) {
        case 'domain': domain = val; break
        case 'path': path = val; break
        case 'expires': expires = val; break
        case 'max-age': if (!expires) expires = `max-age=${val}`; break
        case 'secure': secure = true; break
        case 'httponly': httpOnly = true; break
        case 'samesite': sameSite = val; break
        case 'priority': priority = val; break
        default: if (isSetCookie && val === '' && key !== 'secure' && key !== 'httponly') malformed = true; break
      }
    }

    const dupCount = seenNames.get(name) ?? 0
    seenNames.set(name, dupCount + 1)
    const duplicate = dupCount > 0
    const noExpiry = !expires && isSetCookie

    cookies.push({ name, value, domain, path, expires, secure, httpOnly, sameSite, priority, malformed, duplicate, noExpiry })
  }

  return { cookies, rawLines }
}

function cookiesToTSV(cookies: ParsedCookie[]): string {
  const header = ['Name', 'Value', 'Domain', 'Path', 'Expires', 'Secure', 'HttpOnly', 'SameSite', 'Priority', 'Flags']
  const rows = cookies.map(c => [
    c.name, c.value, c.domain, c.path, c.expires,
    c.secure ? 'yes' : '', c.httpOnly ? 'yes' : '', c.sameSite, c.priority,
    [c.malformed ? 'malformed' : '', c.duplicate ? 'duplicate' : '', c.noExpiry ? 'no-expiry' : ''].filter(Boolean).join(',')
  ])
  return [header, ...rows].map(r => r.join('\t')).join('\n')
}

export function HttpCookieParserTool() {
  const [input, setInput] = useState('')
  const [cookies, setCookies] = useState<ParsedCookie[] | null>(null)
  const [settings, set] = useToolSettings('http-cookie-parser', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some HTTP headers first.')
      setCookies(null)
      return
    }
    const { cookies } = parseCookies(trimmed)
    if (cookies.length === 0) {
      toast.error('No Cookie or Set-Cookie headers found.')
      setCookies(null)
      return
    }
    setCookies(cookies)
  }, [input])

  const tsv = cookies ? cookiesToTSV(cookies) : ''
  const jsonBlob = cookies ? new Blob([JSON.stringify(cookies, null, 2)], { type: 'application/json' }) : null
  const jsonName = 'cookie-summary.json'
  const tsvBlob = tsv ? new Blob([tsv], { type: 'text/tab-separated-values' }) : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All header parsing happens in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="cookie-input">Raw HTTP headers</Label>
        <Textarea
          id="cookie-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste headers like:&#10;Set-Cookie: session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax&#10;Cookie: session=abc123; theme=dark"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Parse Cookies</Button>
        <TwoStepClear
          question="Clear input and results?"
          onErase={() => { setInput(''); setCookies(null) }}
        />
      </div>
      {cookies && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{cookies.length} cookies</Badge>
            <Badge variant="outline">{cookies.filter(c => c.duplicate).length} duplicates</Badge>
            <Badge variant="outline">{cookies.filter(c => c.malformed).length} malformed</Badge>
            <Badge variant="outline">{cookies.filter(c => c.noExpiry).length} no expiry</Badge>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted">
                <tr>
                  <th className="p-2 font-medium">Name</th>
                  <th className="p-2 font-medium">Value</th>
                  <th className="p-2 font-medium">Domain</th>
                  <th className="p-2 font-medium">Path</th>
                  <th className="p-2 font-medium">Expires</th>
                  <th className="p-2 font-medium">Secure</th>
                  <th className="p-2 font-medium">HttpOnly</th>
                  <th className="p-2 font-medium">SameSite</th>
                  <th className="p-2 font-medium">Priority</th>
                  <th className="p-2 font-medium">Flags</th>
                </tr>
              </thead>
              <tbody>
                {cookies.map((c, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="p-2 font-mono">{c.name}</td>
                    <td className="max-w-40 truncate p-2 font-mono">{c.value}</td>
                    <td className="p-2">{c.domain}</td>
                    <td className="p-2">{c.path}</td>
                    <td className="p-2">{c.expires}</td>
                    <td className="p-2">{c.secure ? '✓' : ''}</td>
                    <td className="p-2">{c.httpOnly ? '✓' : ''}</td>
                    <td className="p-2">{c.sameSite}</td>
                    <td className="p-2">{c.priority}</td>
                    <td className="p-2">
                      {c.malformed && <Badge variant="destructive" className="mr-1">malformed</Badge>}
                      {c.duplicate && <Badge variant="secondary" className="mr-1">duplicate</Badge>}
                      {c.noExpiry && <Badge variant="secondary">no expiry</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(tsv)}>Copy TSV</Button>
            {tsvBlob && jsonBlob && (
              <DownloadAllButton
                files={[
                  { name: 'cookies.tsv', blob: tsvBlob },
                  { name: jsonName, blob: jsonBlob },
                ]}
                archiveName="cookie-inspector.zip"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}