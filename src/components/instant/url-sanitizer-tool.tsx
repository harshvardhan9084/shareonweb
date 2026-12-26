'use client'

// URL Sanitizer — detects javascript: and open-redirect tricks hidden in URLs.
// Everything runs on this device; no URL is ever sent anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, ScanSearch } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Flag = { severity: 'high' | 'medium' | 'low'; message: string }

function decodeAll(s: string): string {
  let out = s
  for (let i = 0; i < 4; i++) {
    try {
      const decoded = decodeURIComponent(out)
      if (decoded === out) break
      out = decoded
    } catch {
      break
    }
  }
  return out
}

function analyze(url: string): { flags: Flag[]; safeUrl: string } {
  const flags: Flag[] = []
  let safeUrl = url

  const trimmed = url.trim()
  if (!trimmed) {
    return { flags: [{ severity: 'high', message: 'Empty URL.' }], safeUrl: '' }
  }

  const decoded = decodeAll(trimmed)
  const lower = decoded.toLowerCase()

  // Dangerous scheme check
  if (/^\s*javascript:/i.test(decoded) || /^\s*javascript:/i.test(trimmed)) {
    flags.push({ severity: 'high', message: 'javascript: scheme detected — executing this could run code.' })
    safeUrl = decoded.replace(/^\s*javascript:/i, 'https://')
  }

  if (/^\s*data:/i.test(decoded)) {
    flags.push({ severity: 'high', message: 'data: scheme detected — can embed executable content.' })
    safeUrl = decoded.replace(/^\s*data:/i, 'https://')
  }

  if (/^\s*vbscript:/i.test(decoded)) {
    flags.push({ severity: 'high', message: 'vbscript: scheme detected (legacy IE risk).' })
    safeUrl = decoded.replace(/^\s*vbscript:/i, 'https://')
  }

  // Encoded javascript check
  const encodedJs = /(?:%6a|%4a|j)(?:%61|a)(?:%76|v)(?:%61|a)(?:%73|s)(?:%63|c)(?:%72|r)(?:%69|i)(?:%70|p)(?:%74|t)/i
  if (encodedJs.test(decoded)) {
    flags.push({ severity: 'high', message: 'Encoded javascript: payload found — obfuscated code execution risk.' })
  }

  // Open redirect patterns
  const redirectParams = ['redirect', 'next', 'url', 'return', 'dest', 'target', 'goto', 'link', 'to', 'out', 'forward', 'continue', 'callback', 'returnurl', 'redirect_uri', 'redirecturi']
  try {
    const parsed = new URL(decoded.startsWith('http') ? decoded : `https://${decoded}`)
    for (const [key, val] of parsed.searchParams.entries()) {
      const k = key.toLowerCase()
      if (redirectParams.includes(k)) {
        const v = decodeAll(val)
        if (/^(?:javascript|data|vbscript):/i.test(v)) {
          flags.push({ severity: 'high', message: `Redirect param "${key}" contains a dangerous scheme.` })
        } else if (/^\/\//.test(v) || v.startsWith('//')) {
          flags.push({ severity: 'medium', message: `Redirect param "${key}" uses protocol-relative URL (//host).` })
        } else if (/^https?:\/\//i.test(v) && !v.toLowerCase().startsWith(parsed.origin.toLowerCase())) {
          flags.push({ severity: 'low', message: `Redirect param "${key}" points to an external host.` })
        }
      }
    }

    // Host confusion: @ in authority
    if (parsed.hostname.includes('@')) {
      flags.push({ severity: 'medium', message: 'Hostname contains @ — this can disguise the real destination.' })
    }

    // Backslash tricks
    if (decoded.includes('\\')) {
      flags.push({ severity: 'medium', message: 'Contains backslashes — some browsers treat them as slashes.' })
    }

    // Suspicious port
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      flags.push({ severity: 'low', message: `Unusual port ${parsed.port}.` })
    }

    safeUrl = parsed.toString()
  } catch {
    if (!flags.some((f) => f.severity === 'high')) {
      flags.push({ severity: 'low', message: 'URL could not be parsed — check the format.' })
    }
  }

  return { flags, safeUrl }
}

export function UrlSanitizerTool() {
  const [value, setValue] = useState('')
  const [flags, setFlags] = useState<Flag[]>([])
  const [safeUrl, setSafeUrl] = useState('')
  const [settings, setSettings] = useToolSettings('url-sanitizer', { autoRun: true })

  const run = useCallback(() => {
    const { flags: f, safeUrl: s } = analyze(value)
    setFlags(f)
    setSafeUrl(s)
    if (!value.trim()) {
      toast.error('Paste a URL first.')
      return
    }
    if (f.length === 0) {
      toast.success('No issues found — this URL looks clean.')
    }
  }, [value])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    if (settings.autoRun) {
      const { flags: f } = analyze(e.target.value)
      setFlags(f)
    }
  }, [settings.autoRun])

  const downloadReport = useCallback(() => {
    const report = [
      'URL Sanitizer Report',
      '====================',
      `Original: ${value}`,
      `Safe: ${safeUrl}`,
      '',
      'Findings:',
      ...flags.map((f) => `[${f.severity.toUpperCase()}] ${f.message}`),
      flags.length ? '' : 'No issues detected.',
    ].join('\n')
    downloadBlob(report, safeFilename('url-sanitizer-report.txt'), 'text/plain')
  }, [value, safeUrl, flags])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No URL is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="url-input">URL to check</Label>
        <Input
          id="url-input"
          value={value}
          onChange={handleChange}
          placeholder="https://example.com/redirect?url=https://evil.com"
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <ScanSearch className="mr-2 h-4 w-4" />
        Analyze URL
      </Button>

      {flags.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Findings</h3>
              <Badge variant={flags.some((f) => f.severity === 'high') ? 'destructive' : 'secondary'}>
                {flags.filter((f) => f.severity === 'high').length} high /{' '}
                {flags.filter((f) => f.severity === 'medium').length} medium /{' '}
                {flags.filter((f) => f.severity === 'low').length} low
              </Badge>
            </div>
            <Separator />
            <ul className="space-y-2">
              {flags.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Badge variant={f.severity === 'high' ? 'destructive' : f.severity === 'medium' ? 'warning' : 'secondary'} className="mt-0.5 shrink-0">
                    {f.severity}
                  </Badge>
                  <span className="text-muted-foreground">{f.message}</span>
                </li>
              ))}
            </ul>
            {safeUrl && (
              <>
                <Separator />
                <div className="space-y-2">
                  <Label htmlFor="safe-url">Safe version</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{safeUrl}</code>
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(safeUrl)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {flags.length === 0 && value.trim() && (
        <Card>
          <CardContent className="flex items-center gap-3 pt-4">
            <Check className="h-5 w-5 text-green-600" />
            <span className="text-sm text-muted-foreground">No issues detected — this URL looks clean.</span>
          </CardContent>
        </Card>
      )}

      {flags.length > 0 && (
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={downloadReport}>
          <Download className="mr-2 h-4 w-4" />
          Download report
        </Button>
      )}
    </div>
  )
}
