'use client'

// User Agent Parser — identifies browser, engine, OS and device from a UA string.
// Everything runs locally in this tab; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { history: [] as string[] }

interface ParsedUA {
  browser: string
  browserVersion: string
  engine: string
  engineVersion: string
  os: string
  osVersion: string
  device: string
}

function parseUA(ua: string): ParsedUA | null {
  if (!ua.trim()) return null

  let browser = 'Unknown'
  let browserVersion = ''
  let engine = 'Unknown'
  let engineVersion = ''
  let os = 'Unknown'
  let osVersion = ''
  let device = 'Desktop'

  // Browser detection
  const browserPatterns: Array<[string, RegExp]> = [
    ['Edge', /Edg\/([\d.]+)/],
    ['Opera', /OPR\/([\d.]+)/],
    ['Chrome', /Chrome\/([\d.]+)/],
    ['Firefox', /Firefox\/([\d.]+)/],
    ['Safari', /Version\/([\d.]+).*Safari/],
    ['IE', /MSIE ([\d.]+)/],
    ['IE', /Trident\/.*rv:([\d.]+)/],
    ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
    ['Brave', /Brave\/([\d.]+)/],
    ['Vivaldi', /Vivaldi\/([\d.]+)/],
  ]

  for (const [name, re] of browserPatterns) {
    const m = ua.match(re)
    if (m) {
      browser = name
      browserVersion = m[1]
      break
    }
  }

  // Engine detection
  const enginePatterns: Array<[string, RegExp]> = [
    ['Blink', /Blink\/([\d.]+)/],
    ['Gecko', /Gecko\/([\d.]+)/],
    ['WebKit', /AppleWebKit\/([\d.]+)/],
    ['Trident', /Trident\/([\d.]+)/],
  ]

  for (const [name, re] of enginePatterns) {
    const m = ua.match(re)
    if (m) {
      engine = name
      engineVersion = m[1]
      break
    }
  }

  // OS detection
  const osPatterns: Array<[string, RegExp]> = [
    ['Windows', /Windows NT ([\d.]+)/],
    ['macOS', /Mac OS X ([\d_.]+)/],
    ['iOS', /iPhone OS ([\d_]+)/],
    ['Android', /Android ([\d.]+)/],
    ['Linux', /Linux/],
    ['ChromeOS', /CrOS/],
  ]

  for (const [name, re] of osPatterns) {
    const m = ua.match(re)
    if (m) {
      os = name
      osVersion = m[1] ? m[1].replace(/_/g, '.') : ''
      break
    }
  }

  // Device detection
  if (/iPhone|iPad|iPod/.test(ua)) device = /iPad/.test(ua) ? 'Tablet' : 'Mobile'
  else if (/Android/.test(ua)) device = /Mobile/.test(ua) ? 'Mobile' : 'Tablet'
  else if (/Windows Phone/.test(ua)) device = 'Mobile'

  return { browser, browserVersion, engine, engineVersion, os, osVersion, device }
}

export function UserAgentParserTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<ParsedUA | null>(null)
  const [settings, set] = useToolSettings('user-agent-parser', DEFAULTS)

  const run = useCallback((input?: string) => {
    const text = input ?? value
    const parsed = parseUA(text)
    if (!parsed) {
      toast.error('Paste a user agent string first.')
      setResult(null)
      return
    }
    setResult(parsed)
    if (text.trim()) {
      const next = [text, ...settings.history.filter((h) => h !== text)].slice(0, 5)
      set({ history: next })
    }
  }, [value, settings.history, set])

  const clear = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  const copyField = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No user agent data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ua-input">User agent string</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="ua-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64)…"
            className="min-h-11 font-mono text-xs"
          />
          <div className="flex shrink-0 gap-2">
            <PasteButton target="user agent string" onPaste={(t) => { setValue(t); run(t) }} />
            <TwoStepClear
              question="Clear input and result?"
              onErase={clear}
              confirmLabel="Clear"
              keepLabel="Keep"
            />
          </div>
        </div>
      </div>

      <Button onClick={() => run()} className="min-h-11 w-full sm:w-auto">
        Parse
      </Button>

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <Badge>{result.device}</Badge>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyField(`${result.browser} ${result.browserVersion}`)}>
                Copy browser
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border bg-background p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Browser</span>
                  <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => copyField(result.browser)}>
                    <span className="text-xs">Copy</span>
                  </Button>
                </div>
                <p className="mt-1 break-all text-sm font-semibold">{result.browser} {result.browserVersion}</p>
              </div>
              <div className="rounded-md border bg-background p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Engine</span>
                  <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => copyField(result.engine)}>
                    <span className="text-xs">Copy</span>
                  </Button>
                </div>
                <p className="mt-1 break-all text-sm font-semibold">{result.engine} {result.engineVersion}</p>
              </div>
              <div className="rounded-md border bg-background p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Operating system</span>
                  <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => copyField(result.os)}>
                    <span className="text-xs">Copy</span>
                  </Button>
                </div>
                <p className="mt-1 break-all text-sm font-semibold">{result.os} {result.osVersion}</p>
              </div>
              <div className="rounded-md border bg-background p-3">
                <span className="text-xs font-medium text-muted-foreground">Device</span>
                <p className="mt-1 text-sm font-semibold">{result.device}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {settings.history.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-medium text-muted-foreground">Recent</span>
          <div className="flex flex-wrap gap-2">
            {settings.history.map((h) => (
              <Button
                key={h}
                variant="outline"
                size="sm"
                className="min-h-11 max-w-full truncate font-mono text-xs"
                onClick={() => { setValue(h); run(h) }}
              >
                {h.slice(0, 60)}…
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}