'use client'

// Fader Automation Drawer — plot spline-interpolated fader automation curves
// from timestamp-volume pairs, edit control points, and export JSON/CSV/SVG.
// All math and rendering happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { exportFormat: 'json' }

function parsePoints(text: string): { t: number; v: number }[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const points: { t: number; v: number }[] = []
  for (const line of lines) {
    const parts = line.split(/[,\t]/).map(p => p.trim()).filter(Boolean)
    if (parts.length < 2) continue
    const t = Number(parts[0])
    const v = Number(parts[1])
    if (Number.isFinite(t) && Number.isFinite(v) && t >= 0) {
      points.push({ t, v: Math.max(0, Math.min(100, v)) })
    }
  }
  return points.sort((a, b) => a.t - b.t)
}

function monotoneCubicInterpolation(points: { t: number; v: number }[], x: number): number {
  if (points.length === 0) return 0
  if (points.length === 1) return points[0].v
  if (x <= points[0].t) return points[0].v
  const last = points[points.length - 1]
  if (x >= last.t) return last.v
  let i = 0
  while (i < points.length - 2 && points[i + 1].t < x) i++
  const p0 = points[i]
  const p1 = points[i + 1]
  const h = p1.t - p0.t
  if (h <= 0) return p0.v
  const t = (x - p0.t) / h
  const m0 = i === 0 ? (p1.v - p0.v) / h : (p1.v - points[i - 1].v) / (p1.t - points[i - 1].t)
  const m1 = i >= points.length - 2 ? (p1.v - p0.v) / h : (points[i + 2].v - p0.v) / (points[i + 2].t - p0.t)
  const a = m0 + m1 - 2 * ((p1.v - p0.v) / h)
  const b = 3 * ((p1.v - p0.v) / h) - 2 * m0 - m1
  return p0.v + (m0 + (b + a * t) * t) * t * h
}

export function AudioFaderAutomationDrawerTool() {
  const [input, setInput] = useState('0,0\n5,80\n10,50\n15,100')
  const [points, setPoints] = useState<{ t: number; v: number }[]>(parsePoints('0,0\n5,80\n10,50\n15,100'))
  const [settings, set] = useToolSettings('audio-fader-automation-drawer', DEFAULTS)
  const [svg, setSvg] = useState('')

  const interpolated = useMemo(() => {
    if (points.length < 2) return []
    const maxT = points[points.length - 1].t
    const out: { t: number; v: number }[] = []
    for (let t = 0; t <= maxT; t += 1) {
      out.push({ t, v: Math.round(monotoneCubicInterpolation(points, t)) })
    }
    return out
  }, [points])

  const generateSvg = useCallback(() => {
    if (points.length < 2) return ''
    const W = 600, H = 200, pad = 20
    const maxT = points[points.length - 1].t
    const scaleX = (t: number) => pad + (t / maxT) * (W - 2 * pad)
    const scaleY = (v: number) => H - pad - (v / 100) * (H - 2 * pad)
    const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${scaleX(p.t).toFixed(1)},${scaleY(p.v).toFixed(1)}`).join(' ')
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="white"/><path d="${path}" fill="none" stroke="#2563eb" stroke-width="2"/><g fill="#dc2626">${points.map(p => `<circle cx="${scaleX(p.t).toFixed(1)}" cy="${scaleY(p.v).toFixed(1)}" r="4"/>`).join('')}</g></svg>`
  }, [points])

  const handleInputChange = useCallback((text: string) => {
    setInput(text)
    const parsed = parsePoints(text)
    setPoints(parsed)
    if (parsed.length < 2) {
      toast.error('Need at least two points to draw a curve.')
    }
  }, [])

  const updatePoint = useCallback((index: number, field: 't' | 'v', value: string) => {
    const num = Number(value)
    if (!Number.isFinite(num) || (field === 't' && num < 0)) return
    setPoints(prev => {
      const next = [...prev]
      if (field === 't') next[index] = { ...next[index], t: num }
      else next[index] = { ...next[index], v: Math.max(0, Math.min(100, num)) }
      return next.sort((a, b) => a.t - b.t)
    })
  }, [])

  const handleExport = useCallback(() => {
    if (points.length < 2) {
      toast.error('Need at least two points to export.')
      return
    }
    if (settings.exportFormat === 'svg') {
      const s = generateSvg()
      setSvg(s)
      copyWithFeedback(s)
      return
    }
    if (settings.exportFormat === 'json') {
      const json = JSON.stringify(interpolated, null, 2)
      downloadBlob(new Blob([json], { type: 'application/json' }), safeFilename('fader-automation.json'))
    } else {
      const csv = 'time,level\n' + interpolated.map(p => `${p.t},${p.v}`).join('\n')
      downloadBlob(new Blob([csv], { type: 'text/csv' }), safeFilename('fader-automation.csv'))
    }
    toast.success('Exported.')
  }, [points, interpolated, settings.exportFormat, generateSvg])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your curve data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="points-input">Timestamp, level pairs (one per line)</Label>
        <Textarea
          id="points-input"
          value={input}
          onChange={e => handleInputChange(e.target.value)}
          placeholder="0,0\n5,80\n10,50\n15,100"
          rows={5}
          className="min-h-11 font-mono"
        />
        <p className="text-sm text-muted-foreground">Format: seconds, level (0-100). At least two points needed.</p>
      </div>

      {points.length >= 2 && (
        <div className="space-y-2">
          <Label>Control points (edit)</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {points.map((p, i) => (
              <div key={i} className="flex items-center gap-1">
                <Input
                  type="number"
                  value={p.t}
                  onChange={e => updatePoint(i, 't', e.target.value)}
                  aria-label={`Point ${i + 1} time`}
                  className="min-h-11 w-20"
                />
                <Input
                  type="number"
                  value={p.v}
                  onChange={e => updatePoint(i, 'v', e.target.value)}
                  aria-label={`Point ${i + 1} level`}
                  className="min-h-11 w-20"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {points.length >= 2 && (
        <div className="rounded-md border p-3">
          <Label>Preview (1-second intervals)</Label>
          <div className="mt-2 max-h-40 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left">Time (s)</th>
                  <th className="text-left">Level</th>
                </tr>
              </thead>
              <tbody>
                {interpolated.map((p, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td>{p.t}</td>
                    <td>{p.v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="format-select">Export format</Label>
          <Select value={settings.exportFormat} onValueChange={v => set({ exportFormat: v })}>
            <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="svg">SVG</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleExport} className="min-h-11 w-full sm:w-auto">
          {settings.exportFormat === 'svg' ? 'Copy SVG' : 'Download'}
        </Button>
      </div>

      {svg && (
        <div className="space-y-2">
          <Label>SVG preview</Label>
          <div className="overflow-x-auto rounded-md border p-2" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
      )}
    </div>
  )
}
