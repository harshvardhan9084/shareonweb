'use client'

// MAC Address Formatter — formats MAC addresses to colon, dash, or Cisco dotted
// styles. Runs entirely on this device; no data is ever transmitted.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'colon', upper: false }

function normalizeMac(input: string): string {
  return input.replace(/[^0-9a-fA-F]/g, '')
}

function formatMac(hex: string, style: string, upper: boolean): string {
  let result = hex
  if (style === 'colon') {
    result = hex.match(/.{1,2}/g)?.join(':') ?? ''
  } else if (style === 'dash') {
    result = hex.match(/.{1,2}/g)?.join('-') ?? ''
  } else if (style === 'cisco') {
    result = hex.match(/.{1,4}/g)?.join('.') ?? ''
  }
  return upper ? result.toUpperCase() : result.toLowerCase()
}

export function MacFormatterTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('mac-formatter', DEFAULTS)

  const run = useCallback(() => {
    const hex = normalizeMac(value)
    if (!hex) {
      toast.error('Enter a MAC address first.')
      setResult('')
      return
    }
    if (hex.length !== 12) {
      toast.error('MAC address must have 12 hex digits.')
      setResult('')
      return
    }
    setResult(formatMac(hex, settings.style, settings.upper))
  }, [value, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="mac-input">MAC address</Label>
        <Input
          id="mac-input"
          placeholder="e.g. 00:1A:2B:3C:4D:5E"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11 font-mono"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mac-style">Output style</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="mac-style" className="min-h-11 w-full">
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="colon">Colon (AA:BB:CC:DD:EE:FF)</SelectItem>
              <SelectItem value="dash">Dash (AA-BB-CC-DD-EE-FF)</SelectItem>
              <SelectItem value="cisco">Cisco dotted (AABB.CCDD.EEFF)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Switch
            id="mac-upper"
            checked={settings.upper}
            onCheckedChange={(v) => set({ upper: v })}
          />
          <Label htmlFor="mac-upper" className="pb-2">Uppercase</Label>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Format</Button>
      </div>
      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 font-mono text-sm">{result}</code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
