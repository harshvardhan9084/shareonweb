'use client'

// MAC Address Formatter — converts any MAC address into colon, dash, or
// Cisco dotted notation. All parsing and formatting happens locally in the
// browser; no network requests are made.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function parseMac(raw: string): string[] | null {
  const cleaned = raw.replace(/[^0-9a-fA-F]/g, '')
  if (cleaned.length !== 12) return null
  return cleaned.match(/.{2}/g) || null
}

export function MacFormatterTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('mac-formatter', { upper: false })

  const octets = useMemo(() => parseMac(value), [value])

  const colon = useMemo(() => {
    if (!octets) return ''
    const sep = settings.upper ? ':' : ':'
    return octets.map((o) => (settings.upper ? o.toUpperCase() : o.toLowerCase())).join(sep)
  }, [octets, settings.upper])

  const dash = useMemo(() => {
    if (!octets) return ''
    const sep = settings.upper ? '-' : '-'
    return octets.map((o) => (settings.upper ? o.toUpperCase() : o.toLowerCase())).join(sep)
  }, [octets, settings.upper])

  const cisco = useMemo(() => {
    if (!octets) return ''
    const parts = [octets.slice(0, 2).join(''), octets.slice(2, 4).join(''), octets.slice(4, 6).join('')]
    return parts.map((p) => (settings.upper ? p.toUpperCase() : p.toLowerCase())).join('.')
  }, [octets, settings.upper])

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value.slice(0, 64))
  }, [])

  const handleCopy = useCallback((text: string, label: string) => {
    if (!text) {
      toast.error('Nothing to copy — enter a valid MAC address first.')
      return
    }
    copyWithFeedback(text, label)
  }, [])

  const handleDownload = useCallback(() => {
    if (!colon || !dash || !cisco) {
      toast.error('Enter a valid MAC address first.')
      return
    }
    const content = `MAC Address Formats\nColon: ${colon}\nDash: ${dash}\nCisco: ${cisco}\n`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('mac-address-formats.txt'))
  }, [colon, dash, cisco])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your MAC address never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="mac-input">MAC address</Label>
        <Input
          id="mac-input"
          value={value}
          onChange={handleInput}
          placeholder="e.g. 00:1A:2B:3C:4D:5E"
          className="min-h-11 font-mono"
        />
        <p className="text-xs text-muted-foreground">
          {octets ? 'Valid 12-digit MAC detected.' : value ? 'Needs exactly 12 hex digits (0-9, A-F).' : 'Paste a MAC address to format it.'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="upper-toggle"
          checked={settings.upper}
          onCheckedChange={(v) => setSettings({ upper: v })}
        />
        <Label htmlFor="upper-toggle" className="text-sm">Uppercase output</Label>
      </div>

      {octets && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">{colon}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => handleCopy(colon, 'Colon format')}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">{dash}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => handleCopy(dash, 'Dash format')}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">{cisco}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => handleCopy(cisco, 'Cisco format')}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            Download all formats
          </Button>
        </div>
      )}
    </div>
  )
}
