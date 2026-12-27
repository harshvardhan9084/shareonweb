'use client'

// Endgame Clock — a chess clock with custom time controls, move tracking,
// and a downloadable game log. Runs entirely on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minutes: 5, increment: 0, lowTimeBeep: true }

export function ChessEndgameClockTool() {
  const [settings, set] = useToolSettings('chess-endgame-clock', DEFAULTS)
  const [player1Time, setPlayer1Time] = useState(settings.minutes * 60)
  const [player2Time, setPlayer2Time] = useState(settings.minutes * 60)
  const [moveCount, setMoveCount] = useState(0)
  const [activePlayer, setActivePlayer] = useState<1 | 2 | 0>(0)
  const [isRunning, setIsRunning] = useState(false)
  const [log, setLog] = useState<{ move: number; player: number; time: string }[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)
  const beepPlayedRef = useRef(false)

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
  }, [])

  const beep = useCallback(() => {
    try {
      const ctx = new AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 880
      gain.gain.value = 0.2
      osc.start()
      setTimeout(() => osc.stop(), 150)
    } catch {}
  }, [])

  const tick = useCallback(() => {
    const elapsed = (Date.now() - startTimeRef.current) / 1000
    if (activePlayer === 1) {
      setPlayer1Time((t) => {
        const next = Math.max(0, t - elapsed)
        if (next <= 10 && settings.lowTimeBeep && !beepPlayedRef.current) {
          beepPlayedRef.current = true
          beep()
        }
        if (next === 0) {
          stopTimer()
          setIsRunning(false)
          toast.error('Player 1 ran out of time')
        }
        return next
      })
    } else if (activePlayer === 2) {
      setPlayer2Time((t) => {
        const next = Math.max(0, t - elapsed)
        if (next <= 10 && settings.lowTimeBeep && !beepPlayedRef.current) {
          beepPlayedRef.current = true
          beep()
        }
        if (next === 0) {
          stopTimer()
          setIsRunning(false)
          toast.error('Player 2 ran out of time')
        }
        return next
      })
    }
    startTimeRef.current = Date.now()
  }, [activePlayer, beep, settings.lowTimeBeep, stopTimer])

  const start = useCallback(() => {
    setActivePlayer(1)
    setIsRunning(true)
    startTimeRef.current = Date.now()
    beepPlayedRef.current = false
    timerRef.current = setInterval(tick, 250)
  }, [tick])

  const pause = useCallback(() => {
    stopTimer()
    setIsRunning(false)
    setActivePlayer(0)
  }, [stopTimer])

  const reset = useCallback(() => {
    stopTimer()
    setIsRunning(false)
    setActivePlayer(0)
    setPlayer1Time(settings.minutes * 60)
    setPlayer2Time(settings.minutes * 60)
    setMoveCount(0)
    setLog([])
    beepPlayedRef.current = false
  }, [settings.minutes, stopTimer])

  const pressMove = useCallback(() => {
    if (!isRunning || activePlayer === 0) return
    const now = new Date()
    const time = now.toLocaleTimeString()
    setMoveCount((m) => m + 1)
    setLog((l) => [...l, { move: moveCount + 1, player: activePlayer, time }])
    if (activePlayer === 1) {
      setPlayer1Time((t) => t + settings.increment)
      setActivePlayer(2)
    } else {
      setPlayer2Time((t) => t + settings.increment)
      setActivePlayer(1)
    }
    startTimeRef.current = Date.now()
    beepPlayedRef.current = false
  }, [activePlayer, isRunning, moveCount, settings.increment])

  const downloadLog = useCallback(() => {
    if (log.length === 0) {
      toast.error('No moves recorded yet')
      return
    }
    const lines = log.map((m) => `Move ${m.move}: Player ${m.player} at ${m.time}`)
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'endgame-log.txt')
  }, [log])

  const copyLog = useCallback(() => {
    if (log.length === 0) {
      toast.error('No moves recorded yet')
      return
    }
    const lines = log.map((m) => `Move ${m.move}: Player ${m.player} at ${m.time}`)
    copyWithFeedback(lines.join('\n'))
  }, [log])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const p1Percent = Math.min(100, (player1Time / (settings.minutes * 60)) * 100)
  const p2Percent = Math.min(100, (player2Time / (settings.minutes * 60)) * 100)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All timing and logging happens in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="minutes">Minutes per side</Label>
          <Select value={String(settings.minutes)} onValueChange={(v) => set({ minutes: Number(v) })}>
            <SelectTrigger id="minutes" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 3, 5, 10, 15, 30].map((m) => (
                <SelectItem key={m} value={String(m)}>{m} min</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="increment">Increment per move (s)</Label>
          <Select value={String(settings.increment)} onValueChange={(v) => set({ increment: Number(v) })}>
            <SelectTrigger id="increment" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[0, 2, 5, 10, 15, 30].map((s) => (
                <SelectItem key={s} value={String(s)}>{s} s</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="beep">Low-time beep</Label>
          <Select value={settings.lowTimeBeep ? 'on' : 'off'} onValueChange={(v) => set({ lowTimeBeep: v === 'on' })}>
            <SelectTrigger id="beep" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="on">On</SelectItem>
              <SelectItem value="off">Off</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium">Player 1</span>
            <span className="text-2xl font-mono">{formatTime(player1Time)}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${p1Percent}%` }} />
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium">Player 2</span>
            <span className="text-2xl font-mono">{formatTime(player2Time)}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${p2Percent}%` }} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {!isRunning ? (
          <Button onClick={start} className="min-h-11">Start</Button>
        ) : (
          <Button onClick={pause} variant="outline" className="min-h-11">Pause</Button>
        )}
        <Button onClick={pressMove} disabled={!isRunning} className="min-h-11">Move</Button>
        <Button onClick={reset} variant="outline" className="min-h-11">Reset</Button>
        <Button onClick={downloadLog} variant="outline" className="min-h-11">Download Log</Button>
        <Button onClick={copyLog} variant="outline" className="min-h-11">Copy Log</Button>
      </div>

      <div className="text-sm text-muted-foreground">Moves: {moveCount}</div>

      {log.length > 0 && (
        <div className="rounded-md border p-3 max-h-40 overflow-y-auto">
          {log.slice(-10).map((m) => (
            <div key={m.move} className="text-sm">
              Move {m.move}: Player {m.player} — {m.time}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
