'use client'

// Raffle Drawer — draws random winners from a pasted list of names.
// Uses the browser's crypto.getRandomValues for fair randomness.
// Everything stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, PartyPopper, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RaffleDrawerTool() {
  const [names, setNames] = useState('')
  const [count, setCount] = useState('1')
  const [winners, setWinners] = useState<string[]>([])
  const [pool, setPool] = useState<string[]>([])

  const [settings, setSettings] = useToolSettings('raffle-drawer', { removeWinners: true })

  const parsedNames = useMemo(() => {
    return names
      .split(/\r?\n/)
      .map((n) => n.trim())
      .filter(Boolean)
  }, [names])

  const draw = useCallback(() => {
    const list = pool.length ? pool : parsedNames
    if (list.length === 0) {
      toast.error('Paste some names first.')
      return
    }
    const n = Math.max(1, Math.min(parseInt(count, 10) || 1, list.length))
    const shuffled = [...list]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000 * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    const drawn = shuffled.slice(0, n)
    setWinners(drawn)
    if (settings.removeWinners) {
      const drawnSet = new Set(drawn)
      setPool(list.filter((name) => !drawnSet.has(name)))
    }
  }, [pool, parsedNames, count, settings.removeWinners])

  const resetPool = useCallback(() => {
    setPool([])
    setWinners([])
  }, [])

  const downloadWinners = useCallback(() => {
    if (!winners.length) return
    const content = winners.join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('raffle-winners.txt'))
  }, [winners])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="names">Names (one per line)</Label>
        <textarea
          id="names"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder={'Alice\nBob\nCharlie'}
          value={names}
          onChange={(e) => setNames(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="count">Winners to draw</Label>
          <Input
            id="count"
            type="number"
            min={1}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="min-h-11 w-24"
          />
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="remove"
            checked={settings.removeWinners}
            onCheckedChange={(v) => setSettings(v)}
          />
          <Label htmlFor="remove" className="text-sm">Remove winners from pool</Label>
        </div>
        <Button onClick={draw} className="min-h-11 w-full sm:w-auto">
          <PartyPopper className="mr-2 h-4 w-4" />
          Draw Winners
        </Button>
        {pool.length > 0 && (
          <Button variant="outline" onClick={resetPool} className="min-h-11 w-full sm:w-auto">
            <Trash2 className="mr-2 h-4 w-4" />
            Reset Pool
          </Button>
        )}
      </div>
      {winners.length > 0 && (
        <div className="space-y-2">
          <Label>Winners</Label>
          <div className="rounded-md border bg-background p-3">
            <ol className="list-decimal space-y-1 pl-5">
              {winners.map((winner, i) => (
                <li key={i} className="text-sm">{winner}</li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => copyWithFeedback(winners.join('\n'))} className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" />
              Copy Winners
            </Button>
            <Button variant="outline" onClick={downloadWinners} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
      {pool.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {pool.length} name{pool.length === 1 ? '' : 's'} left in pool.
        </p>
      )}
    </div>
  )
}