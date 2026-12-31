'use client'

// URL Sanitizer — detects javascript: URLs and open-redirect tricks.
// All analysis happens in this browser tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { checkRedirects: true }

interface AnalysisResult {
  safe: boolean
  scheme: string
  host: string
  issues: string[]
}

function decodeObfuscated(url: string): string {
  let decoded = url
  for (let i = 0; i < 3; i++) {
    const prev = decoded
    decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    decoded = decoded.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    decoded = decoded.replace(/\\/g, '/')
    if (decoded === prev) break
  }
  return decoded
}

function analyzeUrl(raw: string, checkRedirects: boolean): AnalysisResult {
  const decoded = decodeObfuscated(raw.trim())
  const issues: string[] = []

  let scheme = ''
  let host = ''

  const schemeMatch = decoded.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/)
  if (schemeMatch) {
    scheme = schemeMatch[1].toLowerCase()
  } else {
    scheme = 'none'
    issues.push('No scheme detected — this may be a relative path or plain text.')
  }

  if (scheme === 'javascript') {
    issues.push('javascript: scheme executes code when clicked — this is dangerous.')
  } else if (scheme === 'data') {
    issues.push('data: scheme can embed executable content — treat with caution.')
  } else if (scheme === 'vbscript') {
    issues.push('vbscript: scheme is a legacy vector for code execution.')
  } else if (scheme === 'file') {
    issues.push('file: scheme can reference local files — usually unsafe to click.')
  }

  if (checkRedirects) {
    const hostMatch = decoded.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^/?#]+)/)
    if (hostMatch) {
      host = hostMatch[1].toLowerCase()
      const redirectPatterns = [
        /(?:url|redirect|return|next|target|dest|out|link|go|jump|u)=/i,
        /\/\/(?!www\.)([^/?#]+)/g,
        /@[^/?#]+\//,
      ]
      for (const pattern of redirectPatterns) {
        if (pattern.test(decoded)) {
          issues.push('Possible open-redirect pattern detected — this link may forward elsewhere.')
          break
        }
      }
    }
  }

  if (decoded.includes('%00')) {
    issues.push('Contains a null byte (%00) — often used for obfuscation.')
  }
  if (decoded.includes('@') && scheme === 'http') {
    issues.push('Contains @ before the path — the real destination may be after the @.')
  }
  if (decoded.match(/\s/)) {
    issues.push('Contains whitespace — may be malformed or truncated.')
  }

  return { safe: issues.length === 0, scheme, host, issues }
}

export function UrlSanitizerTool() {
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [settings, set] = useToolSettings('url-sanitizer', DEFAULTS)

  const run = useCallback(() => {
    if (!url.trim()) {
      toast.error('Paste a URL first.')
      setResult(null)
      return
    }
    const analysis = analyzeUrl(url, settings.checkRedirects)
    setResult(analysis)
    if (analysis.safe) {
      toast.success('No issues found — this URL looks clean.')
    } else {
      toast.warning(`Found ${analysis.issues.length} potential issue${analysis.issues.length > 1 ? 's' : ''}.`)
    }
  }, [url, settings.checkRedirects])

  const report = result
    ? `URL: ${url}\nScheme: ${result.scheme || 'none'}\nHost: ${result.host || 'n/a'}\nVerdict: ${result.safe ? 'Safe' : 'Risky'}\nIssues:\n${result.issues.map(i => `- ${i}`).join('\n') || '- None'}`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The URL you paste is analyzed in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="url-input">URL to check</Label>
        <Input
          id="url-input"
          type="text"
          placeholder="https://example.com/path"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Analyze URL
        </Button>
        <TwoStepClear
          question="Clear the URL?"
          onErase={() => { setUrl(''); setResult(null) }}
        />
      </div>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={result.safe ? 'default' : 'destructive'}>
              {result.safe ? 'Safe' : 'Risky'}
            </Badge>
            <span className="text-sm text-muted-foreground">
              Scheme: {result.scheme || 'none'} · Host: {result.host || 'n/a'}
            </span>
          </div>
          <Alert variant={result.safe ? 'default' : 'destructive'}>
            <AlertTitle>{result.safe ? 'No issues found' : 'Potential risks detected'}</AlertTitle>
            <AlertDescription className="space-y-1">
              {result.issues.length === 0 ? (
                <span>This URL appears safe to use.</span>
              ) : (
                result.issues.map((issue, i) => (
                  <div key={i} className="text-sm">• {issue}</div>
                ))
              )}
            </AlertDescription>
          </Alert>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => copyWithFeedback(report)}
          >
            Copy report
          </Button>
        </div>
      )}
    </div>
  )
}
