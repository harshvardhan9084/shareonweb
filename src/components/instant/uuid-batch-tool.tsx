'use client'

// UUID Batch Generator — creates many UUIDs or NanoIDs on-device using the
// browser's crypto.getRandomValues. No server, no upload.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { type: 'uuid', count: 10, upper: false }

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function makeUuid(): string {
  const hex = randomHex(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20)}`
}

function makeNanoId(size = 21): string {
  const alphabet = 'useABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const bytes = new Uint8Array(size)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < size; i++) {
    out += alphabet[bytes[i] % alphabet.length]
  }
  return out
}

export function UuidBatchTool() {
  const [settings, set] = useToolSettings('uuid-batch', DEFAULTS)
  const [countInput, setCountInput] = useState(String(settings.count))

  const count = useMemo(() => {
    const n = parseInt(countInput, 10)
    if (Number.isNaN(n)) return 0
    return Math.min(Math.max(n, 1), 1000)
  }, [countInput])

  const results = useMemo(() => {
    const list: string[] = []
    for (let i = 0; i < count; i++) {
      const id = settings.type === 'nanoid' ? makeNanoId() : makeUuid()
      list.push(settings.upper ? id.toUpperCase() : id)
    }
    return list
  }, [count, settings.type, settings.upper])

  const run = useCallback(() => {
    if (count < 1) {
      toast.error('Enter a count between 1 and 1000.')
      return
    }
    toast.success(`Generated ${count} ${settings.type === 'nanoid' ? 'NanoIDs' : 'UUIDs'}.`)
  }, [count, settings.type])

  const handleCopy = useCallback(async () => {
    if (results.length === 0) return
    const ok = await copyWithFeedback(results.join('\n'))
    if (!ok) toast.error('Copy failed.')
  }, [results])

  const handleDownload = useCallback(() => {
    if (results.length === 0) return
    const blob = new Blob([results.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, `${settings.type}-batch-${count}.txt`)
  }, [results, count, settings.type])

  const clear = useCallback(() => {
    setCountInput('10')
    set({ count: 10, type: 'uuid', upper: false })
  }, [set])

  const handleErase = useCallback(() => {
    clear()
  }, [clear])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using your browser's crypto API. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="type-select">Type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="type-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="uuid">UUID v4</SelectItem>
              <SelectItem value="nanoid">NanoID</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="count-input">Count</Label>
          <Input
            id="count-input"
            type="number"
            min={1}
            max={1000}
            value={countInput}
            onChange={(e) => setCountInput(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="case-select">Case</Label>
          <Select value={settings.upper ? 'upper' : 'lower'} onValueChange={(v) => set({ upper: v === 'upper' })}>
            <SelectTrigger id="case-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select case" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lower">lowercase</SelectItem>
              <SelectItem value="upper">UPPERCASE</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          Generate
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          Copy list
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download .txt
        </Button>
        <TwoStepClear question="Clear all results?" onErase={handleErase} />
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">
            {results.length} generated — showing first {Math.min(results.length, 10)}.
          </div>
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border border-border bg-background p-3 font-mono text-xs">
            {results.slice(0, 10).map((id, i) => (
              <div key={i} className="break-all">
                {id}
              </div>
            ))}
            {results.length > 10 && <div className="text-muted-foreground">… and {results.length - 10} more</div>}
          </div>
        </div>
      )}
    </div>
  )
}
