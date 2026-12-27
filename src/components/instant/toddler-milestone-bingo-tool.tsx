'use client'

// Toddler Milestone Bingo — a 5x5 grid of 18-36 month developmental milestones.
// Tap cells to mark them complete; the summary updates live. Multiple children's
// boards are saved in localStorage and each can be exported as a printable PNG.
// All logic runs on-device with Canvas and localStorage — no network calls.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'
import { cn } from '@/lib/utils'

const MILESTONES = [
  'Says 10+ words', 'Walks upstairs with help', 'Points to body parts', 'Uses a spoon', 'Kicks a ball',
  'Builds tower of 4 blocks', 'Runs well', 'Says two-word phrases', 'Drinks from a cup', 'Takes off shoes',
  'Climbs onto furniture', 'Scribbles with crayon', 'Follows simple directions', 'Feeds self with fingers', 'Walks backwards',
  'Says own name', 'Kicks ball forward', 'Helps dress self', 'Imitates household chores', 'Jumps in place',
  'Says 50+ words', 'Pedals a tricycle', 'Uses 3-word sentences', 'Sorts by color and shape', 'Washes and dries hands'
]

const DEFAULTS = { children: [] as { id: string; name: string; done: boolean[] }[] }

function makeBoard(): boolean[] {
  return Array(MILESTONES.length).fill(false)
}

export function ToddlerMilestoneBingoTool() {
  const [settings, set] = useToolSettings('toddler-milestone-bingo', DEFAULTS)
  const [activeId, setActiveId] = useState('')
  const [newName, setNewName] = useState('')

  const active = settings.children.find((c) => c.id === activeId) || settings.children[0]

  useEffect(() => {
    if (!activeId && settings.children.length > 0) setActiveId(settings.children[0].id)
  }, [activeId, settings.children])

  const addChild = useCallback(() => {
    const name = newName.trim()
    if (!name) {
      toast.error('Enter a name first.')
      return
    }
    const child = { id: crypto.randomUUID(), name, done: makeBoard() }
    set({ children: [...settings.children, child] })
    setActiveId(child.id)
    setNewName('')
    toast.success(`${name}'s board added`)
  }, [newName, settings.children, set])

  const toggleCell = useCallback((index: number) => {
    if (!active) return
    const done = [...active.done]
    done[index] = !done[index]
    set({ children: settings.children.map((c) => (c.id === active.id ? { ...c, done } : c)) })
  }, [active, settings.children, set])

  const resetBoard = useCallback(() => {
    if (!active) return
    set({ children: settings.children.map((c) => (c.id === active.id ? { ...c, done: makeBoard() } : c)) })
    toast.success(`${active.name}'s board reset`)
  }, [active, settings.children, set])

  const removeChild = useCallback(() => {
    if (!active) return
    const remaining = settings.children.filter((c) => c.id !== active.id)
    set({ children: remaining })
    setActiveId(remaining[0]?.id || '')
    toast.success(`${active.name} removed`)
  }, [active, settings.children, set])

  const exportSnapshot = useCallback(() => {
    if (!active) return
    const canvas = document.createElement('canvas')
    const scale = 2
    canvas.width = 600 * scale
    canvas.height = 700 * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 600, 700)
    ctx.fillStyle = '#111111'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(`${active.name}'s Milestone Bingo`, 24, 40)
    const doneCount = active.done.filter(Boolean).length
    const pct = Math.round((doneCount / MILESTONES.length) * 100)
    ctx.font = '16px sans-serif'
    ctx.fillText(`Progress: ${pct}% (${doneCount}/${MILESTONES.length})`, 24, 70)
    const size = 104
    const gap = 6
    const startX = 24
    const startY = 90
    MILESTONES.forEach((m, i) => {
      const row = Math.floor(i / 5)
      const col = i % 5
      const x = startX + col * (size + gap)
      const y = startY + row * (size + gap)
      ctx.fillStyle = active.done[i] ? '#4ade80' : '#f0f0f0'
      ctx.fillRect(x, y, size, size)
      ctx.strokeStyle = '#111111'
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, size, size)
      ctx.fillStyle = '#111111'
      ctx.font = '11px sans-serif'
      const words = m.split(' ')
      let line = ''
      let lineY = y + 18
      words.forEach((w) => {
        const test = line ? line + ' ' + w : w
        if (ctx.measureText(test).width > size - 12) {
          ctx.fillText(line, x + 6, lineY)
          line = w
          lineY += 14
        } else {
          line = test
        }
      })
      ctx.fillText(line, x + 6, lineY)
    })
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename(`${active.name}-milestone-bingo`, 'milestone-bingo') + '.png')
    }, 'image/png')
  }, [active])

  const doneCount = active?.done.filter(Boolean).length || 0
  const pct = active ? Math.round((doneCount / MILESTONES.length) * 100) : 0
  const remaining = active ? MILESTONES.filter((_, i) => !active.done[i]) : []

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Boards are saved in this browser's local storage. Nothing is uploaded." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="child-name">Child&apos;s name</Label>
          <Input
            id="child-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Maya"
            className="min-h-11"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addChild()
            }}
          />
        </div>
        <Button onClick={addChild} className="min-h-11">Add child</Button>
      </div>
      {settings.children.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={active?.id || ''} onValueChange={setActiveId}>
            <SelectTrigger id="child-select" className="min-h-11 w-full sm:w-56">
              <SelectValue placeholder="Select child" />
            </SelectTrigger>
            <SelectContent>
              {settings.children.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={resetBoard} className="min-h-11">Reset board</Button>
            <Button variant="outline" onClick={removeChild} className="min-h-11">Remove child</Button>
            <Button onClick={exportSnapshot} className="min-h-11">Export PNG</Button>
          </div>
        </div>
      )}
      {active && (
        <>
          <div className="rounded-lg border bg-background p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{active.name}&apos;s progress</h2>
              <span className="text-2xl font-bold">{pct}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-muted">
              <div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {doneCount} of {MILESTONES.length} milestones complete
            </p>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {MILESTONES.map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() => toggleCell(i)}
                aria-pressed={active.done[i]}
                className={cn(
                  'min-h-[60px] rounded-lg border p-1.5 text-xs leading-tight transition-colors sm:min-h-[84px] sm:text-sm',
                  active.done[i]
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card hover:bg-accent'
                )}
              >
                {m}
              </button>
            ))}
          </div>
          {remaining.length > 0 && (
            <div className="rounded-lg border bg-card p-4">
              <h3 className="mb-2 font-semibold">Still to go</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {remaining.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <TwoStepClear
              question={`Are you sure you want to reset ${active.name}'s board?`}
              onErase={resetBoard}
              confirmLabel="Reset"
              keepLabel="Keep"
            />
            <DownloadAllButton files={[]} archiveName="milestone-bingo.zip" />
          </div>
        </>
      )}
    </div>
  )
}
