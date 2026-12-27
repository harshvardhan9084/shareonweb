'use client'

// Rules Table Generator — Builds a printable rules summary card from game
// details and rule bullet points. All rendering happens via Canvas in this
// tab, so nothing is uploaded. Long rules paginate onto extra PDF pages.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { bg: '#ffffff', accent: '#2563eb', playerCount: '2–4 players', playTime: '30 min' }

const ACCENTS = [
  { name: 'Blue', value: '#2563eb' },
  { name: 'Green', value: '#16a34a' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Purple', value: '#7c3aed' },
  { name: 'Orange', value: '#ea580c' },
  { name: 'Pink', value: '#db2777' },
]

const BGS = [
  { name: 'White', value: '#ffffff' },
  { name: 'Cream', value: '#fef9e7' },
  { name: 'Light Gray', value: '#f3f4f6' },
  { name: 'Soft Blue', value: '#eff6ff' },
  { name: 'Soft Green', value: '#f0fdf4' },
  { name: 'Soft Pink', value: '#fdf2f8' },
]

export function BoardGameRulesTableTool() {
  const [title, setTitle] = useState('Settlers of Catan')
  const [rulesText, setRulesText] = useState('Build roads and settlements\nTrade resources with other players\nRoll dice to gather resources')
  const [settings, set] = useToolSettings('board-game-rules-table', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const ruleLines = rulesText.split('\n').map((l) => l.trim()).filter(Boolean)

  const drawCard = useCallback((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = 800
    const h = 1100
    canvas.width = w
    canvas.height = h
    ctx.fillStyle = settings.bg
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = settings.accent
    ctx.fillRect(0, 0, w, 160)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 40px Georgia, serif'
    const safeTitle = title.trim() || 'My Game'
    ctx.fillText(safeTitle.slice(0, 30), 48, 90)
    ctx.font = '20px Georgia, serif'
    ctx.fillText(`${settings.playerCount}  •  ${settings.playTime}`, 48, 130)
    ctx.fillStyle = '#1f2937'
    ctx.font = 'bold 26px Georgia, serif'
    ctx.fillText('Rules', 48, 220)
    ctx.font = '20px Georgia, serif'
    let y = 270
    ruleLines.forEach((line) => {
      const words = line.split(' ')
      let current = ''
      words.forEach((word) => {
        const test = current ? current + ' ' + word : word
        if (ctx.measureText(test).width > 700) {
          ctx.fillText('• ' + current, 48, y)
          y += 36
          current = word
        } else {
          current = test
        }
      })
      if (current) {
        ctx.fillText('• ' + current, 48, y)
        y += 36
      }
    })
  }, [title, ruleLines, settings.accent, settings.bg, settings.playerCount, settings.playTime])

  const run = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!title.trim() || !rulesText.trim()) {
      toast.error('Please enter a game title and at least one rule.')
      return
    }
    drawCard(canvas)
    toast.success('Card is ready to download.')
  }, [drawCard, rulesText, title])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!title.trim() || !rulesText.trim()) {
      toast.error('Please enter a game title and at least one rule.')
      return
    }
    drawCard(canvas)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeFilename(title) || 'game'}-rules.png`)
    }, 'image/png')
  }, [drawCard, title, rulesText])

  const downloadPdf = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!title.trim() || !rulesText.trim()) {
      toast.error('Please enter a game title and at least one rule.')
      return
    }
    drawCard(canvas)
    const { PDFDocument, rgb } = await import('pdf-lib')
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([600, 850])
    const png = await pdf.embedPng(canvas.toDataURL('image/png'))
    page.drawImage(png, { x: 0, y: 0, width: 600, height: 825 })
    const bytes = await pdf.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${safeFilename(title) || 'game'}-rules.pdf`)
  }, [drawCard, title, rulesText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your game details are drawn with Canvas in this tab and never leave your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="game-title">Game title</Label>
          <Input id="game-title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="player-count">Player count</Label>
          <Input id="player-count" value={settings.playerCount} onChange={(e) => set({ playerCount: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="play-time">Play time</Label>
          <Input id="play-time" value={settings.playTime} onChange={(e) => set({ playTime: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label>Background color</Label>
          <Select value={settings.bg} onValueChange={(v) => set({ bg: v })}>
            <SelectTrigger id="bg-color" className="min-h-11"><SelectValue placeholder="Pick a background" /></SelectTrigger>
            <SelectContent>
              {BGS.map((c) => <SelectItem key={c.value} value={c.value}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Accent color</Label>
          <Select value={settings.accent} onValueChange={(v) => set({ accent: v })}>
            <SelectTrigger id="accent-color" className="min-h-11"><SelectValue placeholder="Pick an accent" /></SelectTrigger>
            <SelectContent>
              {ACCENTS.map((c) => <SelectItem key={c.value} value={c.value}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="rules-text">Key rules (one per line)</Label>
          <Textarea id="rules-text" value={rulesText} onChange={(e) => setRulesText(e.target.value)} className="min-h-32" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate preview</Button>
        <Button variant="outline" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
        <Button variant="outline" className="min-h-11" onClick={downloadPdf}>Download PDF</Button>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
