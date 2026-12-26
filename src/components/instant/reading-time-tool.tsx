'use client'

// Reading Time — estimates reading and speaking time for any text at adjustable
// speeds. Everything is computed locally in this tab; no text ever leaves the
// device.

import { useCallback, useMemo, useState } from 'react'
import { Clock, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ReadingTimeTool() {
  const [text, setText] = useState('')
  const settings = useToolSettings('sow-reading-time-settings-v1', {
    readWpm: 238,
    speakWpm: 150,
    speedPreset: 'normal',
  })

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    const chars = text.length
    const readMinutes = words / settings.readWpm
    const speakMinutes = words / settings.speakWpm
    const fmt = (m: number) => {
      const totalSec = Math.round(m * 60)
      const min = Math.floor(totalSec / 60)
      const sec = totalSec % 60
      return min > 0 ? `${min}m ${sec}s` : `${sec}s`
    }
    return {
      words,
      chars,
      read: fmt(readMinutes),
      speak: fmt(speakMinutes),
    }
  }, [text, settings.readWpm, settings.speakWpm])

  const presetSpeeds: Record<string, { read: number; speak: number }> = {
    slow: { read: 150, speak: 110 },
    normal: { read: 238, speak: 150 },
    fast: { read: 300, speak: 190 },
  }

  const handlePreset = useCallback(
    (preset: string) => {
      const speeds = presetSpeeds[preset]
      if (!speeds) return
      settings.set({
        speedPreset: preset,
        readWpm: speeds.read,
        speakWpm: speeds.speak,
      })
    },
    [settings],
  )

  const summary = useMemo(() => {
    return `Reading time: ${stats.read}\nSpeaking time: ${stats.speak}\nWords: ${stats.words}\nCharacters: ${stats.chars}\nReading speed: ${settings.readWpm} wpm\nSpeaking speed: ${settings.speakWpm} wpm`
  }, [stats, settings.readWpm, settings.speakWpm])

  const handleDownload = useCallback(() => {
    if (!text.trim()) {
      toast.error('Add some text first.')
      return
    }
    downloadBlob(
      new Blob([summary], { type: 'text/plain' }),
      safeFilename('reading-time.txt'),
    )
  }, [text, summary])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here…"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="speed-preset">Speed preset</Label>
          <Select
            id="speed-preset"
            value={settings.speedPreset}
            onValueChange={handlePreset}
          >
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="read-wpm">Reading speed: {settings.readWpm} wpm</Label>
          <Slider
            id="read-wpm"
            min={100}
            max={400}
            step={5}
            value={[settings.readWpm]}
            onValueChange={(v) =>
              settings.set({
                readWpm: v[0],
                speedPreset: 'custom',
              })
            }
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="speak-wpm">Speaking speed: {settings.speakWpm} wpm</Label>
          <Slider
            id="speak-wpm"
            min={80}
            max={250}
            step={5}
            value={[settings.speakWpm]}
            onValueChange={(v) =>
              settings.set({
                speakWpm: v[0],
                speedPreset: 'custom',
              })
            }
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border bg-background p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Clock className="size-4" />
            Reading time
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.read}</p>
          <p className="text-sm text-muted-foreground">{stats.words} words · {stats.chars} characters</p>
        </div>
        <div className="rounded-md border bg-background p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Clock className="size-4" />
            Speaking time
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.speak}</p>
          <p className="text-sm text-muted-foreground">at {settings.speakWpm} wpm</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => copyWithFeedback(summary)}
          disabled={!text.trim()}
        >
          <Copy className="size-4" />
          Copy summary
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleDownload}
          disabled={!text.trim()}
        >
          <Download className="size-4" />
          Download
        </Button>
      </div>
    </div>
  )
}
