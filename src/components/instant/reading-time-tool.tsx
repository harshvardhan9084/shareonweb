'use client'

// Reading Time — estimates reading and speaking duration for any text at
// adjustable speeds. Pure client-side math, no network calls, no server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { readWpm: 200, speakWpm: 130 }

export function ReadingTimeTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('reading-time', DEFAULTS)

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    const readMinutes = words / settings.readWpm
    const speakMinutes = words / settings.speakWpm
    return { words, readMinutes, speakMinutes }
  }, [text, settings.readWpm, settings.speakWpm])

  const formatDuration = (minutes: number) => {
    if (minutes === 0) return '0 min'
    const m = Math.floor(minutes)
    const s = Math.round((minutes - m) * 60)
    if (m === 0) return `${s} sec`
    if (s === 0) return `${m} min`
    return `${m} min ${s} sec`
  }

  const handleCopy = useCallback(async () => {
    if (stats.words === 0) {
      toast.error('Add some text first.')
      return
    }
    const summary = `Reading time: ${formatDuration(stats.readMinutes)} at ${settings.readWpm} WPM\nSpeaking time: ${formatDuration(stats.speakMinutes)} at ${settings.speakWpm} WPM\nWords: ${stats.words}`
    await copyWithFeedback(summary)
  }, [stats, settings])

  const handleClear = useCallback(() => {
    setText('')
    set({ readWpm: DEFAULTS.readWpm, speakWpm: DEFAULTS.speakWpm })
    toast.success('Cleared everything')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All timing math happens in this tab. Your text never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="reading-text">Your text</Label>
        <Textarea
          id="reading-text"
          placeholder="Paste or type your text here…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-40"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Reading speed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Slider
              value={[settings.readWpm]}
              min={100}
              max={400}
              step={10}
              onValueChange={(v) => set({ readWpm: v[0] })}
            />
            <p className="text-sm text-muted-foreground">{settings.readWpm} words per minute</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Speaking speed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Slider
              value={[settings.speakWpm]}
              min={80}
              max={250}
              step={10}
              onValueChange={(v) => set({ speakWpm: v[0] })}
            />
            <p className="text-sm text-muted-foreground">{settings.speakWpm} words per minute</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="pt-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Words</p>
              <p className="text-2xl font-semibold">{stats.words.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Read time</p>
              <p className="text-2xl font-semibold">{formatDuration(stats.readMinutes)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Speak time</p>
              <p className="text-2xl font-semibold">{formatDuration(stats.speakMinutes)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11" disabled={stats.words === 0}>
              Copy summary
            </Button>
            <Button variant="outline" onClick={handleClear} className="min-h-11">
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
