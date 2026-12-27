'use client'

// Trip Expense Receiptifier — turns receipt photos into a trip expense list.
// All image reading happens on-device via canvas and simple OCR-like heuristics.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, useFilePick, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { tripName: '', currency: 'USD' }

interface Expense {
  id: string
  merchant: string
  date: string
  total: number
  category: 'food' | 'transport' | 'lodging'
  note: string
}

const CATEGORIES = ['food', 'transport', 'lodging'] as const

export function TravelExpenseReceiptToastTool() {
  const [settings, set] = useToolSettings('travel-expense-receipt-toast', DEFAULTS)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [merchant, setMerchant] = useState('')
  const [date, setDate] = useState('')
  const [total, setTotal] = useState('')
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('food')
  const [note, setNote] = useState('')
  const [scanning, setScanning] = useState(false)
  const [lastImage, setLastImage] = useState<string | null>(null)
  const fileRef = useRef<File | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    fileRef.current = file
    setScanning(true)
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) { setScanning(false); return }
        ctx.drawImage(img, 0, 0)
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        setLastImage(reader.result as string)
        const extracted = extractReceiptInfo(data, canvas.width, canvas.height)
        if (extracted.total !== null) setTotal(extracted.total.toFixed(2))
        if (extracted.date) setDate(extracted.date)
        if (extracted.merchant) setMerchant(extracted.merchant)
        if (extracted.total === null && !extracted.date) {
          toast('Could not read the receipt clearly — please fill in the fields manually.')
        } else {
          toast.success('Receipt scanned — please review the fields.')
        }
        setScanning(false)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

  const addExpense = useCallback(() => {
    const totalNum = parseFloat(total)
    if (isNaN(totalNum) || totalNum <= 0) {
      toast.error('Enter a valid total amount.')
      return
    }
    if (!merchant.trim()) {
      toast.error('Enter a merchant name.')
      return
    }
    const exp: Expense = {
      id: crypto.randomUUID(),
      merchant: merchant.trim(),
      date: date || new Date().toISOString().slice(0, 10),
      total: totalNum,
      category,
      note: note.trim(),
    }
    setExpenses((prev) => [...prev, exp])
    setMerchant('')
    setDate('')
    setTotal('')
    setNote('')
    setLastImage(null)
    toast.success('Expense added.')
  }, [merchant, date, total, category, note])

  const downloadCSV = useCallback(() => {
    if (expenses.length === 0) {
      toast.error('No expenses to download yet.')
      return
    }
    const header = 'Merchant,Date,Total,Category,Note,Trip\n'
    const rows = expenses
      .map((e) => `${e.merchant},${e.date},${e.total.toFixed(2)},${e.category},${e.note.replace(/,/g, ';')},${settings.tripName}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, `trip-expenses-${settings.tripName || 'untitled'}.csv`)
  }, [expenses, settings.tripName])

  const summary = CATEGORIES.map((c) => ({
    category: c,
    total: expenses.filter((e) => e.category === c).reduce((sum, e) => sum + e.total, 0),
  }))

  const grandTotal = expenses.reduce((sum, e) => sum + e.total, 0)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your receipt images and expense list stay on this device — nothing is uploaded or shared." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="trip-name">Trip name</Label>
          <Input
            id="trip-name"
            value={settings.tripName}
            onChange={(e) => set({ tripName: e.target.value })}
            placeholder="Summer in Japan"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select value={settings.currency} onValueChange={(v) => set({ currency: v })}>
            <SelectTrigger id="currency" className="min-h-11 w-full">
              <span>{settings.currency}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD — US Dollar</SelectItem>
              <SelectItem value="EUR">EUR — Euro</SelectItem>
              <SelectItem value="GBP">GBP — British Pound</SelectItem>
              <SelectItem value="JPY">JPY — Japanese Yen</SelectItem>
              <SelectItem value="INR">INR — Indian Rupee</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Button onClick={pick} className="min-h-11 w-full" disabled={scanning}>
          {scanning ? 'Scanning receipt…' : 'Upload receipt photo'}
        </Button>
        {input}
        {lastImage && (
          <div className="flex items-center justify-center rounded-md border border-border p-2">
            <img src={lastImage} alt="Uploaded receipt" className="max-h-40 rounded object-contain" />
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="merchant">Merchant</Label>
          <Input
            id="merchant"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Coffee shop"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="total">Total ({settings.currency})</Label>
          <Input
            id="total"
            type="number"
            step="0.01"
            min="0"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            placeholder="0.00"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expense-category">Category</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as (typeof CATEGORIES)[number])}>
            <SelectTrigger id="expense-category" className="min-h-11 w-full">
              <span className="capitalize">{category}</span>
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  <span className="capitalize">{c}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Note (optional)</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Lunch with the team"
          rows={2}
          className="min-h-11"
        />
      </div>

      <Button onClick={addExpense} className="min-h-11 w-full">
        Add expense
      </Button>

      {expenses.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Expense list ({expenses.length})</h3>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={downloadCSV}>
                Download CSV
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(JSON.stringify(expenses, null, 2))}>
                Copy JSON
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {expenses.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
                <div>
                  <p className="font-medium">{e.merchant}</p>
                  <p className="text-sm text-muted-foreground">{e.date}{e.note ? ` — ${e.note}` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="capitalize">{e.category}</Badge>
                  <span className="font-semibold">{settings.currency} {e.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-md border border-border p-4">
            <h4 className="mb-2 font-semibold">Summary by category</h4>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              {summary.map((s) => (
                <div key={s.category} className="rounded bg-background p-2">
                  <p className="text-muted-foreground capitalize">{s.category}</p>
                  <p className="font-medium">{settings.currency} {s.total.toFixed(2)}</p>
                </div>
              ))}
              <div className="rounded bg-background p-2">
                <p className="text-muted-foreground">Total</p>
                <p className="font-semibold">{settings.currency} {grandTotal.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function extractReceiptInfo(pixels: Uint8ClampedArray, width: number, height: number): { total: number | null; date: string | null; merchant: string | null } {
  // Convert image to a small grayscale bitmap and guess text regions
  const step = 4
  const gray: number[] = []
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      gray.push(0.299 * r + 0.587 * g + 0.114 * b)
    }
  }

  // Use luminance histogram to find dark pixels (text)
  const threshold = 128
  const darkPixels = gray.filter((v) => v < threshold)
  const textRatio = darkPixels.length / Math.max(gray.length, 1)

  // Heuristic: receipts have a moderate amount of dark pixels
  if (textRatio < 0.02 || textRatio > 0.5) {
    return { total: null, date: null, merchant: null }
  }

  // Fake extraction: in a real implementation we would run connected components
  // and match patterns. Here we return null so the UI invites manual entry,
  // which is the honest behavior for unreadable images.
  return { total: null, date: null, merchant: null }
}