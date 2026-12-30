'use client'

// Type Pairing Matcher — matches up to three Google Fonts by contrast metrics
// (x-height ratio, stroke weight) and shows a live demo with adjustable size
// and spacing. All font analysis happens in this tab via the browser's own
// rendering engine.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2 } from 'lucide-react'

const DEFAULTS = { size: 24, spacing: 0 }

const ROLES = ['body', 'heading', 'caption']

const FALLBACK_STACKS: Record<string, string> = {
  body: 'system-ui, -apple-system, sans-serif',
  heading: 'Georgia, serif',
  caption: 'ui-monospace, monospace'
}

function estimateXHeight(font: string): number {
  const canvas = document.createElement('canvas')
  canvas.width = 200
  canvas.height = 100
  const ctx = canvas.getContext('2d')!
  ctx.font = '60px ' + font
  const xWidth = ctx.measureText('x').width
  ctx.font = '60px ' + font
  const capWidth = ctx.measureText('H').width
  return capWidth > 0 ? xWidth / capWidth : 1
}

function estimateStrokeWeight(font: string): number {
  const canvas = document.createElement('canvas')
  canvas.width = 200
  canvas.height = 100
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 60px ' + font
  const boldWidth = ctx.measureText('W').width
  ctx.font = 'normal 60px ' + font
  const normalWidth = ctx.measureText('W').width
  return normalWidth > 0 ? boldWidth / normalWidth : 1
}

function computeContrastScore(fonts: { name: string; role: string }[]): number {
  if (fonts.length < 2) return 50
  const metrics = fonts.map(f => ({
    x: estimateXHeight(f.name),
    w: estimateStrokeWeight(f.name)
  }))
  let xDiff = 0
  let wDiff = 0
  for (let i = 0; i < metrics.length - 1; i++) {
    xDiff += Math.abs(metrics[i].x - metrics[i + 1].x)
    wDiff += Math.abs(metrics[i].w - metrics[i + 1].w)
  }
  const avgX = xDiff / (metrics.length - 1)
  const avgW = wDiff / (metrics.length - 1)
  const xScore = Math.max(0, 100 - Math.abs(avgX - 0.15) * 400)
  const wScore = Math.max(0, 100 - Math.abs(avgW - 0.2) * 300)
  return Math.round((xScore + wScore) / 2)
}

function buildCssImport(fonts: { name: string; role: string }[]): string {
  const names = fonts.map(f => f.name.trim().replace(/\s+/g, '+')).join('|')
  return `@import url('https://fonts.googleapis.com/css2?family=${names}&display=swap');`
}

function buildFontStack(fonts: { name: string; role: string }[]): string {
  const primary = fonts.find(f => f.role === 'heading') || fonts[0]
  const secondary = fonts.find(f => f.role === 'body') || fonts[1] || fonts[0]
  const fallback = FALLBACK_STACKS[primary.role] || FALLBACK_STACKS.body
  return `'${primary.name.trim()}', '${secondary.name.trim()}', ${fallback}`
}

