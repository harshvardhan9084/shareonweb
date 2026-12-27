'use client'

// Raffle Drawer — draw N random winners from a list of names with optional
// removal. Everything happens in this tab with a fair shuffle; no data leaves
// the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { removeWinners: true }

export function RaffleDrawerTool() {
  const [names, setNames] = useState('')
  const [count, setCount] = useState('1')
  const [winners, setWinners] = useState<string[]>([])
  const [settings, set] = useToolSettings('raffle-drawer', DEFAULTS)

  const nameList = useMemo(() => {
    return names
      .split(/\r?\n/)
      .map((n) => n.trim())
      .filter(Boolean)
  }, [names])

  const draw = useCallback(() => {
    const n = parseInt(count, 10)
    if (nameList.length === 0) {
      toast.error('Add at least one name first.')
      return
    }
    if (!n || n < 1) {
      toast.error('Enter a valid number of winners.')
      return
    }
    if (n > nameList.length) {
      toast.error(`Only ${nameList.length} name${nameList.length === 1 ? '' : 's'} available.`)
      return
    }
    const pool = [...nameList]
    const drawn: string[] = []
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(Math.random() * pool.length)
      drawn.push(pool[idx])
      if (settings.removeWinners) pool.splice(idx, 1)
    }
    setWinners(drawn)
  }, [nameList, count, settings.removeWinners])

  const copyResults = useCallback(() => {
    if (winners.length === 0) return
    const text = winners.map((w, i) => `${i + 1}. ${w}`).join('\n')
    copyWithFeedback(text)
  }, [winners])

  const downloadResults = useCallback(() => {
    if (winners.length === 0) return
    const text = winners.map((w, i) => `${i + 1}. ${w}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'raffle-winners.txt')
  }, [winners])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your names are shuffled in this tab and never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="names">Names (one per line)</Label>
        <Textarea
          id="names"
          value={names}
          onChange={(e) => setNames(e.target.value)}
          placeholder="Alice\nBob\nCharlie"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="count">Number of winners</Label>
          <Input
            id="count"
            type="number"
            min="1"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="flex items-end">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="remove"
              checked={settings.removeWinners}
              onCheckedChange={(v) => set({ removeWinners: v })}
            />
            <Label htmlFor="remove">Remove drawn winners</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={draw} className="min-h-11">Draw Winners</Button>
        <TwoStepClear
          question="Clear all names and winners?"
          onErase={() => {
            setNames('')
            setWinners([])
          }}
        />
      </div>

      {winners.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <h3 className="text-sm font-medium text-muted-foreground">Winners</h3>
            <ul className="mt-2 space-y-1">
              {winners.map((w, i) => (
                <li key={`${w}-${i}`} className="text-sm">
                  <span className="font-semibold">{i + 1}.</span> {w}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyResults} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={downloadResults} className="min-h-11">Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}