'use client'

// User Agent Parser — parses a user agent string into browser, engine, OS,
// and device details entirely on-device using plain browser APIs.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ParsedUA {
  browser: string
  engine: string
  os: string
  device: string
}

function parseUserAgent(ua: string): ParsedUA {
  let browser = 'Unknown'
  let engine = 'Unknown'
  let os = 'Unknown'
  let device = 'Desktop'

  // Browser detection
  if (/Edg\//.test(ua)) browser = 'Edge ' + (/Edg\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/OPR\//.test(ua)) browser = 'Opera ' + (/OPR\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/SamsungBrowser\//.test(ua)) browser = 'Samsung Internet ' + (/SamsungBrowser\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/Firefox\//.test(ua)) browser = 'Firefox ' + (/Firefox\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/Chrome\//.test(ua)) browser = 'Chrome ' + (/Chrome\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = 'Safari ' + (/Version\/([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/MSIE/.test(ua)) browser = 'Internet Explorer ' + (/MSIE ([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/Trident\//.test(ua)) browser = 'Internet Explorer ' + (/rv:([\d.]+)/.exec(ua)?.[1] ?? '')

  // Engine detection
  if (/AppleWebKit\//.test(ua)) {
    engine = /Chrome\//.test(ua) ? 'Blink (WebKit-based)' : 'WebKit'
  } else if (/Gecko\//.test(ua)) {
    engine = 'Gecko'
  } else if (/Trident\//.test(ua)) {
    engine = 'Trident'
  } else if (/Presto\//.test(ua)) {
    engine = 'Presto'
  }

  // OS detection
  if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11'
  else if (/Windows NT 6\.3/.test(ua)) os = 'Windows 8.1'
  else if (/Windows NT 6\.2/.test(ua)) os = 'Windows 8'
  else if (/Windows NT 6\.1/.test(ua)) os = 'Windows 7'
  else if (/Windows NT 6\.0/.test(ua)) os = 'Windows Vista'
  else if (/Windows NT 5\.1/.test(ua)) os = 'Windows XP'
  else if (/Android/.test(ua)) os = 'Android ' + (/Android ([\d.]+)/.exec(ua)?.[1] ?? '')
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS ' + (/OS ([\d_]+)/.exec(ua)?.[1]?.replace(/_/g, '.') ?? '')
  else if (/Mac OS X/.test(ua)) os = 'macOS ' + (/Mac OS X ([\d_.]+)/.exec(ua)?.[1]?.replace(/_/g, '.') ?? '')
  else if (/Linux/.test(ua)) os = 'Linux'
  else if (/CrOS/.test(ua)) os = 'ChromeOS'

  // Device detection
  if (/iPad/.test(ua)) device = 'Tablet'
  else if (/iPhone/.test(ua)) device = 'Mobile'
  else if (/Android/.test(ua)) device = /Mobile/.test(ua) ? 'Mobile' : 'Tablet'
  else if (/Mobile/.test(ua)) device = 'Mobile'

  return { browser, engine, os, device }
}

export function UserAgentParserTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<ParsedUA | null>(null)
  const [settings, setSettings] = useToolSettings('user-agent-parser', { autoParse: false })

  const run = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Paste a user agent string first.')
      setResult(null)
      return
    }
    setResult(parseUserAgent(trimmed))
  }, [value])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    if (settings.autoParse && e.target.value.trim()) {
      setResult(parseUserAgent(e.target.value.trim()))
    }
  }, [settings.autoParse])

  const clearAll = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  const downloadResult = useCallback(() => {
    if (!result) return
    const content = [
      'User Agent Parser Result',
      '----------------------',
      `Browser: ${result.browser}`,
      `Engine: ${result.engine}`,
      `OS: ${result.os}`,
      `Device: ${result.device}`,
      '',
      'Original UA:',
      value,
    ].join('\n')
    downloadBlob(
      new Blob([content], { type: 'text/plain;charset=utf-8' }),
      safeFilename('user-agent-parse.txt')
    )
  }, [result, value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ua-input">User agent string</Label>
        <Input
          id="ua-input"
          value={value}
          onChange={handleChange}
          placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) …"
          className="min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Parse
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Browser</span>
              <span className="font-medium">{result.browser}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Engine</span>
              <span className="font-medium">{result.engine}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">OS</span>
              <span className="font-medium">{result.os}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Device</span>
              <span className="font-medium">{result.device}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`Browser: ${result.browser}\nEngine: ${result.engine}\nOS: ${result.os}\nDevice: ${result.device}`)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy result
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={downloadResult}
            >
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
