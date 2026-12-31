'use client'

// Companion Planting Matrix — pick crops, see compatibility ratings with reasons,
// and export a printable PNG or copy a summary. All logic runs on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  copyWithFeedback,
  PrivacyStrip,
  downloadBlob,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { crops: [] as string[] }

// Crop list and embedded rule table (compatibility per pair).
const CROPS = [
  'Tomato', 'Basil', 'Carrot', 'Onion', 'Lettuce', 'Cucumber',
  'Pepper', 'Radish', 'Beans', 'Peas', 'Cabbage', 'Potato',
  'Dill', 'Marigold', 'Nasturtium', 'Spinach', 'Zucchini', 'Kale',
  'Beet', 'Garlic',
] as const

type Rating = 'good' | 'neutral' | 'bad'

// Rule table keyed by "cropA|cropB" (sorted alphabetically).
const RULES: Record<string, { rating: Rating; reason: string }> = {
  'Basil|Tomato': { rating: 'good', reason: 'Basil repels aphids and improves tomato flavor.' },
  'Carrot|Onion': { rating: 'good', reason: 'Onion scent deters carrot fly.' },
  'Carrot|Tomato': { rating: 'good', reason: 'Tomatoes provide partial shade for carrots.' },
  'Cucumber|Radish': { rating: 'good', reason: 'Radishes repel cucumber beetles.' },
  'Marigold|Tomato': { rating: 'good', reason: 'Marigolds repel nematodes and whiteflies.' },
  'Nasturtium|Cucumber': { rating: 'good', reason: 'Nasturtiums trap aphids away from cucumbers.' },
  'Beans|Peas': { rating: 'good', reason: 'Both fix nitrogen; they share similar needs.' },
  'Cabbage|Dill': { rating: 'good', reason: 'Dill attracts wasps that eat cabbage worms.' },
  'Beet|Onion': { rating: 'good', reason: 'Onions deter beet leaf miners.' },
  'Garlic|Rose': { rating: 'good', reason: 'Garlic repels aphids and blackspot.' },
  'Lettuce|Spinach': { rating: 'good', reason: 'They grow well together in cool weather.' },
  'Potato|Beans': { rating: 'bad', reason: 'Beans and potatoes compete for nutrients.' },
  'Onion|Peas': { rating: 'bad', reason: 'Onions stunt pea growth.' },
  'Tomato|Potato': { rating: 'bad', reason: 'Both attract blight; avoid planting together.' },
  'Cabbage|Strawberry': { rating: 'bad', reason: 'Cabbage inhibits strawberry growth.' },
  'Fennel|Tomato': { rating: 'bad', reason: 'Fennel secretes chemicals that stunt tomatoes.' },
  'Dill|Carrot': { rating: 'bad', reason: 'Dill can cross-pollinate with carrots.' },
  'Cucumber|Potato': { rating: 'bad', reason: 'Cucumbers and potatoes share blight risk.' },
  'Cabbage|Tomato': { rating: 'bad', reason: 'Cabbage and tomatoes compete for space and nutrients.' },
}

function getRule(a: string, b: string) {
  if (a === b) return { rating: 'neutral' as Rating, reason: 'Same crop — no pairing needed.' }
  const key = [a, b].sort().join('|')
  return RULES[key] ?? { rating: 'neutral' as Rating, reason: 'No notable interaction known.' }
}

