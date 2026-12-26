'use client'

// SWOT Builder — build a four-quadrant SWOT grid and export it as
// a PNG image or markdown, all on-device with the Canvas API and
// plain browser APIs. No data ever leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SwotBuilderTool() {
  const [settings, setSettings] = useToolSettings('swot-builder', {
    strengths: 'Fast delivery\nStrong customer support',
    weaknesses: 'Small team\nLimited budget',
    opportunities: 'Growing market\nNew partnerships',
    threats: 'Competitors\nRising costs',
  })

  const [strengths, setStrengths] = useState(settings.strengths)
  const [weaknesses, setWeaknesses] = useState(settings.weaknesses)
  const [opportunities, setOpportunities] = useState(settings.opportunities)
  const [threats, setThreats] = useState(settings.threats)

  const update = useCallback((key: string, value: string) => {
    const next = { ...settings, [key]: value }
    settings.onChange(next)
    if (key === 'strengths') setStrengths(value)
    if (key === 'weaknesses') setWeaknesses(value)
    if (key === 'opportunities') setOpportunities(value)
    if (key === 'threats') setThreats(value)
  }, [settings])

  const gridData = useCallback(() => {
    const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)
    return {
      S: lines(strengths) || ['—'],
      W: lines(weaknesses) || ['—'],
      O: lines(opportunities) || ['—'],
      T: lines(threats) || ['—'],
    }
  }, [strengths, weaknesses, opportunities, threats])

  const toMarkdown = useCallback(() => {
    const d = gridData()
    return `# SWOT Analysis\n\n| Strengths | Weaknesses |\n| --- | --- |\n| ${d.S.join('<br>')} | ${d.W.join('<br>')} |\n\n| Opportunities | Threats |\n| --- | --- |\n| ${d.O.join('<br>')} | ${d.T.join('<br>')} |`
  }, [gridData])

  const downloadImage = useCallback(() => {
    const d = gridData()
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 800
    const ctx = canvas.getContext('2d')
    if (!ctx) { toast.error('Canvas not supported here.'); return }

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2)

    const quadrants = [
      { x: 0, y: 0, title: 'Strengths', color: '#16a34a', items: d.S },
      { x: 600, y: 0, title: 'Weaknesses', color: '#dc2626', items: d.W },
      { x: 0, y: 400, title: 'Opportunities', color: '#2563eb', items: d.O },
      { x: 600, y: 400, title: 'Threats', color: '#d97706', items: d.T },
    ]

    quadrants.forEach((q) => {
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 2
      ctx.strokeRect(q.x + 1, q.y + 1, 598, 398)
      ctx.fillStyle = q.color
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText(q.title, q.x + 20, q.y + 40)
      ctx.strokeStyle = '#e2e8f0'
      ctx.beginPath()
      ctx.moveTo(q.x + 20, q.y + 52)
      ctx.lineTo(q.x + 580, q.y + 52)
      ctx.stroke()
      ctx.fillStyle = '#1e293b'
      ctx.font = '20px sans-serif'
      let y = q.y + 90
      q.items.forEach((item) => {
        ctx.fillText(item, q.x + 20, y)
        y += 32
      })
    })

    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('swot-analysis.png'))
      else toast.error('Could not create image.')
    }, 'image/png')
  }, [gridData])

  const copyMarkdown = useCallback(() => {
    copyWithFeedback(toMarkdown())
  }, [toMarkdown])

  const clearAll = useCallback(() => {
    update('strengths', '')
    update('weaknesses', '')
    update('opportunities', '')
    update('threats', '')
    toast.success('Grid cleared.')
  }, [update])

  const renderQuadrant = useCallback((label: string, value: string, key: string, placeholder: string) => (
    <div className="space-y-2">
      <Label htmlFor={`swot-${key}`} className="text-sm font-semibold">{label}</Label>
      <Textarea
        id={`swot-${key}`}
        value={value}
        onChange={(e) => update(key, e.target.value)}
        placeholder={placeholder}
        className="min-h-32 resize-y"
      />
    </div>
  ), [update])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        {renderQuadrant('Strengths', strengths, 'strengths', 'e.g. Fast delivery…')}
        {renderQuadrant('Weaknesses', weaknesses, 'weaknesses', 'e.g. Small team…')}
        {renderQuadrant('Opportunities', opportunities, 'opportunities', 'e.g. Growing market…')}
        {renderQuadrant('Threats', threats, 'threats', 'e.g. Competitors…')}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadImage} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download Image
        </Button>
        <Button variant="outline" onClick={copyMarkdown} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy Markdown
        </Button>
        <TwoStepClear onClear={clearAll} className="min-h-11" />
      </div>

      <div className="rounded-lg border p-4">
        <h3 className="mb-2 text-sm font-semibold">Live Preview</h3>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
          {[
            { title: 'Strengths', color: 'text-green-600', items: gridData().S },
            { title: 'Weaknesses', color: 'text-red-600', items: gridData().W },
            { title: 'Opportunities', color: 'text-blue-600', items: gridData().O },
            { title: 'Threats', color: 'text-amber-600', items: gridData().T },
          ].map((q) => (
            <div key={q.title} className="bg-background p-3">
              <p className={`text-xs font-bold uppercase ${q.color}`}>{q.title}</p>
              <ul className="mt-1 list-disc pl-4 text-sm">
                {q.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
