'use client'

// IP Extractor — finds IPv4 and IPv6 addresses in logs and text.
// Runs entirely on-device with regex matching; nothing leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const IPV4_RE = /\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\b/g

const IPV6_RE = /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,7}:\b|\b(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,5}(?::[0-9a-fA-F]{1,4}){1,2}\b|\b(?:[0-9a-fA-F]{1,4}:){1,4}(?::[0-9a-fA-F]{1,4}){1,3}\b|\b(?:[0-9a-fA-F]{1,4}:){1,3}(?::[0-9a-fA-F]{1,4}){1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,2}(?::[0-9a-fA-F]{1,4}){1,5}\b|\b[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){1,6}\b|\b:(?:(?::[0-9a-fA-F]{1,4}){1,7}|:)\b|\b(?:[0-9a-fA-F]{1,4}:){1,7}:(?::[0-9a-fA-F]{1,4}){0,6}\b|\b(?:[0-9a-fA-F]{1,4}:){1,6}:(?::[0-9a-fA-F]{1,4}){0,5}\b|\b(?:[0-9a-fA-F]{1,4}:){1,5}:(?::[0-9a-fA-F]{1,4}){0,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,4}:(?::[0-9a-fA-F]{1,4}){0,3}\b|\b(?:[0-9a-fA-F]{1,4}:){1,3}:(?::[0-9a-fA-F]{1,4}){0,2}\b|\b(?:[0-9a-fA-F]{1,4}:){1,2}:(?::[0-9a-fA-F]{1,4}){0,1}\b|\b[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){0,0}\b/g

export function IpExtractorTool() {
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('ip-extractor', { showType: true })

  const results = useMemo(() => {
    if (!input.trim()) return []
    const v4 = Array.from(input.matchAll(IPV4_RE)).map((m) => ({ address: m[0], type: 'IPv4' as const }))
    const v6 = Array.from(input.matchAll(IPV6_RE)).map((m) => ({ address: m[0], type: 'IPv6' as const }))
    const seen = new Set<string>()
    return [...v4, ...v6].filter((item) => {
      if (seen.has(item.address)) return false
      seen.add(item.address)
      return true
    })
  }, [input])

  const handleClear = useCallback(() => {
    setInput('')
    setCopied(false)
  }, [])

  const handleCopy = useCallback(() => {
    if (!results.length) {
      toast.error('No IP addresses found to copy.')
      return
    }
    const text = results.map((r) => r.address).join('\n')
    copyWithFeedback(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }, [results])

  const handleDownload = useCallback(() => {
    if (!results.length) {
      toast.error('No IP addresses found to download.')
      return
    }
    const content = settings.showType
      ? results.map((r) => `${r.type}: ${r.address}`).join('\n')
      : results.map((r) => r.address).join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('ip-addresses.txt'))
  }, [results, settings.showType])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool runs entirely in your browser. Your text never leaves this tab." />
      <div className="space-y-2">
        <Label htmlFor="ip-input">Logs or text</Label>
        <Textarea
          id="ip-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste logs, configs, or documents here..."
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary" className="text-sm">
          {results.length} {results.length === 1 ? 'address' : 'addresses'} found
        </Badge>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear} disabled={!input}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy} disabled={!results.length}>
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button size="sm" className="min-h-11" onClick={handleDownload} disabled={!results.length}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>
      {results.length > 0 && (
        <div className="rounded-md border bg-background p-3">
          <ul className="max-h-64 space-y-1 overflow-y-auto font-mono text-sm">
            {results.map((item) => (
              <li key={item.address} className="flex items-center justify-between gap-3">
                <span className="break-all">{item.address}</span>
                {settings.showType && (
                  <Badge variant="outline" className="shrink-0 text-xs">
                    {item.type}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
