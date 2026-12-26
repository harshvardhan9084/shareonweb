'use client'

// Fake Data Generator — generates realistic fake names, emails, phones, and
// addresses entirely on-device using plain browser APIs.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const FIRST_NAMES = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen']
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin']
const STREETS = ['Main St', 'Oak Ave', 'Maple Dr', 'Cedar Ln', 'Pine Rd', 'Elm St', 'Washington Ave', 'Lakeview Dr', 'Hillcrest Rd', 'Sunset Blvd', 'Park Ave', 'Church St']
const CITIES = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville']
const STATES = ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'TX', 'CA', 'TX', 'CA', 'TX', 'FL']
const ZIP_CODES = ['10001', '90001', '60601', '77001', '85001', '19101', '78201', '92101', '75201', '95101', '78701', '32201']
const DOMAINS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'protonmail.com', 'icloud.com']

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generatePhone(): string {
  const area = randomInt(200, 999)
  const prefix = randomInt(200, 999)
  const line = randomInt(1000, 9999)
  return `(${area}) ${prefix}-${line}`
}

function generateRecord(index: number) {
  const first = randomItem(FIRST_NAMES)
  const last = randomItem(LAST_NAMES)
  const email = `${first.toLowerCase()}.${last.toLowerCase()}${randomInt(1, 99)}@${randomItem(DOMAINS)}`
  const streetNum = randomInt(1, 9999)
  const street = randomItem(STREETS)
  const cityIndex = randomInt(0, CITIES.length - 1)
  const city = CITIES[cityIndex]
  const state = STATES[cityIndex]
  const zip = ZIP_CODES[cityIndex]
  return {
    id: index + 1,
    name: `${first} ${last}`,
    email,
    phone: generatePhone(),
    address: `${streetNum} ${street}, ${city}, ${state} ${zip}`,
  }
}

export function FakeDataGeneratorTool() {
  const [count, setCount] = useState('10')
  const [format, setFormat] = useState('json')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const settings = useToolSettings('fake-data-generator-settings-v1', { count: '10', format: 'json' })

  const generate = useCallback(() => {
    const n = parseInt(count, 10)
    if (!n || isNaN(n) || n < 1) {
      toast.error('Enter a number between 1 and 100.')
      return
    }
    if (n > 100) {
      toast.error('Maximum is 100 records.')
      return
    }
    const records = Array.from({ length: n }, (_, i) => generateRecord(i))
    const output = format === 'csv' ? records.map(r => `${r.id},${r.name},${r.email},${r.phone},${r.address}`).join('\n') : JSON.stringify(records, null, 2)
    setResult(output)
  }, [count, format])

  const handleDownload = useCallback(() => {
    if (!result) return
    const ext = format === 'csv' ? 'csv' : 'json'
    const blob = new Blob([result], { type: format === 'csv' ? 'text/csv' : 'application/json' })
    downloadBlob(blob, safeFilename(`fake-data-${Date.now()}.${ext}`))
  }, [result, format])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="count">Number of records</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="format">Output format</Label>
          <Select id="format" value={format} onValueChange={setFormat}>
            <option value="json">JSON</option>
            <option value="csv">CSV</option>
          </Select>
        </div>
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate</Button>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
        </div>
      )}
    </div>
  )
}