'use client'

// Security Headers Grader — paste response headers, get a grade and
// missing-header guidance. All analysis happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { DownloadAllButton } from '@/components/instant/instant-kit'

const DEFAULTS = { strict: false }

const HEADERS = [
  { name: 'Strict-Transport-Security', weight: 2, hint: 'Forces HTTPS connections. Add: max-age=31536000; includeSubDomains' },
  { name: 'Content-Security-Policy', weight: 2, hint: 'Controls resource loading. Start with a restrictive default-src.' },
  { name: 'X-Frame-Options', weight: 1, hint: 'Prevents clickjacking. Use: DENY or SAMEORIGIN' },
  { name: 'X-Content-Type-Options', weight: 1, hint: 'Stops MIME sniffing. Add: nosniff' },
  { name: 'Referrer-Policy', weight: 1, hint: 'Controls referrer leaks. Use: strict-origin-when-cross-origin' },
  { name: 'Permissions-Policy', weight: 1, hint: 'Restricts browser features. Exclude camera, microphone, geolocation.' },
  { name: 'X-XSS-Protection', weight: 1, hint: 'Legacy XSS filter. Use: 1; mode=block' },
  { name: 'Cross-Origin-Opener-Policy', weight: 1, hint: 'Isolates browsing context. Use: same-origin' },
  { name: 'Cross-Origin-Resource-Policy', weight: 1, hint: 'Stops cross-origin reads. Use: same-origin' },
  { name: 'Cross-Origin-Embedder-Policy', weight: 1, hint: 'Requires CORP. Use: require-corp' },
  { name: 'Cache-Control', weight: 1, hint: 'Sets caching policy. Use: no-store for sensitive data.' },
  { name: 'Clear-Site-Data', weight: 0, hint: 'Clears browsing data on logout. Use: "cache", "cookies", "storage"' },
]

const MAX_SCORE = HEADERS.reduce((sum, h) => sum + h.weight, 0)

function gradeFromScore(score: number): { letter: string; color: string } {
  const pct = score / MAX_SCORE
  if (pct >= 0.9) return { letter: 'A+', color: 'bg-green-100 text-green-800 border-green-300' }
  if (pct >= 0.8) return { letter: 'A', color: 'bg-green-100 text-green-800 border-green-300' }
  if (pct >= 0.7) return { letter: 'B', color: 'bg-lime-100 text-lime-800 border-lime-300' }
  if (pct >= 0.6) return { letter: 'C', color: 'bg-yellow-100 text-yellow-800 border-yellow-300' }
  if (pct >= 0.5) return { letter: 'D', color: 'bg-orange-100 text-orange-800 border-orange-300' }
  return { letter: 'F', color: 'bg-red-100 text-red-800 border-red-300' }
}

function parseHeaders(input: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const line of input.split(/\r?\n/)) {
    const match = line.match(/^([^:]+):\s*(.*)$/)
    if (match) map.set(match[1].trim().toLowerCase(), match[2].trim())
  }
  return map
}

export function SecurityHeadersGraderTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('security-headers-grader', DEFAULTS)

  const result = useMemo(() => {
    if (!input.trim()) return null
    const headers = parseHeaders(input)
    const found: string[] = []
    const missing: { name: string; hint: string }[] = []
    let score = 0
    for (const h of HEADERS) {
      if (headers.has(h.name.toLowerCase())) {
        found.push(h.name)
        score += h.weight
      } else if (h.weight > 0 || settings.strict) {
        missing.push({ name: h.name, hint: h.hint })
      }
    }
    const grade = gradeFromScore(score)
    return { found, missing, score, letter: grade.letter, color: grade.color }
  }, [input, settings.strict])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some response headers first.')
      return
    }
    if (!result || result.found.length === 0) {
      toast.error('No valid headers found. Check the format.')
    }
  }, [input, result])

  const handlePaste = useCallback((text: string) => {
    setInput(text)
    toast.success('Headers pasted.')
  }, [])

  const reportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `Security Headers Grade: ${result.letter} (${result.score}/${MAX_SCORE})`,
      '',
      `Found (${result.found.length}):`,
      ...result.found.map((h) => `  ✓ ${h}`),
      '',
      `Missing (${result.missing.length}):`,
      ...result.missing.map((h) => `  ✗ ${h.name} — ${h.hint}`),
    ]
    return lines.join('\n')
  }, [result])

  const reportBlob = useMemo(() => {
    return new Blob([reportText], { type: 'text/plain' })
  }, [reportText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Headers are parsed in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="headers-input">Response headers</Label>
        <Textarea
          id="headers-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="HTTP/1.1 200 OK\nContent-Type: text/html\nStrict-Transport-Security: max-age=31536000"
          className="min-h-32 font-mono text-xs"
        />
        <div className="flex flex-wrap gap-2">
          <PasteButton target="response headers" onPaste={handlePaste} />
          <Button onClick={run} className="min-h-11">Grade</Button>
        </div>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Badge className={`min-h-11 px-4 text-lg ${result.color}`}>{result.letter}</Badge>
            <span className="text-sm text-muted-foreground">
              {result.score} / {MAX_SCORE} points
            </span>
          </div>

          {result.missing.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Missing headers</h3>
              {result.missing.map((h) => (
                <div key={h.name} className="rounded-md border p-3">
                  <p className="text-sm font-medium">{h.name}</p>
                  <p className="text-xs text-muted-foreground">{h.hint}</p>
                </div>
              ))}
            </div>
          )}

          {result.found.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Found</h3>
              <div className="flex flex-wrap gap-2">
                {result.found.map((h) => (
                  <Badge key={h} variant="outline" className="min-h-9">{h}</Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(reportText)}>
              Copy report
            </Button>
            <DownloadAllButton files={[{ name: 'security-headers-report.txt', blob: reportBlob }]} archiveName="security-headers-report.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