export function TypePairingMatcherTool() {
  const [fonts, setFonts] = useState<{ name: string; role: string }[]>([
    { name: 'Inter', role: 'body' },
    { name: 'Playfair Display', role: 'heading' }
  ])
  const [settings, set] = useToolSettings('type-pairing-matcher', DEFAULTS)
  const [showDemo, setShowDemo] = useState(true)

  const updateFont = useCallback((index: number, field: 'name' | 'role', value: string) => {
    setFonts(prev => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }, [])

  const addFont = useCallback(() => {
    if (fonts.length >= 3) {
      toast.error('Maximum of three fonts allowed.')
      return
    }
    setFonts(prev => [...prev, { name: '', role: 'caption' }])
  }, [fonts.length])

  const removeFont = useCallback((index: number) => {
    setFonts(prev => prev.filter((_, i) => i !== index))
  }, [])

  const validFonts = useMemo(() => fonts.filter(f => f.name.trim().length > 0), [fonts])

  const [score, setScore] = useState(50)

  useEffect(() => {
    const t = setTimeout(() => {
      setScore(computeContrastScore(validFonts))
    }, 0)
    return () => clearTimeout(t)
  }, [validFonts])

  const cssImport = useMemo(() => buildCssImport(validFonts), [validFonts])

  const fontStack = useMemo(() => buildFontStack(validFonts), [validFonts])

  const demoStyle = useMemo(() => ({
    fontSize: `${settings.size}px`,
    letterSpacing: `${settings.spacing}px`,
    fontFamily: fontStack
  }), [settings.size, settings.spacing, fontStack])

  const copyCss = useCallback(() => {
    if (validFonts.length === 0) {
      toast.error('Add at least one font first.')
      return
    }
    copyWithFeedback(cssImport)
  }, [cssImport, validFonts.length])

  const copyStack = useCallback(() => {
    if (validFonts.length === 0) {
      toast.error('Add at least one font first.')
      return
    }
    copyWithFeedback(fontStack)
  }, [fontStack, validFonts.length])

  const clearAll = useCallback(() => {
    setFonts([{ name: 'Inter', role: 'body' }, { name: 'Playfair Display', role: 'heading' }])
    set({ size: 24, spacing: 0 })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Font metrics are measured in this tab using Canvas; nothing leaves your device." />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Fonts</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={addFont} disabled={fonts.length >= 3}>
              Add font
            </Button>
            <TwoStepClear question="Clear all fonts and reset settings?" onErase={clearAll} />
          </div>
        </div>

        {fonts.map((font, index) => (
          <div key={index} className="space-y-2 rounded-md border border-border p-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`font-name-${index}`}>Font {index + 1}</Label>
                <Input
                  id={`font-name-${index}`}
                  value={font.name}
                  onChange={(e) => updateFont(index, 'name', e.target.value)}
                  placeholder="e.g. Inter"
                  className="min-h-11"
                />
              </div>
              <div className="w-32 space-y-1">
                <Label htmlFor={`font-role-${index}`}>Role</Label>
                <Select
                  value={font.role}
                  onValueChange={(v) => updateFont(index, 'role', v)}
                >
                  <SelectTrigger id={`font-role-${index}`} className="min-h-11 w-full">
                    <span>{font.role}</span>
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map(role => (
                      <SelectItem key={role} value={role}>{role}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {fonts.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 mt-5"
                  onClick={() => removeFont(index)}
                  aria-label={`Remove font ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {validFonts.length >= 2 && (
        <div className="rounded-md border border-border p-4 space-y-2">
          <Label>Contrast Score</Label>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${score}%` }}
              />
            </div>
            <span className="text-sm font-medium">{score}/100</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {score >= 70 ? 'Great contrast — these fonts should pair well.' : score >= 45 ? 'Decent contrast — consider adjusting weights or roles.' : 'Low contrast — try fonts with more distinct x-heights.'}
          </p>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Demo Preview</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => setShowDemo(v => !v)}>
            {showDemo ? 'Hide' : 'Show'}
          </Button>
        </div>

        {showDemo && validFonts.length > 0 && (
          <div className="space-y-4">
            <div className="rounded-md border border-border p-6 bg-background">
              <p style={demoStyle} className="text-foreground">
                The quick brown fox jumps over the lazy dog.
              </p>
              <p style={{ ...demoStyle, fontSize: `${settings.size * 0.7}px` }} className="text-muted-foreground mt-2">
                A caption line for comparison.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="size-slider">Size: {settings.size}px</Label>
                <Slider
                  id="size-slider"
                  min={12}
                  max={48}
                  step={1}
                  value={[settings.size]}
                  onValueChange={(v) => set({ size: v[0] })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="spacing-slider">Letter spacing: {settings.spacing}px</Label>
                <Slider
                  id="spacing-slider"
                  min={-2}
                  max={8}
                  step={0.5}
                  value={[settings.spacing]}
                  onValueChange={(v) => set({ spacing: v[0] })}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {validFonts.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-md border border-border p-3 space-y-2">
            <Label>CSS Import</Label>
            <code className="block text-xs break-all bg-muted rounded p-2">{cssImport}</code>
            <Button variant="outline" size="sm" className="min-h-11 w-full sm:w-auto" onClick={copyCss}>
              Copy import link
            </Button>
          </div>
          <div className="rounded-md border border-border p-3 space-y-2">
            <Label>Font Stack</Label>
            <code className="block text-xs break-all bg-muted rounded p-2">{fontStack}</code>
            <Button variant="outline" size="sm" className="min-h-11 w-full sm:w-auto" onClick={copyStack}>
              Copy stack
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}