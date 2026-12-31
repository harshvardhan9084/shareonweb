'use client'

// Turn Tracker Wheel — add players with colors, spin the wheel to see whose
// turn it is, and advance, skip, or reverse with a full history.
// Runs on-device with the Canvas API; nothing leaves this tab.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { players: [] as { name: string; color: string }[] }

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#ec4899', '#f97316', '#14b8a6']

type WheelPlayer = { name: string; color: string }

function renderWheel(players: WheelPlayer[], angle: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 280
  canvas.height = 280
  const ctx = canvas.getContext('2d')
  if (!ctx || !players.length) return canvas
  const cx = 140, cy = 140, r = 130
  const slice = (2 * Math.PI) / players.length
  players.forEach((p, i) => {
    const start = angle + i * slice
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, r, start, start + slice)
    ctx.closePath()
    ctx.fillStyle = p.color
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(start + slice / 2)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText(p.name, r - 12, 5)
    ctx.restore()
  })
  ctx.beginPath()
  ctx.moveTo(cx, cy - r - 12)
  ctx.lineTo(cx - 8, cy - r - 26)
  ctx.lineTo(cx + 8, cy - r - 26)
  ctx.closePath()
  ctx.fillStyle = '#111'
  ctx.fill()
  return canvas
}

export function TurnTrackerWheelTool() {
  const [settings, set] = useToolSettings('turn-tracker-wheel', DEFAULTS)
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [reversed, setReversed] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [angle, setAngle] = useState(0)

  const players = settings.players

  const addPlayer = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a player name first.')
      return
    }
    set({ players: [...players, { name: trimmed, color }] })
    setName('')
    setColor(COLORS[players.length % COLORS.length])
  }, [name, color, players, set])

  const removePlayer = useCallback((index: number) => {
    const next = players.filter((_, i) => i !== index)
    set({ players: next })
    if (currentIndex >= next.length) setCurrentIndex(0)
  }, [players, currentIndex, set])

  const advance = useCallback(() => {
    if (players.length < 2) {
      toast.error('Add at least two players to rotate.')
      return
    }
    const next = reversed ? (currentIndex - 1 + players.length) % players.length : (currentIndex + 1) % players.length
    setCurrentIndex(next)
    setAngle((a) => a + 360 / players.length)
    setHistory((h) => [players[currentIndex].name + ' → ' + players[next].name, ...h].slice(0, 10))
  }, [players, currentIndex, reversed])

  const skip = useCallback(() => {
    if (players.length < 3) {
      toast.error('Need at least three players to skip.')
      return
    }
    const next = reversed ? (currentIndex - 2 + players.length) % players.length : (currentIndex + 2) % players.length
    setCurrentIndex(next)
    setAngle((a) => a + (720 / players.length))
    setHistory((h) => ['Skipped ' + players[currentIndex].name + ' → ' + players[next].name, ...h].slice(0, 10))
  }, [players, currentIndex, reversed])

  const toggleReverse = useCallback(() => {
    setReversed((r) => !r)
    toast.success(reversed ? 'Order is now forward.' : 'Order is now reversed.')
  }, [reversed])

  const copyCurrent = useCallback(() => {
    if (!players.length) {
      toast.error('Add a player first.')
      return
    }
    copyWithFeedback('Current turn: ' + players[currentIndex].name)
  }, [players, currentIndex])

  const copyOrder = useCallback(() => {
    if (!players.length) {
      toast.error('Add a player first.')
      return
    }
    const order = reversed ? [...players].reverse() : players
    copyWithFeedback(order.map((p) => p.name).join(' → '))
  }, [players, reversed])

  const [wheelCanvas, setWheelCanvas] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    setWheelCanvas(renderWheel(players, angle))
  }, [players, angle])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No player data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="player-name">Player name</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="player-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex" className="min-h-11 flex-1" />
          <div className="flex items-center gap-2">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background" aria-label="Player color" />
            <Button onClick={addPlayer} className="min-h-11">Add</Button>
          </div>
        </div>
      </div>

      {players.length > 0 && (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-center">
          <div className="relative">
            <div className="rounded-full border-4 border-border shadow-lg" style={{ width: 280, height: 280 }}>
              {wheelCanvas && (
                <img src={wheelCanvas.toDataURL()} alt="Turn wheel" className="h-full w-full rounded-full" width={280} height={280} />
              )}
            </div>
            <div className="absolute -top-1 left-1/2 h-0 w-0 -translate-x-1/2 border-x-8 border-t-[14px] border-x-transparent border-t-foreground" />
          </div>

          <div className="w-full max-w-xs space-y-3">
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-sm text-muted-foreground">Current turn</p>
              <p className="text-lg font-semibold" style={{ color: players[currentIndex]?.color }}>{players[currentIndex]?.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={advance} className="min-h-11">Next</Button>
              <Button onClick={skip} variant="outline" className="min-h-11">Skip</Button>
              <Button onClick={toggleReverse} variant="outline" className="min-h-11">{reversed ? 'Forward' : 'Reverse'}</Button>
              <Button onClick={copyCurrent} variant="outline" className="min-h-11">Copy player</Button>
            </div>
            <Button onClick={copyOrder} variant="secondary" className="min-h-11 w-full">Copy turn order</Button>
          </div>
        </div>
      )}

      {players.length > 0 && (
        <div className="space-y-2">
          <Label>Players</Label>
          <div className="space-y-1.5">
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md border border-border p-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="flex-1 text-sm">{p.name}</span>
                <span className="text-xs text-muted-foreground">{i === currentIndex ? '● current' : ''}</span>
                <Button variant="ghost" size="sm" className="h-9 w-9 p-0" onClick={() => removePlayer(i)} aria-label={`Remove ${p.name}`}>×</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="space-y-2">
          <Label>History</Label>
          <div className="space-y-1 rounded-lg border border-border p-3">
            {history.map((h, i) => (
              <p key={i} className="text-xs text-muted-foreground">{h}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
