'use client'

// Chore Wheel Randomizer — builds a fair weekly chore rotation for roommates.
// Everything runs on-device: names, chores, and the schedule never leave this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Shuffle, Download, Copy } from 'lucide-react'

const DEFAULTS = { roommates: 'Alex, Sam', chores: 'Dishes, Trash, Vacuuming', weeks: '1' }

const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

export function ChoreWheelRandomizerTool() {
  const [settings, set] = useToolSettings('chore-wheel-randomizer', DEFAULTS)
  const [lastWeek, setLastWeek] = useState<string[]>([])
  const [rotation, setRotation] = useState<{ roommate: string; chore: string }[]>([])

  const roommateList = useMemo(() => settings.roommates.split(',').map((s) => s.trim()).filter(Boolean), [settings.roommates])
  const choreList = useMemo(() => settings.chores.split(',').map((s) => s.trim()).filter(Boolean), [settings.chores])

  const generate = useCallback(() => {
    if (roommateList.length < 2) {
      toast.error('Add at least two roommate names.')
      return
    }
    if (choreList.length === 0) {
      toast.error('Add at least one chore.')
      return
    }

    let pool = [...choreList]
    const weeks = Math.min(Math.max(parseInt(settings.weeks, 10) || 1, 1), 52)
    const assigned: { roommate: string; chore: string }[] = []
    const prevKey = lastWeek.join('|')
    let attempts = 0

    while (attempts < 100) {
      assigned.length = 0
      pool = [...choreList]
      for (let w = 0; w < weeks; w++) {
        for (let i = 0; i < roommateList.length; i++) {
          if (pool.length === 0) pool = [...choreList]
          const idx = Math.floor(Math.random() * pool.length)
          const chore = pool.splice(idx, 1)[0]
          assigned.push({ roommate: roommateList[i], chore })
        }
      }
      const key = assigned.map((a) => `${a.roommate}:${a.chore}`).join('|')
      if (key !== prevKey) break
      attempts++
    }

    setLastWeek(assigned.map((a) => `${a.roommate}:${a.chore}`))
    setRotation(assigned)
    toast.success('Rotation generated!')
  }, [roommateList, choreList, settings.weeks, lastWeek])

  const shuffle = useCallback(() => {
    if (rotation.length === 0) {
      generate()
      return
    }
    const shuffled = [...rotation].sort(() => Math.random() - 0.5)
    setRotation(shuffled)
    setLastWeek(shuffled.map((a) => `${a.roommate}:${a.chore}`))
  }, [rotation, generate])

  const downloadPNG = useCallback(() => {
    if (rotation.length === 0) {
      toast.error('Generate a rotation first.')
      return
    }
    const canvas = document.createElement('canvas')
    const size = 600
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const center = size / 2
    const radius = size / 2 - 20
    const slice = (2 * Math.PI) / rotation.length

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)

    rotation.forEach((item, i) => {
      const start = i * slice - Math.PI / 2
      const end = start + slice
      ctx.beginPath()
      ctx.moveTo(center, center)
      ctx.arc(center, center, radius, start, end)
      ctx.closePath()
      ctx.fillStyle = COLORS[i % COLORS.length]
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.stroke()
    })

    rotation.forEach((item, i) => {
      const angle = i * slice - Math.PI / 2 + slice / 2
      const textRadius = radius * 0.65
      const x = center + Math.cos(angle) * textRadius
      const y = center + Math.sin(angle) * textRadius
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(item.roommate, x, y - 8)
      ctx.font = '12px sans-serif'
      ctx.fillText(item.chore, x, y + 10)
    })

    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'chore-wheel.png')
    }, 'image/png')
  }, [rotation])

  const copyText = useCallback(() => {
    if (rotation.length === 0) {
      toast.error('Generate a rotation first.')
      return
    }
    const text = rotation.map((r, i) => `${i + 1}. ${r.roommate} → ${r.chore}`).join('\n')
    copyWithFeedback(text)
  }, [rotation])

  const textBlob = useMemo(() => {
    if (rotation.length === 0) return null
    const text = rotation.map((r, i) => `${i + 1}. ${r.roommate} → ${r.chore}`).join('\n')
    return new Blob([text], { type: 'text/plain' })
  }, [rotation])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Names, chores, and the schedule never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="roommates">Roommate names (comma-separated)</Label>
          <Input
            id="roommates"
            value={settings.roommates}
            onChange={(e) => set({ roommates: e.target.value })}
            placeholder="Alex, Sam, Jordan"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="chores">Chores (comma-separated)</Label>
          <Input
            id="chores"
            value={settings.chores}
            onChange={(e) => set({ chores: e.target.value })}
            placeholder="Dishes, Trash, Vacuuming"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="weeks">Number of weeks</Label>
        <Select value={settings.weeks} onValueChange={(v) => set({ weeks: v })}>
          <SelectTrigger id="weeks" className="min-h-11 w-full sm:w-32">
            <span>{settings.weeks}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 week</SelectItem>
            <SelectItem value="2">2 weeks</SelectItem>
            <SelectItem value="4">4 weeks</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate Rotation</Button>
        <Button onClick={shuffle} variant="outline" className="min-h-11">
          <Shuffle className="h-4 w-4" /> Shuffle
        </Button>
        <Button onClick={downloadPNG} variant="outline" className="min-h-11" disabled={rotation.length === 0}>
          <Download className="h-4 w-4" /> PNG
        </Button>
        <Button onClick={copyText} variant="outline" className="min-h-11" disabled={rotation.length === 0}>
          <Copy className="h-4 w-4" /> Copy
        </Button>
        {textBlob && (
          <DownloadAllButton files={[{ name: 'chore-rotation.txt', blob: textBlob }]} archiveName="chore-rotation.zip" />
        )}
      </div>

      {rotation.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <h3 className="mb-3 font-medium">Wheel</h3>
            <div className="aspect-square w-full max-w-xs">
              <svg viewBox="0 0 200 200" className="h-full w-full">
                {rotation.map((item, i) => {
                  const slice = 360 / rotation.length
                  const start = i * slice - 90
                  const end = start + slice
                  const mid = ((start + end) / 2) * (Math.PI / 180)
                  const x = 100 + Math.cos(mid) * 55
                  const y = 100 + Math.sin(mid) * 55
                  return (
                    <g key={i}>
                      <path
                        d={`M100,100 L${100 + Math.cos((start * Math.PI) / 180) * 90},${100 + Math.sin((start * Math.PI) / 180) * 90} A90,90 0 0,1 ${100 + Math.cos((end * Math.PI) / 180) * 90},${100 + Math.sin((end * Math.PI) / 180) * 90} Z`}
                        fill={COLORS[i % COLORS.length]}
                        stroke="white"
                        strokeWidth="1"
                      />
                      <text x={x} y={y - 5} textAnchor="middle" fontSize="7" fill="white" fontWeight="bold">
                        {item.roommate}
                      </text>
                      <text x={x} y={y + 6} textAnchor="middle" fontSize="6" fill="white">
                        {item.chore}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <h3 className="mb-3 font-medium">Schedule</h3>
            <ul className="space-y-2">
              {rotation.map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="font-medium">{item.roommate}</span>
                  <span className="text-muted-foreground">→</span>
                  <span>{item.chore}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