export function CompanionPlantingMatrixTool() {
  const [settings, set] = useToolSettings('companion-planting-matrix', DEFAULTS)
  const [hovered, setHovered] = useState<{ a: string; b: string } | null>(null)

  const selected = useMemo(() => settings.crops, [settings.crops])

  const toggleCrop = useCallback(
    (crop: string) => {
      if (selected.includes(crop)) {
        set({ crops: selected.filter((c) => c !== crop) })
      } else if (selected.length >= 10) {
        toast.error('You can select up to 10 crops.')
      } else {
        set({ crops: [...selected, crop] })
      }
    },
    [selected, set]
  )

  const pairs = useMemo(() => {
    const out: { a: string; b: string; rating: Rating; reason: string }[] = []
    for (let i = 0; i < selected.length; i++) {
      for (let j = i + 1; j < selected.length; j++) {
        const [a, b] = [selected[i], selected[j]]
        const rule = getRule(a, b)
        out.push({ a, b, ...rule })
      }
    }
    return out
  }, [selected])

  const goodPairs = pairs.filter((p) => p.rating === 'good')
  const badPairs = pairs.filter((p) => p.rating === 'bad')

  const downloadPng = useCallback(() => {
    if (selected.length < 2) {
      toast.error('Select at least 2 crops first.')
      return
    }
    const cell = 72
    const pad = 48
    const size = selected.length * cell + pad * 2
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    ctx.font = '14px sans-serif'
    ctx.fillStyle = '#111111'
    for (let i = 0; i < selected.length; i++) {
      const label = selected[i]
      ctx.save()
      ctx.translate(pad + i * cell + cell / 2, pad - 12)
      ctx.rotate(-Math.PI / 4)
      ctx.fillText(label, 0, 0)
      ctx.restore()
      ctx.fillText(label, pad - 40, pad + i * cell + cell / 2 + 5)
    }
    for (let i = 0; i < selected.length; i++) {
      for (let j = 0; j < selected.length; j++) {
        if (i === j) continue
        const rule = getRule(selected[i], selected[j])
        const x = pad + j * cell
        const y = pad + i * cell
        ctx.fillStyle = rule.rating === 'good' ? '#dcfce7' : rule.rating === 'bad' ? '#fee2e2' : '#f3f4f6'
        ctx.fillRect(x, y, cell - 4, cell - 4)
        ctx.fillStyle = '#111111'
        ctx.font = '20px sans-serif'
        ctx.fillText(rule.rating === 'good' ? '✓' : rule.rating === 'bad' ? '✗' : '•', x + cell / 2 - 8, y + cell / 2 + 7)
      }
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'companion-planting-matrix.png')
    }, 'image/png')
  }, [selected])

  const summaryText = useMemo(() => {
    const lines = ['Companion Planting Summary']
    if (goodPairs.length) {
      lines.push('\nGood pairings:')
      goodPairs.forEach((p) => lines.push(`- ${p.a} + ${p.b}: ${p.reason}`))
    }
    if (badPairs.length) {
      lines.push('\nAvoid pairings:')
      badPairs.forEach((p) => lines.push(`- ${p.a} + ${p.b}: ${p.reason}`))
    }
    if (!goodPairs.length && !badPairs.length) lines.push('No notable pairings found.')
    return lines.join('\n')
  }, [goodPairs, badPairs])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All crop data and ratings are computed locally in this tab." />

      <div>
        <Label className="mb-2 block">Select crops (up to 10)</Label>
        <div className="flex flex-wrap gap-2">
          {CROPS.map((crop) => {
            const isSelected = selected.includes(crop)
            return (
              <button
                key={crop}
                type="button"
                onClick={() => toggleCrop(crop)}
                aria-pressed={isSelected}
                className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background hover:bg-accent'
                }`}
              >
                {crop}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {selected.length} selected — {selected.length < 2 ? 'pick at least 2 to see the matrix.' : 'matrix ready below.'}
        </p>
      </div>

      {selected.length >= 2 && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="border-collapse">
              <thead>
                <tr>
                  <th className="p-2 text-left text-sm" />
                  {selected.map((c) => (
                    <th key={c} className="p-2 text-center text-xs font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selected.map((rowCrop, i) => (
                  <tr key={rowCrop}>
                    <td className="p-2 text-xs font-medium">{rowCrop}</td>
                    {selected.map((colCrop, j) => {
                      if (i === j) return <td key={colCrop} className="p-1" />
                      const rule = getRule(rowCrop, colCrop)
                      const isHovered = hovered?.a === rowCrop && hovered?.b === colCrop
                      return (
                        <td key={colCrop} className="p-1">
                          <button
                            type="button"
                            className={`min-h-11 min-w-11 rounded-md border text-sm transition-colors ${
                              rule.rating === 'good'
                                ? 'border-green-200 bg-green-50 hover:bg-green-100'
                                : rule.rating === 'bad'
                                  ? 'border-red-200 bg-red-50 hover:bg-red-100'
                                  : 'border-border bg-background hover:bg-accent'
                            } ${isHovered ? 'ring-2 ring-primary' : ''}`}
                            onMouseEnter={() => setHovered({ a: rowCrop, b: colCrop })}
                            onMouseLeave={() => setHovered(null)}
                            aria-label={`${rowCrop} and ${colCrop}: ${rule.rating}`}
                          >
                            {rule.rating === 'good' ? '✓' : rule.rating === 'bad' ? '✗' : '•'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hovered && (
            <div className="rounded-md border border-border bg-background p-3 text-sm">
              <Badge variant={getRule(hovered.a, hovered.b).rating === 'good' ? 'default' : getRule(hovered.a, hovered.b).rating === 'bad' ? 'destructive' : 'secondary'} className="mb-1">
                {getRule(hovered.a, hovered.b).rating}
              </Badge>
              <p>
                <strong>{hovered.a}</strong> + <strong>{hovered.b}</strong>: {getRule(hovered.a, hovered.b).reason}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadPng} className="min-h-11">
              Download PNG
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(summaryText)}
            >
              Copy Summary
            </Button>
          </div>

          {(goodPairs.length > 0 || badPairs.length > 0) && (
            <div className="space-y-3">
              {goodPairs.length > 0 && (
                <div>
                  <h3 className="mb-1 text-sm font-semibold">Recommended pairings</h3>
                  <ul className="space-y-1 text-sm">
                    {goodPairs.map((p) => (
                      <li key={`${p.a}-${p.b}`} className="flex items-start gap-2">
                        <span className="text-green-600">✓</span>
                        <span><strong>{p.a}</strong> + <strong>{p.b}</strong> — {p.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {badPairs.length > 0 && (
                <div>
                  <h3 className="mb-1 text-sm font-semibold">Avoid these pairings</h3>
                  <ul className="space-y-1 text-sm">
                    {badPairs.map((p) => (
                      <li key={`${p.a}-${p.b}`} className="flex items-start gap-2">
                        <span className="text-red-600">✗</span>
                        <span><strong>{p.a}</strong> + <strong>{p.b}</strong> — {p.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
