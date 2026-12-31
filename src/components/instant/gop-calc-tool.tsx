'use client'

// GOP Calculator — computes keyframe intervals (seconds ↔ frames) and bitrate
// budgets for streaming configs. All math happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Film } from 'lucide-react'

const DEFAULTS = { fps: '30', seconds: '2' }

const PRESETS = [
  { label: 'Live (Twitch)', fps: '60', seconds: '2' },
  { label: 'Live (YouTube)', fps: '30', seconds: '2' },
  { label: 'VOD', fps: '30', seconds: '4' },
]

export function GopCalcTool() {
  const [settings, set] = useToolSettings('gop-calc', DEFAULTS)
  const [result, setResult] = useState<{ frames: number; kbpsPerSegment: number } | null>(null)

  const run = useCallback(() => {
    const fps = Number(settings.fps)
    const seconds = Number(settings.seconds)
    if (!Number.isFinite(fps) || fps <= 0) {
      toast.error('Enter a frame rate greater than zero.')
      return
    }
    if (!Number.isFinite(seconds) || seconds <= 0) {
      toast.error('Enter a keyframe interval greater than zero.')
      return
    }
    const frames = Math.round(fps * seconds)
    const kbpsPerSegment = Math.round((fps * seconds * 8) / 1000)
    setResult({ frames, kbpsPerSegment })
  }, [settings.fps, settings.seconds])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — your values stay on this device." />

      <div className="space-y-2">
        <Label htmlFor="fps">Frame rate (fps)</Label>
        <Input
          id="fps"
          type="number"
          min="1"
          step="1"
          value={settings.fps}
          onChange={(e) => set({ fps: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="seconds">Keyframe interval (seconds)</Label>
        <Input
          id="seconds"
          type="number"
          min="0.1"
          step="0.1"
          value={settings.seconds}
          onChange={(e) => set({ seconds: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset">Quick preset</Label>
        <Select
          value={`${settings.fps}/${settings.seconds}`}
          onValueChange={(v) => {
            const [fps, seconds] = v.split('/')
            set({ fps, seconds })
          }}
        >
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <span>Pick a preset…</span>
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.label} value={`${p.fps}/${p.seconds}`}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate GOP
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Results</span>
          </div>
          <div className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">GOP size:</span>{' '}
              <code className="rounded bg-muted px-1.5 py-0.5">{result.frames} frames</code>
            </p>
            <p>
              <span className="text-muted-foreground">Bitrate per segment:</span>{' '}
              <code className="rounded bg-muted px-1.5 py-0.5">{result.kbpsPerSegment} kbps</code>
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(`GOP: ${result.frames} frames (${settings.seconds}s at ${settings.fps}fps); ~${result.kbpsPerSegment} kbps/segment`)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
