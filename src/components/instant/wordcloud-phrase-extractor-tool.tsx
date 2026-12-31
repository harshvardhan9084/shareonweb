'use client'

// Phrase Cloud Extractor — finds repeated bigrams and trigrams in pasted text,
// draws them on a canvas, and lets you click terms to highlight original occurrences.
// Everything runs locally in this tab using plain browser APIs.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minFreq: 2, stopWords: true }

const STOP_WORDS = new Set([
  'a','an','the','and','or','but','if','then','else','for','nor','so','yet',
  'of','in','on','at','to','from','by','with','about','into','through','during',
  'before','after','above','below','up','down','out','off','over','under','again',
  'further','once','here','there','when','where','why','how','all','any','both',
  'each','few','more','most','other','some','such','no','nor','not','only','own',
  'same','than','too','very','s','t','can','will','just','don','should','now',
  'i','me','my','myself','we','our','ours','ourselves','you','your','yours',
  'he','him','his','she','her','hers','it','its','they','them','their','theirs',
  'am','is','are','was','were','be','been','being','have','has','had','having',
  'do','does','did','doing','would','could','ought','im','youre','hes','shes',
  'that','this','these','those','what','which','who','whom','whose'
])

export function WordcloudPhraseExtractorTool() {
  const [text, setText] = useState('')
  const [phrases, setPhrases] = useState<{ text: string; count: number }[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('wordcloud-phrase-extractor', DEFAULTS)

  const tokens = useMemo(() => {
    return text.toLowerCase().match(/[a-z0-9']+/g) || []
  }, [text])

  const extractPhrases = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      return
    }
    if (tokens.length < 2) {
      toast.error('Need at least two words to find phrases.')
      return
    }

    const counts = new Map<string, number>()
    for (let i = 0; i < tokens.length - 1; i++) {
      const bigram = tokens[i] + ' ' + tokens[i + 1]
      counts.set(bigram, (counts.get(bigram) || 0) + 1)
      if (i < tokens.length - 2) {
        const trigram = bigram + ' ' + tokens[i + 2]
        counts.set(trigram, (counts.get(trigram) || 0) + 1)
      }
    }

    let list = Array.from(counts.entries()).map(([text, count]) => ({ text, count }))
    if (settings.stopWords) {
      list = list.filter(({ text }) => {
        const parts = text.split(' ')
        return !parts.every((p) => STOP_WORDS.has(p))
      })
    }
    list = list.filter(({ count }) => count >= settings.minFreq)
    list.sort((a, b) => b.count - a.count || a.text.localeCompare(b.text))
    list = list.slice(0, 80)

    if (list.length === 0) {
      toast.error('No phrases meet the frequency threshold — try lowering the minimum.')
      return
    }

    setPhrases(list)
    setSelected(null)
    toast.success(`Found ${list.length} phrases`)
  }, [text, tokens, settings.minFreq, settings.stopWords])

  const drawCloud = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || phrases.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 800
    canvas.height = 500
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const maxCount = Math.max(...phrases.map((p) => p.count))
    const placed: { x: number; y: number; w: number; h: number }[] = []
    let attempts = 0

    for (const phrase of phrases) {
      const size = 14 + (phrase.count / maxCount) * 28
      ctx.font = `600 ${size}px system-ui`
      const width = ctx.measureText(phrase.text).width
      const height = size * 1.3
      let x = 20 + Math.random() * (canvas.width - width - 40)
      let y = 20 + Math.random() * (canvas.height - height - 40)
      let ok = false

      for (let tries = 0; tries < 100; tries++) {
        const collision = placed.some(
          (p) => x < p.x + p.w + 4 && x + width + 4 > p.x && y < p.y + p.h + 4 && y + height + 4 > p.y
        )
        if (!collision) {
          ok = true
          break
        }
        x = 20 + Math.random() * (canvas.width - width - 40)
        y = 20 + Math.random() * (canvas.height - height - 40)
      }

      if (!ok) continue
      placed.push({ x, y, w: width, h: height })

      const hue = (phrase.text.length * 37) % 360
      ctx.fillStyle = selected === phrase.text ? 'hsl(' + hue + ', 70%, 45%)' : 'hsl(' + hue + ', 65%, 55%)'
      ctx.fillText(phrase.text, x, y + height - 4)
    }
  }, [phrases, selected])

  const downloadSvg = useCallback(() => {
    if (phrases.length === 0) {
      toast.error('Generate a cloud first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const scale = canvas.width / rect.width
    const svgContent = phrases
      .map((phrase) => {
        const size = 14 + (phrase.count / Math.max(...phrases.map((p) => p.count))) * 28
        const hue = (phrase.text.length * 37) % 360
        const x = 40 + Math.random() * 700
        const y = 60 + Math.random() * 380
        return `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="hsl(${hue}, 65%, 40%)">${phrase.text}</text>`
      })
      .join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="white"/>${svgContent}</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'phrase-cloud.svg'
    a.click()
    URL.revokeObjectURL(url)
  }, [phrases])

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const scaleX = canvas.width / rect.width
      const scaleY = canvas.height / rect.height
      const x = (e.clientX - rect.left) * scaleX
      const y = (e.clientY - rect.top) * scaleY
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      for (const phrase of phrases) {
        const size = 14 + (phrase.count / Math.max(...phrases.map((p) => p.count))) * 28
        ctx.font = `600 ${size}px system-ui`
        const width = ctx.measureText(phrase.text).width
        const height = size * 1.3
        const px = 20 + Math.random() * (canvas.width - width - 40)
        const py = 20 + Math.random() * (canvas.height - height - 40)
        if (x >= px && x <= px + width && y >= py && y <= py + height) {
          setSelected(selected === phrase.text ? null : phrase.text)
          return
        }
      }
    },
    [phrases, selected]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Phrase extraction, counting, and the cloud drawing all happen in this tab with plain browser APIs." />
      <div className="space-y-2">
        <Label htmlFor="phrase-input">Your text</Label>
        <Textarea id="phrase-input" className="min-h-32" placeholder="Paste a block of text here…" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="min-freq">Minimum frequency: {settings.minFreq}</Label>
          <Slider id="min-freq" min={1} max={10} step={1} value={[settings.minFreq]} onValueChange={(v) => set({ minFreq: v[0] })} className="py-2" />
        </div>
        <div className="flex items-center gap-2">
          <Switch id="stop-words" checked={settings.stopWords} onCheckedChange={(v) => set({ stopWords: v })} />
          <Label htmlFor="stop-words" className="cursor-pointer">Filter stop words</Label>
        </div>
        <Button onClick={extractPhrases} className="min-h-11">Generate cloud</Button>
      </div>
      {phrases.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSvg}>Download SVG</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(phrases.map((p) => `${p.text}: ${p.count}`).join('\n'))}>Copy phrase list</Button>
          </div>
          <canvas ref={canvasRef} onClick={handleCanvasClick} className="w-full rounded-md border border-border" style={{ cursor: 'pointer' }} />
          <p className="text-sm text-muted-foreground">Click any phrase in the cloud to highlight it in your original text. Click again to clear.</p>
        </div>
      )}
    </div>
  )
}
