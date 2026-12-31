'use client'

// Fake Data Generator — generates realistic fake names, emails, phones and
// addresses entirely on-device. No server, no network, no real personal data.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  count: '10',
  format: 'json',
  includeName: true,
  includeEmail: true,
  includePhone: true,
  includeAddress: true,
}

const FIRST_NAMES = ['James', 'Maria', 'Lucas', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Ava', 'Mason', 'Sophia', 'Liam', 'Isabella', 'Logan', 'Mia', 'Elijah', 'Amelia', 'Oliver', 'Harper', 'Aiden', 'Evelyn']
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin']
const STREETS = ['Main St', 'Oak Ave', 'Maple Dr', 'Cedar Ln', 'Elm St', 'Pine Rd', 'First St', 'Washington Ave', 'Lakeview Dr', 'Sunset Blvd']
const CITIES = ['Springfield', 'Riverside', 'Fairview', 'Georgetown', 'Salem', 'Clinton', 'Madison', 'Franklin', 'Bristol', 'Arlington']
const STATES = ['CA', 'TX', 'NY', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI']
const ZIP_CODES = ['90210', '10001', '60614', '33101', '75001', '30301', '98101', '02108', '85001', '20001']

const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)]

function generateRecord(includeName: boolean, includeEmail: boolean, includePhone: boolean, includeAddress: boolean) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const name = `${first} ${last}`
  const email = `${first.toLowerCase()}.${last.toLowerCase()}${Math.floor(Math.random() * 99)}@example.com`
  const phone = `(${Math.floor(Math.random() * 900) + 100}) ${Math.floor(Math.random() * 900) + 100}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`
  const address = `${Math.floor(Math.random() * 9999) + 100} ${pick(STREETS)}, ${pick(CITIES)}, ${pick(STATES)} ${pick(ZIP_CODES)}`
  const rec: Record<string, string> = {}
  if (includeName) rec.name = name
  if (includeEmail) rec.email = email
  if (includePhone) rec.phone = phone
  if (includeAddress) rec.address = address
  return rec
}

function toCsv(records: Record<string, string>[]) {
  if (records.length === 0) return ''
  const headers = Object.keys(records[0])
  const lines = [headers.join(',')]
  for (const r of records) {
    lines.push(headers.map((h) => `"${r[h].replace(/"/g, '""')}"`).join(','))
  }
  return lines.join('\n')
}

export function FakeDataGeneratorTool() {
  const [settings, set] = useToolSettings('fake-data-generator', DEFAULTS)
  const [result, setResult] = useState('')

  const count = Math.max(1, Math.min(100, parseInt(settings.count, 10) || 10))

  const run = useCallback(() => {
    if (!settings.includeName && !settings.includeEmail && !settings.includePhone && !settings.includeAddress) {
      toast.error('Select at least one field to generate.')
      return
    }
    const records = Array.from({ length: count }, () =>
      generateRecord(settings.includeName, settings.includeEmail, settings.includePhone, settings.includeAddress)
    )
    const out = settings.format === 'csv' ? toCsv(records) : JSON.stringify(records, null, 2)
    setResult(out)
  }, [count, settings.format, settings.includeName, settings.includeEmail, settings.includePhone, settings.includeAddress])

  const blob = useMemo(() => (result ? new Blob([result], { type: settings.format === 'csv' ? 'text/csv' : 'application/json' }) : null), [result, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All fake data is generated in your browser. Nothing leaves this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="count">Number of records (1–100)</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={100}
            value={settings.count}
            onChange={(e) => set({ count: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="format">Output format</Label>
          <Select value={settings.format} onValueChange={(v: string) => set({ format: v })}>
            <SelectTrigger id="format" className="min-h-11">
              <span>{settings.format === 'json' ? 'JSON' : 'CSV'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <Label>Fields to include</Label>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Switch id="name" checked={settings.includeName} onCheckedChange={(v: boolean) => set({ includeName: v })} />
            <Label htmlFor="name" className="text-sm">Name</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="email" checked={settings.includeEmail} onCheckedChange={(v: boolean) => set({ includeEmail: v })} />
            <Label htmlFor="email" className="text-sm">Email</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="phone" checked={settings.includePhone} onCheckedChange={(v: boolean) => set({ includePhone: v })} />
            <Label htmlFor="phone" className="text-sm">Phone</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="address" checked={settings.includeAddress} onCheckedChange={(v: boolean) => set({ includeAddress: v })} />
            <Label htmlFor="address" className="text-sm">Address</Label>
          </div>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Generate
      </Button>

      {result && blob && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 max-h-64 overflow-auto break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => downloadBlob(blob, `fake-data.${settings.format === 'csv' ? 'csv' : 'json'}`)}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}