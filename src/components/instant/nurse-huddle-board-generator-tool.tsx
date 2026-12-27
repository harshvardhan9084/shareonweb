'use client'

// Huddle Board Generator — builds a one-screen nursing unit huddle board
// graphic from structured inputs. Renders to Canvas and exports as PNG.
// All processing happens in this tab via the Canvas API — no uploads.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  date: '',
  shift: 'Day',
  census: '0',
  staff: '',
  acuity1: '0',
  acuity2: '0',
  acuity3: '0',
  acuity4: '0',
  priorities: ''
}

const BOARD_WIDTH = 1280
const BOARD_HEIGHT = 720

export function NurseHuddleBoardGeneratorTool() {
  const [settings, set] = useToolSettings('nurse-huddle-board-generator', DEFAULTS)
  const [staffList, setStaffList] = useState<string[]>([])
  const [staffInput, setStaffInput] = useState('')

  const addStaff = useCallback(() => {
    const name = staffInput.trim()
    if (!name) { toast.error('Enter a staff name first.'); return }
    setStaffList((prev) => [...prev, name])
    setStaffInput('')
  }, [staffInput])

  const removeStaff = useCallback((index: number) => {
    setStaffList((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const acuity = useMemo(() => ({
    1: Math.max(0, parseInt(settings.acuity1) || 0),
    2: Math.max(0, parseInt(settings.acuity2) || 0),
    3: Math.max(0, parseInt(settings.acuity3) || 0),
    4: Math.max(0, parseInt(settings.acuity4) || 0)
  }), [settings.acuity1, settings.acuity2, settings.acuity3, settings.acuity4])

  const censusNum = useMemo(() => Math.max(0, parseInt(settings.census) || 0), [settings.census])

  const priorities = useMemo(() => settings.priorities.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 3), [settings.priorities])

  const boardText = useMemo(() => {
    const lines = [
      `HUDDLE BOARD — ${settings.date || 'No date'} | ${settings.shift} SHIFT`,
      `Census: ${censusNum}`,
      `Staff: ${staffList.length ? staffList.join(', ') : 'None listed'}`,
      `Acuity — L1: ${acuity[1]} | L2: ${acuity[2]} | L3: ${acuity[3]} | L4: ${acuity[4]}`,
      'Top Priorities:'
    ]
    if (priorities.length) lines.push(...priorities.map((p, i) => `${i + 1}. ${p}`))
    else lines.push('No urgent items')
    return lines.join('\n')
  }, [settings.date, settings.shift, censusNum, staffList, acuity, priorities])

  const drawBoard = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = BOARD_WIDTH
    canvas.height = BOARD_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Background
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)

    // Header band
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 0, BOARD_WIDTH, 100)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 44px system-ui'
    ctx.fillText('HUDDLE BOARD', 40, 58)
    ctx.font = '28px system-ui'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(`${settings.date || 'No date'} • ${settings.shift} Shift`, 40, 90)

    // Census box
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(40, 130, 260, 140)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 24px system-ui'
    ctx.fillText('CENSUS', 60, 170)
    ctx.font = 'bold 64px system-ui'
    ctx.fillStyle = '#38bdf8'
    ctx.fillText(String(censusNum), 60, 240)

    // Staff box
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(320, 130, 520, 140)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 24px system-ui'
    ctx.fillText('STAFF', 340, 170)
    ctx.font = '22px system-ui'
    ctx.fillStyle = '#e2e8f0'
    const staffText = staffList.length ? staffList.join(', ') : 'None listed'
    ctx.fillText(staffText.length > 44 ? staffText.slice(0, 44) + '…' : staffText, 340, 220)

    // Acuity box
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(860, 130, 380, 140)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 24px system-ui'
    ctx.fillText('ACUITY', 880, 170)
    ctx.font = '22px system-ui'
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText(`L1: ${acuity[1]}   L2: ${acuity[2]}`, 880, 210)
    ctx.fillText(`L3: ${acuity[3]}   L4: ${acuity[4]}`, 880, 245)

    // Priorities box
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(40, 300, 1200, 380)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 24px system-ui'
    ctx.fillText('TOP PRIORITIES', 60, 345)
    ctx.font = '28px system-ui'
    ctx.fillStyle = '#fbbf24'
    if (priorities.length) {
      priorities.forEach((p, i) => {
        ctx.fillText(`${i + 1}. ${p}`, 60, 395 + i * 60)
      })
    } else {
      ctx.fillStyle = '#94a3b8'
      ctx.fillText('No urgent items', 60, 395)
    }

    return canvas
  }, [settings.date, settings.shift, censusNum, staffList, acuity, priorities])

  const downloadPng = useCallback(() => {
    const canvas = drawBoard()
    if (!canvas) { toast.error('Could not render board.'); return }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `huddle-board-${settings.date || 'today'}.png`)
      else toast.error('PNG export failed.')
    }, 'image/png')
  }, [drawBoard, settings.date])

  const copyText = useCallback(() => {
    copyWithFeedback(boardText)
  }, [boardText])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="huddle-date">Date</Label>
          <Input id="huddle-date" type="date" value={settings.date} onChange={(e) => set({ date: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="huddle-shift">Shift</Label>
          <Select value={settings.shift} onValueChange={(v) => set({ shift: v })}>
            <SelectTrigger id="huddle-shift" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Day">Day</SelectItem>
              <SelectItem value="Night">Night</SelectItem>
              <SelectItem value="Evening">Evening</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="huddle-census">Census</Label>
          <Input id="huddle-census" type="number" min="0" value={settings.census} onChange={(e) => set({ census: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Staff Names</Label>
        <div className="flex flex-wrap gap-2">
          {staffList.map((name, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-sm">
              {name}
              <button type="button" onClick={() => removeStaff(i)} className="p-1 text-muted-foreground hover:text-foreground" aria-label={`Remove ${name}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={staffInput} onChange={(e) => setStaffInput(e.target.value)} placeholder="Name" className="min-h-11 flex-1" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStaff() } }} />
          <Button type="button" onClick={addStaff} className="min-h-11 gap-1" aria-label="Add staff">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {([1, 2, 3, 4] as const).map((level) => (
          <div key={level} className="space-y-2">
            <Label htmlFor={`huddle-acuity-${level}`}>Acuity L{level}</Label>
            <Input id={`huddle-acuity-${level}`} type="number" min="0" value={settings[`acuity${level}` as keyof typeof settings]} onChange={(e) => set({ [`acuity${level}`]: e.target.value })} className="min-h-11" />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="huddle-priorities">Top Priorities (one per line, max 3)</Label>
        <Textarea id="huddle-priorities" rows={3} value={settings.priorities} onChange={(e) => set({ priorities: e.target.value })} placeholder="Patient safety check-in\nBed 4 needs reassessment" className="min-h-11" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadPng} className="min-h-11 gap-2">
          <Download className="h-4 w-4" /> Download PNG
        </Button>
        <Button variant="outline" onClick={copyText} className="min-h-11 gap-2">
          <Copy className="h-4 w-4" /> Copy as Text
        </Button>
      </div>

      <TwoStepClear
        question="Clear all huddle board data?"
        onErase={() => { set(DEFAULTS); setStaffList([]); setStaffInput('') }}
        confirmLabel="Clear"
        keepLabel="Keep"
      />
    </div>
  )
}