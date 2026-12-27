'use client'

// Volunteer Role Rotator — plan fair weekly role assignments for church volunteers.
// Everything runs in the browser: names, roles, and schedules never leave this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { weeks: 4, fairness: true }

const DEFAULT_ROLES = ['Greeter', 'Reader', 'Nursery', 'Tech', 'Usher']

export function VolunteerRoleRotatorTool() {
  const [names, setNames] = useState('')
  const [roles, setRoles] = useState(DEFAULT_ROLES.join(', '))
  const [schedule, setSchedule] = useState<{ week: number; assignments: { role: string; people: string[] }[] }[]>([])
  const [settings, set] = useToolSettings('volunteer-role-rotator', DEFAULTS)

  const nameList = useMemo(() => names.split(',').map((n) => n.trim()).filter(Boolean), [names])
  const roleList = useMemo(() => roles.split(',').map((r) => r.trim()).filter(Boolean), [roles])

  const generate = useCallback(() => {
    if (nameList.length === 0) {
      toast.error('Add at least one volunteer name.')
      return
    }
    if (roleList.length === 0) {
      toast.error('Add at least one role.')
      return
    }

    const weeks = Math.max(1, Math.min(52, settings.weeks))
    const newSchedule: { week: number; assignments: { role: string; people: string[] }[] }[] = []

    for (let w = 1; w <= weeks; w++) {
      const assignments = roleList.map((role) => {
        if (settings.fairness) {
          const start = ((w - 1) * roleList.length) % nameList.length
          const count = nameList.length >= roleList.length ? Math.floor(nameList.length / roleList.length) : 1
          const people = Array.from({ length: count }, (_, i) => nameList[(start + i * Math.ceil(nameList.length / roleList.length)) % nameList.length])
          return { role, people }
        }
        const shuffled = [...nameList].sort(() => Math.random() - 0.5)
        const count = Math.max(1, Math.floor(nameList.length / roleList.length))
        return { role, people: shuffled.slice(0, count) }
      })
      newSchedule.push({ week: w, assignments })
    }

    setSchedule(newSchedule)
  }, [nameList, roleList, settings])

  const toCSV = useCallback(() => {
    const header = ['Week', ...roleList].join(',')
    const rows = schedule.map((s) => [
      `Week ${s.week}`,
      ...s.assignments.map((a) => a.people.join(' & '))
    ].join(','))
    return [header, ...rows].join('\n')
  }, [schedule, roleList])

  const downloadCSV = useCallback(() => {
    const blob = new Blob([toCSV()], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('volunteer-rotation.csv'))
  }, [toCSV])

  const downloadPDF = useCallback(async () => {
    const { PDFDocument, StandardFonts } = await import('pdf-lib')
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([612, 792])
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold)

    page.drawText('Volunteer Role Rotation Schedule', { x: 50, y: 740, size: 18, font: boldFont })
    let y = 700
    let currentPage = page

    for (const s of schedule) {
      currentPage.drawText(`Week ${s.week}`, { x: 50, y, size: 12, font: boldFont })
      y -= 20
      for (const a of s.assignments) {
        currentPage.drawText(`${a.role}: ${a.people.join(', ')}`, { x: 70, y, size: 10, font })
        y -= 16
      }
      y -= 10
      if (y < 50) {
        currentPage = pdf.addPage([612, 792])
        y = 740
      }
    }

    const bytes = await pdf.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), safeFilename('volunteer-rotation.pdf'))
  }, [schedule])

  const fileEntries = useMemo(() => [
    { name: 'volunteer-rotation.csv', blob: new Blob([toCSV()], { type: 'text/csv' }) },
    { name: 'volunteer-rotation.pdf', blob: new Blob([], { type: 'application/pdf' }) }
  ], [toCSV])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All names and roles stay on this device — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="names">Volunteer Names (comma-separated)</Label>
        <Input
          id="names"
          value={names}
          onChange={(e) => setNames(e.target.value)}
          placeholder="Alice, Bob, Charlie, Dana"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="roles">Weekly Roles (comma-separated)</Label>
        <Input
          id="roles"
          value={roles}
          onChange={(e) => setRoles(e.target.value)}
          placeholder="Greeter, Reader, Nursery, Tech, Usher"
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="weeks">Number of Weeks</Label>
          <Select
            value={String(settings.weeks)}
            onValueChange={(v) => set({ weeks: parseInt(v, 10) })}
          >
            <SelectTrigger id="weeks" className="min-h-11 w-32">
              <SelectValue placeholder="Weeks" />
            </SelectTrigger>
            <SelectContent>
              {[2, 4, 6, 8, 12].map((w) => (
                <SelectItem key={w} value={String(w)}>{w} weeks</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 pb-1">
          <Switch
            id="fairness"
            checked={settings.fairness}
            onCheckedChange={(v) => set({ fairness: v })}
          />
          <Label htmlFor="fairness" className="text-sm">Fairness Mode</Label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate Schedule</Button>
        <TwoStepClear
          question="Clear the schedule?"
          onErase={() => { setSchedule([]); setNames(''); setRoles(DEFAULT_ROLES.join(', ')) }}
        />
      </div>

      {schedule.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-24">Week</TableHead>
                  {roleList.map((role) => (
                    <TableHead key={role} className="min-w-32">{role}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule.map((s) => (
                  <TableRow key={s.week}>
                    <TableCell className="font-medium">Week {s.week}</TableCell>
                    {s.assignments.map((a, i) => (
                      <TableCell key={i}>{a.people.join(', ')}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={downloadCSV}>Download CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadPDF}>Download PDF</Button>
            <DownloadAllButton files={fileEntries} archiveName="volunteer-rotation.zip" />
          </div>
        </div>
      )}
    </div>
  )
}