'use client'

// Chat Word Cloud — pastes a Twitch/YouTube chat log and renders a word cloud
// on a canvas, entirely on-device. No servers, no uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  maxWords: 80,
  excludeStopwords: true,
  palette: 'ocean',
  font: 'sans-serif'
}

const PALETTES: Record<string, string[]> = {
  ocean: ['#0f4c81', '#1b7f8e', '#2ca6a4', '#7fd8be', '#c7f0db'],
  sunset: ['#6d2e46', '#a63d40', '#e07a5f', '#f2cc8f', '#f8f3d9'],
  forest: ['#1b4332', '#2d6a4f', '#40916c', '#74c69d', '#d8f3dc'],
  candy: ['#ff5d8f', '#ff8fab', '#ffb3c6', '#ffc8dd', '#ffe5ec'],
  mono: ['#1a1a2e', '#16213e', '#0f3460', '#533483', '#e94560'],
  pastel: ['#a8dadc', '#f1faee', '#e63946', '#f4a261', '#264653']
}

const FONTS = ['sans-serif', 'serif', 'monospace', 'cursive', 'Arial', 'Georgia', 'Courier New']

const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'its', 'our', 'their', 'not', 'no', 'so', 'just', 'im', 'ive', 'youre', 'dont', 'cant', 'wont', 'would', 'will', 'can', 'could', 'should', 'do', 'does', 'did', 'have', 'has', 'had', 'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'only', 'own', 'same', 'than', 'too', 'very', 's', 't', 'll', 're', 've', 'am', 'yah', 'yeah', 'lol', 'lmao', 'gg', 'wp', 'nice', 'good', 'great', 'ok', 'okay', 'yes', 'no', 'hey', 'hi', 'hello', 'bye', 'thanks', 'thank', 'please', 'pog', 'poggers', 'clap', 'kappa', 'pogchamp', 'monkas', 'omegalul', 'lul', 'w', 'l'])

export function StreamChatWordCloudTool() {
  const [text, setText] = useState('')
  const [cloudUrl, setCloudUrl] = useState<string | null>(null)
  const [settings, set] = useToolSettings('stream-chat-word-cloud', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const generate = useCallback(() => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste some chat messages first.')
      return
    }

    const words = lines.flatMap(line => line.split(/[^a-zA-Z0-9']+/)).filter(w => w.length > 1).map(w => w.toLowerCase())
    const filtered = settings.excludeStopwords ? words.filter(w => !STOPWORDS.has(w)) : words
    if (filtered.length === 0) {
      toast.error('No words left after filtering. Try disabling stopword exclusion.')
      return
    }

    const counts = new Map<string, number>()
    for (const w of filtered) counts.set(w, (counts.get(w) || 0) + 1)
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, settings.maxWords)

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 800, H = 600
    canvas.width = W
    canvas.height = H
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    const palette = PALETTES[settings.palette] || PALETTES.ocean
    const maxCount = sorted[0]?.[1] || 1
    const placed: { x: number; y: number; w: number; h: number; size: number; word: string; color: string }[] = []
    const cx = W / 2, cy = H / 2
    let angle = 0, radius = 0, maxRadius = 0

    const fits = (x: number, y: number, w: number, h: number) => {
      if (x - w / 2 < 0 || x + w / 2 > W || y - h / 2 < 0 || y + h / 2 > H) return false
      for (const p of placed) {
        if (Math.abs(x - p.x) < (w + p.w) / 2 && Math.abs(y - p.y) < (h + p.h) / 2) return false
      }
      return true
    }

    for (const [word, count] of sorted) {
      const size = 16 + (count / maxCount) * 56
      ctx.font = `${size}px ${settings.font}`
      const w = ctx.measureText(word).width + 4
      const h = size * 1.2
      let placedOk = false

      while (radius < 400) {
        const x = cx + Math.cos(angle) * radius
        const y = cy + Math.sin(angle) * radius
        if (fits(x, y, w, h)) {
          const color = palette[placed.length % palette.length]
          placed.push({ x, y, w, h, size, word, color })
          ctx.fillStyle = color
          ctx.fillText(word, x - w / 2 + 2, y + size / 3)
          placedOk = true
          break
        }
        angle += 0.3
        radius += 0.5
      }

      if (!placedOk) break
    }

    setCloudUrl(canvas.toDataURL('image/png'))
  }, [text, settings])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Generate a cloud first.')
      return
    }
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'chat-word-cloud.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your chat log is processed only in this tab to draw the word cloud." />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="chat-log">Chat log (one message per line)</Label>
            <Textarea
              id="chat-log"
              placeholder="Paste Twitch/YouTube chat messages here..."
              value={text}
              onChange={e => setText(e.target.value)}
              rows={10}
              className="min-h-32 resize-y font-mono text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="max-words">Max words</Label>
                <span className="text-sm text-muted-foreground">{settings.maxWords}</span>
              </div>
              <Slider
                id="max-words"
                min={10}
                max={200}
                step={10}
                value={[settings.maxWords]}
                onValueChange={v => set({ maxWords: v[0] })}
                className="min-h-11"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="exclude-stopwords">Exclude stopwords</Label>
              <Switch
                id="exclude-stopwords"
                checked={settings.excludeStopwords}
                onCheckedChange={v => set({ excludeStopwords: v })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="palette-select">Color palette</Label>
              <Select value={settings.palette} onValueChange={v => set({ palette: v })}>
                <SelectTrigger id="palette-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Pick a palette" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(PALETTES).map(p => (
                    <SelectItem key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="font-select">Font</Label>
              <Select value={settings.font} onValueChange={v => set({ font: v })}>
                <SelectTrigger id="font-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Pick a font" />
                </SelectTrigger>
                <SelectContent>
                  {FONTS.map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
            Generate Word Cloud
          </Button>
        </div>

        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background p-2">
            <canvas ref={canvasRef} className="h-auto w-full rounded" />
          </div>
          {cloudUrl && (
            <Button variant="outline" onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
              Download PNG
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
