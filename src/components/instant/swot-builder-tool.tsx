'use client'

// SWOT Builder — build a four-quadrant SWOT grid and export it as a PNG
// image or as Markdown. Everything is local: Canvas rendering and Blob
// downloads, so nothing ever leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  strengths: 'Fast team, strong brand, low costs, loyal customers',
  weaknesses: 'Small budget, limited reach, slow support, no mobile app',
  opportunities: 'New markets, partnerships, automation, rising demand',
  threats: 'Competitors, price pressure, changing rules, supply issues',
}

const QUADS = [
  { key: 'strengths', title: 'Strengths', color: '#16a34a', bg: '#f0fdf4' },
  { key: 'weaknesses', title: 'Weaknesses', color: '#dc2626', bg: '#fef2f2' },
  { key: 'opportunities', title: 'Opportunities', color: '#2563eb', bg: '#eff6ff' },
  { key: 'threats', title: 'Threats', color: '#d97706', bg: '#fffbeb' },
] as const

export function SwotBuilderTool() {
  const [settings, set] = useToolSettings('swot-builder', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const setQuad = useCallback((key: string, value: string) => {
    set({ [key]: value })
  }, [set])

  const exportImage = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) { toast.error('Canvas is not available here.'); return }

    const W = 1200
    const H = 800
    canvas.width = W
    canvas.height = H
    const pad = 40
    const gap = 16
    const qw = (W - pad * 2 - gap) / 2
    const qh = (H - pad * 2 - gap) / 2

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = '#111827'
    ctx.font = 'bold 52px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SWOT Analysis', W / 2, pad + 44)

    QUADS.forEach((q, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x = pad + col * (qw + gap)
      const y = pad + 70 + row * (qh + gap)

      ctx.fillStyle = q.bg
      ctx.fillRect(x, y, qw, qh)
      ctx.strokeStyle = q.color
      ctx.lineWidth = 3
      ctx.strokeRect(x, y, qw, qh)

      ctx.fillStyle = q.color
      ctx.font = 'bold 28px system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(q.title, x + 20, y + 40)

      ctx.fillStyle = '#1f2937'
      ctx.font = '20px system-ui, sans-serif'
      const lines = (settings[q.key] || '').split('\n').flatMap(line => {
        const words = line.split(' ')
        const out: string[] = []
        let cur = ''
        for (const w of words) {
          if (ctx.measureText(cur + ' ' + w).width > qw - 40) {
            out.push(cur)
            cur = w
          } else {
            cur = cur ? cur + ' ' + w : w
          }
        }
        if (cur) out.push(cur)
        return out
      })
      let ty = y + 76
      for (const line of lines.slice(0, 12)) {
        ctx.fillText('• ' + line, x + 20, ty)
        ty += 28
      }
    })

    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'swot-grid.png')
      } else {
        toast.error('Could not generate the image.')
      }
    }, 'image/png')
  }, [settings])

  const markdown = useCallback(() => {
    const lines = [
      '# SWOT Analysis',
      '',
      '## Strengths',
      ...(settings.strengths || '').split('\n').map(l => `- ${l}`),
      '',
      '## Weaknesses',
      ...(settings.weaknesses || '').split('\n').map(l => `- ${l}`),
      '',
      '## Opportunities',
      ...(settings.opportunities || '').split('\n').map(l => `- ${l}`),
      '',
      '## Threats',
      ...(settings.threats || '').split('\n').map(l => `- ${l}`),
      '',
    ]
    return lines.join('\n')
  }, [settings])

  const exportMarkdown = useCallback(() => {
    const md = markdown()
    downloadBlob(new Blob([md], { type: 'text/markdown' }), 'swot-analysis.md')
  }, [markdown])

  const copyMarkdown = useCallback(() => {
    copyWithFeedback(markdown())
  }, [markdown])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {QUADS.map((q) => (
          <div key={q.key} className="rounded-lg border p-3" style={{ borderColor: q.color }}>
            <Label htmlFor={`swot-${q.key}`} className="mb-1 block font-semibold" style={{ color: q.color }}>
              {q.title}
            </Label>
            <Textarea
              id={`swot-${q.key}`}
              value={settings[q.key]}
              onChange={(e) => setQuad(q.key, e.target.value)}
              rows={4}
              className="min-h-11 w-full resize-y bg-background"
            />
          </div>
        ))}
      </div>

      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={exportImage} className="min-h-11">
          Export image
        </Button>
        <Button onClick={exportMarkdown} variant="outline" className="min-h-11">
          Download Markdown
        </Button>
        <Button onClick={copyMarkdown} variant="outline" className="min-h-11">
          Copy Markdown
        </Button>
        <TwoStepClear
          question="Clear all SWOT entries?"
          onErase={() => set({ strengths: '', weaknesses: '', opportunities: '', threats: '' })}
        />
      </div>
    </div>
  )
}
