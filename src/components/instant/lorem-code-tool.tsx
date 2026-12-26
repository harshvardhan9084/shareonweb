'use client'

// Code Placeholder Data — generates mock user, product, or order arrays
// as JSON or TypeScript. All generation happens client-side with plain JS.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type RecordType = 'user' | 'product' | 'order'
type OutputFormat = 'json' | 'typescript'

const FIRST_NAMES = ['Liam', 'Olivia', 'Noah', 'Emma', 'Elijah', 'Ava', 'James', 'Sophia', 'William', 'Isabella', 'Lucas', 'Mia', 'Henry', 'Amelia', 'Theodore', 'Harper', 'Jack', 'Evelyn', 'Levi', 'Luna']
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin']
const PRODUCT_NAMES = ['Wireless Mouse', 'Mechanical Keyboard', 'USB-C Hub', 'Monitor Stand', 'Desk Mat', 'Webcam', 'Headset', 'External SSD', 'Docking Station', 'Laptop Sleeve', 'Phone Stand', 'Cable Organizer', 'Desk Lamp', 'Ergonomic Chair', 'Standing Desk', 'Noise Cancelling Earbuds', 'Portable Charger', 'Smart Speaker', 'Fitness Tracker', 'Reading Light']
const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const CITIES = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville', 'Fort Worth', 'Columbus', 'Charlotte', 'Indianapolis', 'San Francisco', 'Seattle', 'Denver', 'Washington']

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
const randomPick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
const randomEmail = (first: string, last: string) => `${first.toLowerCase()}.${last.toLowerCase()}${randomInt(1, 99)}@example.com`
const randomPrice = () => Number((Math.random() * 490 + 9.99).toFixed(2))

function generateRecord(type: RecordType, id: number): Record<string, unknown> {
  if (type === 'user') {
    const first = randomPick(FIRST_NAMES)
    const last = randomPick(LAST_NAMES)
    return {
      id,
      name: `${first} ${last}`,
      email: randomEmail(first, last),
      city: randomPick(CITIES),
      active: Math.random() > 0.3,
      createdAt: `2025-${String(randomInt(1, 12)).padStart(2, '0')}-${String(randomInt(1, 28)).padStart(2, '0')}`,
    }
  }
  if (type === 'product') {
    return {
      id,
      name: randomPick(PRODUCT_NAMES),
      category: randomPick(['electronics', 'office', 'accessories', 'furniture', 'audio']),
      price: randomPrice(),
      stock: randomInt(0, 500),
      rating: Number((Math.random() * 2 + 3).toFixed(1)),
    }
  }
  return {
    id,
    customerId: randomInt(1000, 9999),
    items: randomInt(1, 5),
    total: randomPrice(),
    status: randomPick(ORDER_STATUSES),
    placedAt: `2025-${String(randomInt(1, 12)).padStart(2, '0')}-${String(randomInt(1, 28)).padStart(2, '0')}`,
  }
}

export function LoremCodeTool() {
  const [recordType, setRecordType] = useState<RecordType>('user')
  const [count, setCount] = useState(10)
  const [format, setFormat] = useState<OutputFormat>('json')
  const [result, setResult] = useState('')

  const [settings, setSettings] = useToolSettings('lorem-code', { recordType: 'user' as RecordType, count: 10, format: 'json' as OutputFormat })

  const generate = useCallback(() => {
    const parsedCount = Number(count)
    if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 100) {
      toast.error('Please enter a count between 1 and 100.')
      return
    }
    const validCount = Math.floor(parsedCount)
    const records = Array.from({ length: validCount }, (_, i) => generateRecord(recordType, i + 1))
    let output = ''
    if (format === 'json') {
      output = JSON.stringify(records, null, 2)
    } else {
      const typeName = recordType === 'user' ? 'User' : recordType === 'product' ? 'Product' : 'Order'
      output = `export const mock${typeName}s: ${typeName}[] = ${JSON.stringify(records, null, 2)}`
    }
    setResult(output)
    toast.success(`Generated ${validCount} ${recordType} records`)
  }, [recordType, count, format])

  const handleDownload = useCallback(() => {
    if (!result) return
    const ext = format === 'json' ? 'json' : 'ts'
    const filename = safeFilename(`mock-${recordType}s.${ext}`)
    downloadBlob(result, filename, format === 'json' ? 'application/json' : 'text/plain')
  }, [result, format, recordType])

  const outputPreview = useMemo(() => {
    if (!result) return ''
    return result.slice(0, 120) + (result.length > 120 ? '…' : '')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All data is generated locally in your browser. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="record-type">Record type</Label>
          <Select id="record-type" value={recordType} onValueChange={(v) => setRecordType(v as RecordType)}>
            <option value="user">User</option>
            <option value="product">Product</option>
            <option value="order">Order</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="count">Count (1–100)</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="format">Format</Label>
          <Select id="format" value={format} onValueChange={(v) => setFormat(v as OutputFormat)}>
            <option value="json">JSON</option>
            <option value="typescript">TypeScript</option>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">
          <RefreshCw className="mr-2 h-4 w-4" />
          Generate
        </Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)} disabled={!result}>
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!result}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
      {outputPreview && (
        <div className="rounded-md border bg-background p-3">
          <code className="block break-all text-sm text-muted-foreground">{outputPreview}</code>
        </div>
      )}
    </div>
  )
}