'use client'

// Random Seed Generator — creates cryptographically strong random seeds in hex or
// base64 using the Web Crypto API. Everything stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'hex', bytes: 32 }

export function RandomSeedTool() {
  const [settings, set] = useToolSettings('random-seed', DEFAULTS)
  const [result, setResult] = useState('')

  const generate = useCallback(() => {
    const byteLength = Number(settings.bytes)
    if (!byteLength || byteLength < 8 || byteLength > 64) {
      toast.error('Pick a byte count between 8 and 64.')
      return
    }
    const buf = new Uint8Array(byteLength)
    crypto.getRandomValues(buf)
    const out = settings.format === 'hex'
      ? Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
      : btoa(String.fromCharCode(...buf))
    setResult(out)
    toast.success('Seed generated.')
  }, [settings])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'random-seed.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Web Crypto API. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="seed-format">Format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="seed-format" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hex">Hex</SelectItem>
            <SelectItem value="base64">Base64</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="seed-bytes">Bytes (8–64)</Label>
        <select
          id="seed-bytes"
          value={settings.bytes}
          onChange={(e) => set({ bytes: Number(e.target.value) })}
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring"
        >
          {[8, 16, 24, 32, 48, 64].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate Seed</Button>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">{result}</code>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
