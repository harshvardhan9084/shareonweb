'use client'

// IP Extractor — find IPv4 and IPv6 addresses in logs and documents.
// All parsing happens in this tab with plain regex; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeV4: true, includeV6: true }

const IPV4_RE = /\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\b/g

// Handles full IPv6 and compressed forms like ::1 or 2001:db8::1
const IPV6_RE = /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,7}:\b|\b(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,5}(?::[0-9a-fA-F]{1,4}){1,2}\b|\b(?:[0-9a-fA-F]{1,4}:){1,4}(?::[0-9a-fA-F]{1,4}){1,3}\b|\b(?:[0-9a-fA-F]{1,4}:){1,3}(?::[0-9a-fA-F]{1,4}){1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,2}(?::[0-9a-fA-F]{1,4}){1,5}\b|\b[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){1,6}\b|\b:(?:(?::[0-9a-fA-F]{1,4}){1,7}|:)\b|\bfe80:(?::[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]+\b|\b::(?:ffff(?::0{1,4})?:)?(?:(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\b|\b(?:[0-9a-fA-F]{1,4}:){1,4}:(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\.(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\.(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\.(?:25[0-5]|(?:2[0-4]|1\d|[1-9])?\d)\b/g

export function IpExtractorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('ip-extractor', DEFAULTS)

  const addresses = useMemo(() => {
    if (!text.trim()) return []
    const found = new Set<string>()
    if (settings.includeV4) {
      for (const m of text.matchAll(IPV4_RE)) found.add(m[0])
    }
    if (settings.includeV6) {
      for (const m of text.matchAll(IPV6_RE)) found.add(m[0])
    }
    return Array.from(found).sort()
  }, [text, settings.includeV4, settings.includeV6])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste or type some text first.')
      return
    }
    if (addresses.length === 0) {
      toast.error('No IP addresses found in that text.')
    } else {
      toast.success(`Found ${addresses.length} unique IP address${addresses.length === 1 ? '' : 'es'}.`)
    }
  }, [text, addresses])

  const download = useCallback(() => {
    if (addresses.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([addresses.join('\n') + '\n'], { type: 'text/plain' })
    downloadBlob(blob, 'extracted-ips.txt')
  }, [addresses])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scanning happens in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="ip-input">Paste your log or document</Label>
        <Textarea
          id="ip-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste logs, configs, or any text here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Extract IPs</Button>
        <Button variant="outline" onClick={download} disabled={addresses.length === 0} className="min-h-11">
          Download {addresses.length > 0 ? `(${addresses.length})` : ''}
        </Button>
      </div>

      {addresses.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium">Results</h3>
            <Badge variant="secondary">{addresses.length} unique</Badge>
          </div>
          <ul className="max-h-64 space-y-1 overflow-y-auto rounded-md border bg-background p-3">
            {addresses.map((ip) => (
              <li key={ip} className="flex items-center gap-2">
                <code className="flex-1 break-all font-mono text-sm">{ip}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => copyWithFeedback(ip)}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
