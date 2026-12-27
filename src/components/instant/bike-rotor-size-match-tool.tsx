'use client'

// Rotor Size Match — compares current vs new brake rotor diameters, computes
// braking torque change from caliper position and wheel size, and tells you
// if a mounting adapter is needed. All math runs in this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  current: '180',
  next: '203',
  mount: 'post',
  wheel: '29'
}

const MOUNT_OFFSET: Record<string, { flat: number; post: number }> = {
  '160': { flat: 0, post: 0 },
  '180': { flat: 20, post: 20 },
  '203': { flat: 40, post: 40 },
  '220': { flat: 40, post: 40 }
}

export function BikeRotorSizeMatchTool() {
  const [settings, set] = useToolSettings('bike-rotor-size-match', DEFAULTS)

  const currentNum = parseFloat(settings.current)
  const nextNum = parseFloat(settings.next)
  const wheelNum = parseFloat(settings.wheel)

  const result = useMemo(() => {
    const valid = currentNum > 0 && nextNum > 0 && wheelNum > 0
    if (!valid) return null
    const ratio = nextNum / currentNum
    const torqueChange = (ratio - 1) * 100
    const currentOffset = MOUNT_OFFSET[String(currentNum)]?.[settings.mount] ?? 0
    const nextOffset = MOUNT_OFFSET[String(nextNum)]?.[settings.mount] ?? 0
    const adapter = nextOffset - currentOffset
    return { torqueChange, adapter }
  }, [currentNum, nextNum, wheelNum, settings.mount])

  const run = useCallback(() => {
    if (!currentNum || !nextNum || !wheelNum) {
      toast.error('Enter valid current, new, and wheel sizes.')
      return
    }
    if (!result) return
    const dir = result.torqueChange >= 0 ? 'more' : 'less'
    const abs = Math.abs(result.torqueChange).toFixed(1)
    const adapterText = result.adapter > 0
      ? `Needs a +${result.adapter}mm adapter (${settings.mount} mount).`
      : result.adapter < 0
        ? `Will require a -${Math.abs(result.adapter)}mm adapter (${settings.mount} mount).`
        : 'No adapter needed — same mount position.'
    const summary = `Rotor change: ${settings.current}mm → ${settings.next}mm on a ${settings.wheel}in wheel. Braking torque changes by ${abs}% (${dir}). ${adapterText}`
    copyWithFeedback(summary)
  }, [currentNum, nextNum, wheelNum, result, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab on your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current">Current rotor diameter (mm)</Label>
          <Input
            id="current"
            type="number"
            value={settings.current}
            onChange={(e) => set({ current: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 180"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="next">New rotor diameter (mm)</Label>
          <Input
            id="next"
            type="number"
            value={settings.next}
            onChange={(e) => set({ next: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 203"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mount">Caliper mount</Label>
          <Select value={settings.mount} onValueChange={(v) => set({ mount: v })}>
            <SelectTrigger id="mount" className="min-h-11 w-full">
              <SelectValue placeholder="Select mount" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flat">Flat mount</SelectItem>
              <SelectItem value="post">Post mount</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="wheel">Wheel size (inches)</Label>
          <Select value={settings.wheel} onValueChange={(v) => set({ wheel: v })}>
            <SelectTrigger id="wheel" className="min-h-11 w-full">
              <SelectValue placeholder="Select wheel" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="26">26"</SelectItem>
              <SelectItem value="27.5">27.5"</SelectItem>
              <SelectItem value="29">29"</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {result && (
        <div className="rounded-md border border-border bg-background p-4 space-y-2">
          <p className="text-sm text-muted-foreground">
            Torque change: <span className="font-medium text-foreground">{result.torqueChange >= 0 ? '+' : ''}{result.torqueChange.toFixed(1)}%</span> {result.torqueChange >= 0 ? '(more braking)' : '(less braking)'}
          </p>
          <p className="text-sm text-muted-foreground">
            {result.adapter > 0
              ? <>Adapter needed: <span className="font-medium text-foreground">+{result.adapter}mm</span> ({settings.mount} mount)</>
              : result.adapter < 0
                ? <>Adapter needed: <span className="font-medium text-foreground">-{Math.abs(result.adapter)}mm</span> ({settings.mount} mount)</>
                : <span className="font-medium text-foreground">No adapter needed</span>}
          </p>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={run}>
            Copy parts summary
          </Button>
        </div>
      )}
    </div>
  )
}
