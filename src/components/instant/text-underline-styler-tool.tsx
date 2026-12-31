'use client'

// Text Underline Styler — paste text, click words to underline them,
// and choose a style, thickness, and color. Everything runs in this tab.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  style: 'wavy',
  thickness: 2,
  color: '#3b82f6',
}

const STYLES = [
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
  { value: 'wavy', label: 'Wavy' },
  { value: 'double', label: 'Double' },
]

export function TextUnderlineStylerTool() {
  const [text, setText] = useState('')
  const [underlined, setUnderlined] = useState<number[]>([])
  const [settings, set] = useToolSettings('text-underline-styler', DEFAULTS)

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text])

  const toggleWord = (index: number) => {
    setUnderlined((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    )
  }

  const underlineCss = `text-decoration-line: underline; text-decoration-style: ${settings.style}; text-decoration-thickness: ${settings.thickness}px; text-decoration-color: ${settings.color};`

  const htmlOutput = useMemo(() => {
    if (!text.trim()) return ''
    let wordIndex = 0
    const parts = text.split(/\s+/).map((word, i) => {
      if (underlined.includes(wordIndex)) {
        wordIndex++
        return `<span style="${underlineCss}">${word}</span>`
      }
      wordIndex++
      return word
    })
    return parts.join(' ')
  }, [text, underlined, underlineCss])

  const copyHtml = async () => {
    if (!htmlOutput) {
      toast.error('Add some text first.')
      return
    }
    await copyWithFeedback(htmlOutput)
  }

  const copyCss = async () => {
    if (!text.trim()) {
      toast.error('Add some text first.')
      return
    }
    await copyWithFeedback(underlineCss)
  }

  const clearAll = () => {
    setText('')
    setUnderlined([])
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="underline-text">Your text</Label>
        <Textarea
          id="underline-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setUnderlined([])
          }}
          placeholder="Paste or type plain text here…"
          className="min-h-32"
        />
        <p className="text-sm text-muted-foreground">Click a word in the preview to toggle its underline.</p>
      </div>

      {words.length > 0 && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="rounded-md border bg-background p-4 text-lg leading-relaxed">
            {words.map((word, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleWord(i)}
                className={cn(
                  'mr-1 rounded px-0.5 py-0.5 transition-colors min-h-11',
                  underlined.includes(i) && 'bg-primary/10'
                )}
                style={
                  underlined.includes(i)
                    ? {
                        textDecorationLine: 'underline',
                        textDecorationStyle: settings.style as 'dashed' | 'dotted' | 'wavy' | 'double',
                        textDecorationThickness: `${settings.thickness}px`,
                        textDecorationColor: settings.color,
                      }
                    : undefined
                }
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="underline-style">Style</Label>
          <Select
            value={settings.style}
            onValueChange={(v) => set({ style: v })}
          >
            <SelectTrigger id="underline-style" className="min-h-11">
              <SelectValue placeholder="Choose style" />
            </SelectTrigger>
            <SelectContent>
              {STYLES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="underline-thickness">Thickness — {settings.thickness}px</Label>
          <Slider
            id="underline-thickness"
            min={1}
            max={5}
            step={1}
            value={[settings.thickness]}
            onValueChange={([v]) => set({ thickness: v })}
            className="py-2"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="underline-color">Color</Label>
        <input
          id="underline-color"
          type="color"
          value={settings.color}
          onChange={(e) => set({ color: e.target.value })}
          className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copyHtml} className="min-h-11 flex-1">Copy HTML</Button>
        <Button onClick={copyCss} variant="outline" className="min-h-11 flex-1">Copy CSS Background</Button>
        <Button onClick={clearAll} variant="ghost" className="min-h-11">Clear</Button>
      </div>
    </div>
  )
}
