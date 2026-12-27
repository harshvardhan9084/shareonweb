'use client'

// Code Placeholder Data — generates arrays of mock user, product, or order
// records as JSON or TypeScript, entirely on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  type: 'user' as 'user' | 'product' | 'order',
  count: 5,
  format: 'json' as 'json' | 'ts',
}

const FIRST_NAMES = ['Ava', 'Liam', 'Zoe', 'Noah', 'Mia', 'Ethan', 'Luna', 'Mason', 'Ivy', 'Caleb']
const LAST_NAMES = ['Chen', 'Patel', 'Kim', 'Garcia', 'Nguyen', 'Brown', 'Davis', 'Miller', 'Wilson', 'Moore']
const PRODUCTS = ['Wireless Mouse', 'Mechanical Keyboard', 'USB-C Hub', 'Monitor Stand', 'Laptop Sleeve', 'Desk Mat', 'Webcam', 'Headset']
const CITIES = ['New York', 'London', 'Tokyo', 'Berlin', 'Austin', 'Toronto', 'Sydney', 'Paris']

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function generateRecords(type: 'user' | 'product' | 'order', count: number): unknown[] {
  const records: unknown[] = []
  for (let i = 0; i < count; i++) {
    if (type === 'user') {
      records.push({
        id: `usr_${rand(1000, 9999)}`,
        name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        email: `${pick(FIRST_NAMES).toLowerCase()}.${pick(LAST_NAMES).toLowerCase()}@example.com`,
        city: pick(CITIES),
        active: Math.random() > 0.3,
      })
    } else if (type === 'product') {
      records.push({
        id: `prd_${rand(100, 999)}`,
        name: pick(PRODUCTS),
        price: rand(10, 200) + 0.99,
        stock: rand(0, 500),
        rating: Math.round((Math.random() * 2 + 3) * 10) / 10,
      })
    } else {
      records.push({
        id: `ord_${rand(10000, 99999)}`,
        product: pick(PRODUCTS),
        quantity: rand(1, 5),
        total: rand(20, 500) + 0.5,
        date: `2025-0${rand(1, 9)}-${String(rand(1, 28)).padStart(2, '0')}`,
      })
    }
  }
  return records
}

function formatOutput(records: unknown[], format: 'json' | 'ts', type: string): string {
  const json = JSON.stringify(records, null, 2)
  if (format === 'json') return json
  const typeName = type.charAt(0).toUpperCase() + type.slice(1)
  return `export interface ${typeName} {\n  id: string\n  name: string\n  email: string\n  city: string\n  active: boolean\n}\n\nconst ${type}s: ${typeName}[] = ${json}`
}

export function LoremCodeTool() {
  const [settings, set] = useToolSettings('lorem-code', DEFAULTS)
  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const records = generateRecords(settings.type, settings.count)
    const out = formatOutput(records, settings.format, settings.type)
    setResult(out)
  }, [settings.type, settings.count, settings.format])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Generate some records first.')
      return
    }
    const ext = settings.format === 'json' ? 'json' : 'ts'
    const filename = safeFilename(`mock-${settings.type}s.${ext}`, 'mock-data')
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, settings.format, settings.type])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. The records are generated locally and never sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="record-type">Record type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v as 'user' | 'product' | 'order' })}>
            <SelectTrigger id="record-type" className="min-h-11">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">User</SelectItem>
              <SelectItem value="product">Product</SelectItem>
              <SelectItem value="order">Order</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="record-count">Count</Label>
          <Select value={String(settings.count)} onValueChange={(v) => set({ count: Number(v) })}>
            <SelectTrigger id="record-count" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 5, 10, 20, 50].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="output-format">Format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v as 'json' | 'ts' })}>
            <SelectTrigger id="output-format" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="ts">TypeScript</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Generate</Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1">Download</Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <div className="flex items-start gap-2">
            <pre className="flex-1 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed">{result}</pre>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
