'use client'

// DTMF Tone Generator — plays the standard dual-tone multi-frequency
// dial pad sounds for testing phone systems. Uses the Web Audio API to
// synthesize both sine waves on-device; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type DtmfKey = '1' | '2' | '3' | 'A' | '4' | '5' | '6' | 'B' | '7' | '8' | '9' | 'C' | '*' | '0' | '#' | 'D'

const DTMF_TABLE: Record<DtmfKey, { low: number; high: number }> = {
  '1': { low: 697, high: 1209 },
  '2': { low: 697, high: 1336 },
  '3': { low: 697, high: 1477 },
  'A': { low: 697, high: 1633 },
  '4': { low: 770, high: 1209 },
  '5': { low: 770, high: 1336 },
  '6': { low: 770, high: 1477 },
  'B': { low: 770, high: 1633 },
  '7': { low: 852, high: 1209 },
  '8': { low: 852, high: 1336 },
  '9': { low: 852, high: 1477 },
  'C': { low: 852, high: 1633 },
  '*': { low: 941, high: 1209 },
  '0': { low: 941, high: 1336 },
  '#': { low: 941, high: 1477 },
  'D': { low: 941, high: 1633 },
}

const KEY_ROWS: DtmfKey[][] = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
]

const FREQ_TEXT = Object.entries(DTMF_TABLE)
  .map(([k, v]) => `${k}: ${v.low} Hz + ${v.high} Hz`)
  .join('\n')

export function DtmfGeneratorTool() {
  const settings = useToolSettings('dtmf-generator-settings-v1', {
    durationMs: 120,
    volume: 0.5,
  })

  const [playingKey, setPlayingKey] = useState<DtmfKey | null>(null)

  const playTone = useCallback(
    (key: DtmfKey) => {
      const { low, high } = DTMF_TABLE[key]
      const ctx = new AudioContext()
      const gain = ctx.createGain()
      gain.gain.value = settings.volume
      gain.connect(ctx.destination)

      const oscLow = ctx.createOscillator()
      oscLow.type = 'sine'
      oscLow.frequency.value = low
      oscLow.connect(gain)

      const oscHigh = ctx.createOscillator()
      oscHigh.type = 'sine'
      oscHigh.frequency.value = high
      oscHigh.connect(gain)

      oscLow.start()
      oscHigh.start()
      oscLow.stop(ctx.currentTime + settings.durationMs / 1000)
      oscHigh.stop(ctx.currentTime + settings.durationMs / 1000)

      setPlayingKey(key)
      window.setTimeout(() => setPlayingKey(null), settings.durationMs)
    },
    [settings.durationMs, settings.volume]
  )

  const downloadFreqTable = useCallback(() => {
    const filename = safeFilename('dtmf-frequency-table.txt')
    downloadBlob(new Blob([FREQ_TEXT], { type: 'text/plain' }), filename)
    toast.success('Frequency table downloaded.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Tones are synthesized locally with the Web Audio API. Nothing is recorded or sent anywhere." />

      <div className="grid grid-cols-4 gap-2">
        {KEY_ROWS.flat().map((key) => (
          <Button
            key={key}
            variant={playingKey === key ? 'default' : 'outline'}
            className="min-h-11 text-lg font-semibold"
            onClick={() => playTone(key)}
            aria-label={`Play DTMF tone for ${key}`}
          >
            {key}
          </Button>
        ))}
      </div>

      <div className="space-y-4 rounded-md border p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="duration">Tone duration</Label>
            <span className="text-sm text-muted-foreground">{settings.durationMs} ms</span>
          </div>
          <Slider
            id="duration"
            min={50}
            max={500}
            step={10}
            value={[settings.durationMs]}
            onValueChange={([v]) => settings.set({ durationMs: v })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="volume">Volume</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.volume * 100)}%</span>
          </div>
          <Slider
            id="volume"
            min={0}
            max={1}
            step={0.05}
            value={[settings.volume]}
            onValueChange={([v]) => settings.set({ volume: v })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => copyWithFeedback(FREQ_TEXT)}
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy frequency table
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={downloadFreqTable}
        >
          <Download className="mr-2 h-4 w-4" />
          Download as text
        </Button>
      </div>
    </div>
  )
}
