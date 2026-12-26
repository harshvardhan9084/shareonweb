'use client'

// Tempo Tapper — measures BPM by timing taps. All timing happens locally.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Eraser, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TempoTapperTool() {
  const [taps, setTaps] = useState<number[]>([])
  const [copied, setCopied] = useState(false)
  const lastTapRef = useRef<number | null>(null)
  const [settings, setSettings] = useToolSettings('tempo-tapper', { maxTaps: 40 })

  const handleTap = useCallback(() => {
    const now = performance.now()
    if (lastTapRef.current !== null) {
      const interval = now - lastTapRef.current
      if (interval >= 120) {
        setTaps((prev) => {
          const next = [...prev, interval]
          return next.length > settings.maxTaps ? next.slice(next.length - settings.maxTaps) : next
        })
      }
    }
    lastTapRef.current = now
  }, [settings.maxTaps])

  const clear = useCallback(() => {
    setTaps([])
    lastTapRef.current = null
    toast.info('Cleared all taps.')
  }, [])

  const bpm = useMemo(() => {
    if (taps.length === 0) return null
    const avgInterval = taps.reduce((a, b) => a + b, 0) / taps.length
    return Math.round(60000 / avgInterval)
  }, [taps])

  const handleCopy = useCallback(async () => {
    if (bpm === null) {
      toast.error('No BPM yet — tap a few beats first.')
      return
    }
    await copyWithFeedback(String(bpm))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [bpm])

  const handleDownload = useCallback(() => {
    if (bpm === null) {
      toast.error('No BPM yet — tap a few beats first.')
      return
    }
    const content = `BPM: ${bpm}\nTaps: ${taps.length}\nGenerated with ShareOnWeb BPM Tapper\n`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('bpm.txt'))
  }, [bpm, taps.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your taps never leave your device." />
      <div className="flex flex-col items-center gap-4 rounded-lg border p-6">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Timer className="h-5 w-5" />
          <span className="text-sm">Tap on every beat</span>
        </div>
        <button
          type="button"
          onClick={handleTap}
          className="flex h-36 w-36 items-center justify-center rounded-full bg-primary text-primary-foreground text-4xl font-bold shadow-lg transition-transform active:scale-95 min-h-11"
          aria-label="Tap to measure tempo"
        >
          TAP
        </button>
        <div className="text-center">
          <div className="text-sm text-muted-foreground">Current BPM</div>
          <div className="text-6xl font-black tabular-nums">{bpm ?? '—'}</div>
          <div className="text-sm text-muted-foreground">{taps.length} interval{taps.length === 1 ? '' : 's'}</div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" className="min-h-11" onClick={clear}>
            <Eraser className="mr-2 h-4 w-4" /> Clear
          </Button>
          <Button variant="outline" className="min-h-11" onClick={handleCopy} disabled={bpm === null}>
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={bpm === null}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </div>
      </div>
      <p className="text-center text-sm text-muted-foreground">
        Tap at least 3–4 times for a stable reading. More taps = more accuracy.
      </p>
    </div>
  )
}
