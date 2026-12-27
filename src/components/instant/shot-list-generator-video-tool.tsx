'use client'

// Shot List Generator — converts a pasted script paragraph into an editable,
// numbered shot list with durations, shot types, camera movements, and audio
// cues. Everything is parsed and exported on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { defaultDuration: 4, defaultType: 'wide' }

interface Shot {
  id: number
  duration: number
  type: string
  movement: string
  subject: string
  location: string
  audio: string
}

const SHOT_TYPES = ['wide', 'medium', 'close-up', 'extreme close-up', 'over-the-shoulder', 'aerial', 'POV', 'insert']
const MOVEMENTS = ['static', 'pan', 'tilt', 'dolly', 'tracking', 'handheld', 'crane', 'zoom']

function splitScript(text: string): string[] {
  return text
    .split(/[.\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function summarize(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= 48) return clean
  return clean.slice(0, 48) + '…'
}

export function ShotListGeneratorVideoTool() {
  const [script, setScript] = useState('')
  const [shots, setShots] = useState<Shot[]>([])
  const [settings, set] = useToolSettings('shot-list-generator-video', DEFAULTS)

  const generate = useCallback(() => {
    const lines = splitScript(script)
    if (!lines.length) {
      toast.error('Paste a script or some notes first.')
      return
    }
    const next: Shot[] = lines.map((line, i) => ({
      id: i + 1,
      duration: Math.min(30, Math.max(1, settings.defaultDuration)),
      type: SHOT_TYPES.includes(settings.defaultType) ? settings.defaultType : 'wide',
      movement: 'static',
      subject: '',
      location: '',
      audio: summarize(line),
    }))
    setShots(next)
    toast.success(`Created ${next.length} shots.`)
  }, [script, settings.defaultDuration, settings.defaultType])

  const updateShot = useCallback((id: number, patch: Partial<Shot>) => {
    setShots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }, [])

  const totalRuntime = useMemo(() => shots.reduce((sum, s) => sum + (Number(s.duration) || 0), 0), [shots])
  const longShots = useMemo(() => shots.filter((s) => (Number(s.duration) || 0) > 12), [shots])

  const exportCSV = useCallback(() => {
    if (!shots.length) {
      toast.error('Generate a shot list first.')
      return
    }
    const header = 'Shot,Duration (s),Type,Movement,Subject,Location,Audio\n'
    const rows = shots
      .map((s) => `${s.id},${s.duration},${s.type},${s.movement},${s.subject},${s.location},"${s.audio.replace(/"/g, '\"')}"`)
      .join('\n')
    downloadBlob(new Blob([header + rows], { type: 'text/csv' }), safeFilename('shot-list.csv'))
  }, [shots])

  const exportJSON = useCallback(() => {
    if (!shots.length) {
      toast.error('Generate a shot list first.')
      return
    }
    downloadBlob(new Blob([JSON.stringify(shots, null, 2)], { type: 'application/json' }), safeFilename('shot-list.json'))
  }, [shots])

  const exportMarkdown = useCallback(() => {
    if (!shots.length) {
      toast.error('Generate a shot list first.')
      return
    }
    const lines = shots.map(
      (s) => `## Shot ${s.id}\n\n- **Duration:** ${s.duration}s\n- **Type:** ${s.type}\n- **Movement:** ${s.movement}\n- **Subject:** ${s.subject || '—'}\n- **Location:** ${s.location || '—'}\n- **Audio:** ${s.audio}\n`,
    )
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/markdown' }), safeFilename('shot-list.md'))
  }, [shots])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your script is parsed in this tab and never leaves your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="script-input">Script or concept notes</Label>
          <TwoStepClear question="Clear script and shot list?" onErase={() => { setScript(''); setShots([]) }} />
        </div>
        <Textarea
          id="script-input"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste a paragraph of your video script or notes here. Each sentence or line becomes a shot."
          className="min-h-32"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="default-duration">Default duration (seconds)</Label>
          <Input
            id="default-duration"
            type="number"
            min={1}
            max={30}
            value={settings.defaultDuration}
            onChange={(e) => set({ defaultDuration: Math.min(30, Math.max(1, Number(e.target.value) || 4)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="default-type">Default shot type</Label>
          <Select value={settings.defaultType} onValueChange={(v) => set({ defaultType: v })}>
            <SelectTrigger id="default-type" className="min-h-11">
              <span>{settings.defaultType}</span>
            </SelectTrigger>
            <SelectContent>
              {SHOT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        Generate shot list
      </Button>
      {shots.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="secondary" className="min-h-9 px-3 text-sm">{`Total runtime: ${totalRuntime}s`}</Badge>
            {longShots.length > 0 && (
              <Badge variant="destructive" className="min-h-9 px-3 text-sm">
                {`${longShots.length} shot${longShots.length > 1 ? 's' : ''} over 12s`}
              </Badge>
            )}
          </div>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">Shot</TableHead>
                  <TableHead className="w-24">Duration</TableHead>
                  <TableHead className="w-32">Type</TableHead>
                  <TableHead className="w-32">Movement</TableHead>
                  <TableHead className="w-40">Subject</TableHead>
                  <TableHead className="w-40">Location</TableHead>
                  <TableHead>Audio / voiceover cue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shots.map((shot) => (
                  <TableRow key={shot.id}>
                    <TableCell className="font-medium">{shot.id}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={1}
                        max={60}
                        value={shot.duration}
                        onChange={(e) => updateShot(shot.id, { duration: Math.max(0, Number(e.target.value) || 0) })}
                        className="min-h-11 w-16"
                        aria-label={`Duration for shot ${shot.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Select value={shot.type} onValueChange={(v) => updateShot(shot.id, { type: v })}>
                        <SelectTrigger className="min-h-11 w-32" aria-label={`Type for shot ${shot.id}`}>
                          <span>{shot.type}</span>
                        </SelectTrigger>
                        <SelectContent>
                          {SHOT_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select value={shot.movement} onValueChange={(v) => updateShot(shot.id, { movement: v })}>
                        <SelectTrigger className="min-h-11 w-32" aria-label={`Movement for shot ${shot.id}`}>
                          <span>{shot.movement}</span>
                        </SelectTrigger>
                        <SelectContent>
                          {MOVEMENTS.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={shot.subject}
                        onChange={(e) => updateShot(shot.id, { subject: e.target.value })}
                        placeholder="Subject"
                        className="min-h-11 w-40"
                        aria-label={`Subject for shot ${shot.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={shot.location}
                        onChange={(e) => updateShot(shot.id, { location: e.target.value })}
                        placeholder="Location"
                        className="min-h-11 w-40"
                        aria-label={`Location for shot ${shot.id}`}
                      />
                    </TableCell>
                    <TableCell className="min-w-48">
                      <Input
                        value={shot.audio}
                        onChange={(e) => updateShot(shot.id, { audio: e.target.value })}
                        className="min-h-11"
                        aria-label={`Audio cue for shot ${shot.id}`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={exportCSV}>Export CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={exportJSON}>Export JSON</Button>
            <Button variant="outline" className="min-h-11" onClick={exportMarkdown}>Export Markdown</Button>
            <Button variant="ghost" className="min-h-11" onClick={() => copyWithFeedback(shots.map((s) => `Shot ${s.id}: ${s.duration}s ${s.type} ${s.movement} — ${s.audio}`).join('\n'))}>
              Copy as text
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}