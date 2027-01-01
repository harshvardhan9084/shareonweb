'use client'

// Signup Sheet Generator — creates a printable event sign-up sheet with name,
// email, task, and optional time slot columns. Purely client-side using the
// document API for printing; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rows: 15,
  timeSlots: true,
}

const ROW_OPTIONS = [10, 15, 20, 30]

export function EventSignupSheetGeneratorTool() {
  const [title, setTitle] = useState('Community Event Sign-Up')
  const [settings, set] = useToolSettings('event-signup-sheet-generator', DEFAULTS)

  const handlePrint = useCallback(() => {
    if (!title.trim()) {
      toast.error('Please enter an event title.')
      return
    }
    window.print()
  }, [title])

  return (
    <div className="space-y-4 print:hidden">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="event-title">Event title</Label>
        <Input
          id="event-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Spring Cleanup Volunteer Day"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rows-select">Rows per page</Label>
        <Select
          value={String(settings.rows)}
          onValueChange={(v) => set({ rows: Number(v) })}
        >
          <SelectTrigger id="rows-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROW_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n} rows
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="time-switch">Include time slots</Label>
          <p className="text-sm text-muted-foreground">Add a column for time slots.</p>
        </div>
        <Switch
          id="time-switch"
          checked={settings.timeSlots}
          onCheckedChange={(v) => set({ timeSlots: v })}
        />
      </div>

      <Button onClick={handlePrint} className="min-h-11 w-full sm:w-auto">
        Print / Save as PDF
      </Button>

      <div className="rounded-lg border bg-background p-4">
        <p className="mb-2 text-sm font-medium text-muted-foreground">Preview</p>
        <div className="overflow-x-auto">
          <div className="min-w-[640px] rounded border bg-white p-6 text-black">
            <div className="mb-4 text-center">
              <h2 className="text-xl font-bold">{title || 'Untitled Event'}</h2>
              <p className="text-sm text-gray-500">Please sign in below</p>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-black">
                  <th className="px-2 py-1 text-left font-semibold">#</th>
                  <th className="px-2 py-1 text-left font-semibold">Name</th>
                  <th className="px-2 py-1 text-left font-semibold">Email</th>
                  <th className="px-2 py-1 text-left font-semibold">Task</th>
                  {settings.timeSlots && (
                    <th className="px-2 py-1 text-left font-semibold">Time slot</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: settings.rows }, (_, i) => (
                  <tr key={i} className="border-b border-gray-300">
                    <td className="px-2 py-2 text-gray-400">{i + 1}</td>
                    <td className="px-2 py-2">&nbsp;</td>
                    <td className="px-2 py-2">&nbsp;</td>
                    <td className="px-2 py-2">&nbsp;</td>
                    {settings.timeSlots && <td className="px-2 py-2">&nbsp;</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area,
          .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  )
}
