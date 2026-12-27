'use client'

// Round Tracker Card — renders a printable scorecard PNG from round number,
// player names and scores. All drawing happens on a canvas in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { round: '1', currentPlayer: 'Player 1', scores: 'Player 1: 10\nPlayer 2: 8\nPlayer 3: 5' }

const PLAYERS = Array.from({ length: 8 }, (_, i) => `Player ${i + 1}`)

interface PlayerScore {
  name: string
  score: number
}

function parseScores(text: string): PlayerScore[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const idx = line.lastIndexOf(':')
    if (idx === -1) return { name: line, score: 0 }
    const name = line.slice(0, idx).trim()
    const score = Number(line.slice(idx + 1).trim())
    return { name, score: Number.isNaN(score) ? 0 : score }
  })
}

export function BoardGameRoundTrackerTool() {
  const [settings, set] = useToolSettings('board-game-round-tracker', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const renderCard = useCallback((): string | null => {
    const players = parseScores(settings.scores)
    const roundNum = Number(settings.round)
    if (players.length === 0) {
      toast.error('Add at least one player and score.')
      return null
    }
    if (players.length > 8) {
      toast.error('Maximum 8 players supported.')
      return null
    }
    if (!Number.isFinite(roundNum) || roundNum < 1 || roundNum > 999) {
      toast.error('Enter a valid round number (1-999).')
      return null
    }
    if (!players.some((p) => p.name === settings.currentPlayer)) {
      toast.error('Current player must be one of the listed players.')
      return null
    }

    const maxScore = Math.max(...players.map((p) => p.score))
    const leaders = players.filter((p) => p.score === maxScore)
    const currentIdx = players.findIndex((p) => p.name === settings.currentPlayer)

    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 720
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Background
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 1200, 720)

    // Header band
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 1200, 140)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 52px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(`Round ${roundNum}`, 600, 80)
    ctx.font = '28px system-ui'
    ctx.fillStyle = '#cbd5e1'
    ctx.fillText(`Current turn: ${settings.currentPlayer}`, 600, 120)

    // Table header
    const startY = 200
    const rowH = 64
    const colW = 240
    const leftX = 120
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(leftX, startY, colW * 4, 56)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 26px system-ui'
    ctx.textAlign = 'left'
    ctx.fillText('Player', leftX + 24, startY + 38)
    ctx.fillText('Score', leftX + colW + 24, startY + 38)
    ctx.fillText('Leader', leftX + colW * 2 + 24, startY + 38)
    ctx.fillText('Turn', leftX + colW * 3 + 24, startY + 38)

    // Rows
    players.forEach((p, i) => {
      const y = startY + 56 + i * rowH
      const isLeader = leaders.some((l) => l.name === p.name)
      const isCurrent = p.name === settings.currentPlayer

      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f1f5f9'
      ctx.fillRect(leftX, y, colW * 4, rowH)
      ctx.strokeStyle = '#cbd5e1'
      ctx.strokeRect(leftX, y, colW * 4, rowH)

      ctx.fillStyle = '#1e293b'
      ctx.font = '24px system-ui'
      ctx.textAlign = 'left'
      ctx.fillText(p.name, leftX + 24, y + 40)
      ctx.fillText(String(p.score), leftX + colW + 24, y + 40)

      if (isLeader) {
        ctx.fillStyle = '#f59e0b'
        ctx.beginPath()
        ctx.arc(leftX + colW * 2 + 60, y + 32, 14, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 20px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('★', leftX + colW * 2 + 60, y + 39)
      } else {
        ctx.fillStyle = '#94a3b8'
        ctx.font = '22px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('—', leftX + colW * 2 + 60, y + 40)
      }

      if (isCurrent) {
        ctx.fillStyle = '#3b82f6'
        ctx.font = 'bold 26px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('→', leftX + colW * 3 + 60, y + 40)
      } else {
        ctx.fillStyle = '#94a3b8'
        ctx.font = '22px system-ui'
        ctx.fillText('•', leftX + colW * 3 + 60, y + 40)
      }
    })

    // Turn order arrows at bottom
    const arrowY = startY + 56 + players.length * rowH + 40
    ctx.fillStyle = '#475569'
    ctx.font = '22px system-ui'
    ctx.textAlign = 'left'
    ctx.fillText('Turn order:', leftX, arrowY + 30)
    const arrowStartX = leftX + 180
    const arrowStep = 90
    players.forEach((p, i) => {
      const x = arrowStartX + i * arrowStep
      ctx.fillStyle = p.name === settings.currentPlayer ? '#3b82f6' : '#64748b'
      ctx.font = '20px system-ui'
      ctx.fillText(p.name.slice(0, 8), x, arrowY + 20)
      if (i < players.length - 1) {
        ctx.strokeStyle = '#94a3b8'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x + 80, arrowY + 12)
        ctx.lineTo(x + 92, arrowY + 12)
        ctx.lineTo(x + 88, arrowY + 8)
        ctx.moveTo(x + 92, arrowY + 12)
        ctx.lineTo(x + 88, arrowY + 16)
        ctx.stroke()
      }
    })

    // Footer
    ctx.fillStyle = '#94a3b8'
    ctx.font = '18px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('Generated on this device', 600, 700)

    return canvas.toDataURL('image/png')
  }, [settings])

  const generate = useCallback(() => {
    const url = renderCard()
    if (url) setPreviewUrl(url)
  }, [renderCard])

  const download = useCallback(() => {
    const url = renderCard()
    if (!url) return
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `round-${settings.round}-scorecard.png`)
      }, 'image/png')
    }
    img.src = url
  }, [renderCard, settings.round])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This scorecard is drawn entirely in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="round">Round number</Label>
            <Input
              id="round"
              type="number"
              min={1}
              max={999}
              value={settings.round}
              onChange={(e) => set({ round: e.target.value })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currentPlayer">Current player</Label>
            <Select value={settings.currentPlayer} onValueChange={(v: string) => set({ currentPlayer: v })}>
              <SelectTrigger id="currentPlayer" className="min-h-11">
                <span>{settings.currentPlayer}</span>
              </SelectTrigger>
              <SelectContent>
                {PLAYERS.map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="scores">Scores (one per line, Name: score)</Label>
            <textarea
              id="scores"
              value={settings.scores}
              onChange={(e) => set({ scores: e.target.value })}
              rows={6}
              className="min-h-32 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={generate} className="min-h-11">Generate</Button>
            <Button onClick={download} variant="outline" className="min-h-11">Download PNG</Button>
          </div>
        </div>

        <div className="space-y-4">
          <Label>Preview</Label>
          {previewUrl ? (
            <img src={previewUrl} alt="Scorecard preview" className="w-full rounded-md border border-border" />
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
              Set your scores and press Generate.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
