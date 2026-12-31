'use client'

// BPM Tapper — tap along with any beat to measure its tempo.
// Uses performance.now() locally; no network, fully on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Timer, RotateCcw } from 'lucide-react'

const DEFAULTS = { tapCount: 8 }

export function TempoTapperTool() {
  const [taps, setTaps] = useState<number[]>([])
  const [bpm, setBpm] = useState<number | null>(null)
  const [avgBpm, setAvgBpm] = useState<number | null>(null)
  const lastTapRef = useRef<number | null>(null)
  const [settings, set] = useToolSettings('tempo-tapper', DEFAULTS)

  const handleTap = useCallback(() => {
    const now = performance.now()
    if (lastTapRef.current !== null) {
      const diff = now - lastTapRef.current
      if (diff < 150) {
        toast.error('Tap faster — too close together.')
        return
      }
      const instantBpm = 60000 / diff
      setBpm(Math.round(instantBpm * 10) / 10)
      setTaps((prev) => {
        const next = [...prev, now]
        if (next.length > settings.tapCount) next.shift()
        if (next.length >= 2) {
          const intervals = next.slice(1).map((t, i) => t - next[i])
          const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
          setAvgBpm(Math.round((60000 / avg) * 10) / 10)
        }
        return next
      })
    }
    lastTapRef.current = now
  }, [settings.tapCount])

  const reset = useCallback(() => {
    setTaps([])
    setBpm(null)
    setAvgBpm(null)
    lastTapRef.current = null
  }, [])

  const copyResult = useCallback(() => {
    const value = avgBpm ?? bpm
    if (!value) {
      toast.error('Tap a few times first.')
      return
    }
    void copyWithFeedback(String(value))
  }, [avgBpm, bpm])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Taps are timed locally with performance.now(). Nothing leaves this device." />
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Tap the beat</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={reset} aria-label="Reset taps">
          <RotateCcw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
      <Button
        onClick={handleTap}
        className="min-h-11 w-full py-12 text-xl"
        aria-label="Tap to measure tempo"
      >
        <Timer className="mr-2 h-6 w-6" /> Tap
      </Button>
      <p className="text-sm text-muted-foreground">
        Press the button or your spacebar on each beat.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Instant BPM</p>
          <p className="text-3xl font-bold" aria-live="polite">{bpm ?? '—'}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Average (last {settings.tapCount})</p>
          <p className="text-3xl font-bold" aria-live="polite">{avgBpm ?? '—'}</p>
        </div>
      </div>
      {taps.length >= 2 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Tap history ({taps.length})</p>
          <div className="flex h-12 items-end gap-1">
            {taps.map((t, i) => {
              const prev = taps[i - 1]
              const h = prev ? Math.min(100, Math.max(8, 60000 / (t - prev) / 2)) : 8
              return (
                <div
                  key={t}
                  className="flex-1 rounded-sm bg-primary"
                  style={{ height: `${h}%` }}
                  title={`Tap ${i + 1}`}
                />
              )
            })}
          </div>
        </div>
      )}
      <Button variant="outline" className="min-h-11 w-full" onClick={copyResult}>
        Copy BPM
      </Button>
    </div>
  )
}
