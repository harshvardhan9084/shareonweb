'use client'

// PIN Generator — creates cryptographically random numeric PINs of any length.
// Uses the Web Crypto API so every PIN is unpredictable and generated locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { length: 6, count: 1 }

const LENGTH_OPTIONS = [4, 5, 6, 7, 8, 10, 12, 16]

function randomDigits(length: number): string {
  const values = new Uint32Array(length)
  crypto.getRandomValues(values)
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String(values[i] % 10)
  }
  return out
}

export function PinGeneratorTool() {
  const [pins, setPins] = useState<string[]>([])
  const [settings, set] = useToolSettings('pin-generator', DEFAULTS)

  const generate = useCallback(() => {
    const length = settings.length
    const count = settings.count
    if (length < 1 || length > 32) {
      toast.error('PIN length must be between 1 and 32 digits.')
      return
    }
    if (count < 1 || count > 20) {
      toast.error('Count must be between 1 and 20.')
      return
    }
    const next: string[] = []
    for (let i = 0; i < count; i++) {
      next.push(randomDigits(length))
    }
    setPins(next)
  }, [settings.length, settings.count])

  const downloadEntries = pins.map((pin, i) => ({
    name: `pin-${i + 1}.txt`,
    blob: new Blob([pin], { type: 'text/plain' }),
  }))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All PINs are generated on this device with the Web Crypto API. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pin-length">PIN length</Label>
          <Select
            value={String(settings.length)}
            onValueChange={(v) => set({ length: Number(v) })}
          >
            <SelectTrigger id="pin-length" className="min-h-11">
              <span>{settings.length} digits</span>
            </SelectTrigger>
            <SelectContent>
              {LENGTH_OPTIONS.map((len) => (
                <SelectItem key={len} value={String(len)}>
                  {len} digits
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pin-count">How many</Label>
          <Input
            id="pin-count"
            type="number"
            min={1}
            max={20}
            value={settings.count}
            onChange={(e) => set({ count: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        Generate PINs
      </Button>

      {pins.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">
              {pins.length} PIN{pins.length > 1 ? 's' : ''} ready
            </h2>
            <DownloadAllButton files={downloadEntries} archiveName="pins.zip" />
          </div>
          <div className="grid gap-2">
            {pins.map((pin, i) => (
              <div key={i} className="flex items-center gap-2">
                <code className="flex-1 break-all rounded-md border border-border bg-background px-3 py-2 text-sm tabular-nums">
                  {pin}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(pin)}
                >
                  Copy
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
