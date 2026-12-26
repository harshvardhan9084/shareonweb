'use client'

// Delivery Note Maker — create a printable delivery note with item counts and
// signature lines. Everything runs in the browser; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileText, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, safeFilename, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Item {
  id: number
  name: string
  qty: string
}

let nextId = 1

export function DeliveryNoteTool() {
  const settings = useToolSettings('sow-delivery-note-settings-v1', {
    company: '',
    customer: '',
    note: '',
    items: [{ id: 0, name: '', qty: '1' }],
    noteNumber: '',
  })

  const [company, setCompany] = useState(settings.company)
  const [customer, setCustomer] = useState(settings.customer)
  const [note, setNote] = useState(settings.note)
  const [items, setItems] = useState<Item[]>(settings.items)
  const [noteNumber, setNoteNumber] = useState(settings.noteNumber)
  const date = todayYMD()

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, { id: nextId++, name: '', qty: '1' }])
  }, [])

  const updateItem = useCallback((id: number, field: 'name' | 'qty', value: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)))
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const validItems = useMemo(() => items.filter((it) => it.name.trim() && it.qty.trim()), [items])

  const escapeHtml = useCallback((s: string) => {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }, [])

  const run = useCallback(() => {
    if (!company.trim()) {
      toast.error('Company name is required.')
      return
    }
    if (!customer.trim()) {
      toast.error('Customer name is required.')
      return
    }
    if (validItems.length === 0) {
      toast.error('Add at least one item with a quantity.')
      return
    }

    const num = noteNumber.trim() || `DN-${date.replace(/-/g, '')}-${String(Math.floor(Math.random() * 900) + 100)}`
    setNoteNumber(num)

    const rows = validItems
      .map((it, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(it.name)}</td><td>${escapeHtml(it.qty)}</td></tr>`)
      .join('')

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body { font-family: Arial, sans-serif; margin: 40px; color: #111; }
      h1 { font-size: 24px; margin-bottom: 4px; }
      .meta { display: flex; justify-content: space-between; margin-bottom: 24px; font-size: 14px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
      th, td { border: 1px solid #999; padding: 8px; text-align: left; font-size: 14px; }
      th { background: #f5f5f5; }
      .sig { display: flex; justify-content: space-between; margin-top: 48px; font-size: 14px; }
      .sig div { width: 40%; }
      .sig-line { border-top: 1px solid #333; margin-top: 40px; padding-top: 4px; }
      .note { margin-top: 24px; font-size: 13px; white-space: pre-wrap; }
    </style></head><body>
      <h1>Delivery Note</h1>
      <div class="meta">
        <div><strong>${escapeHtml(company)}</strong><br>Date: ${date}</div>
        <div style="text-align:right"><strong>Customer:</strong> ${escapeHtml(customer)}<br>Note #: ${escapeHtml(num)}</div>
      </div>
      <table><thead><tr><th>#</th><th>Item</th><th>Qty</th></tr></thead><tbody>${rows}</tbody></table>
      ${note ? `<div class="note"><strong>Notes:</strong><br>${escapeHtml(note)}</div>` : ''}
      <div class="sig">
        <div class="sig-line">Delivered by (signature)</div>
        <div class="sig-line">Received by (signature)</div>
      </div>
    </body></html>`

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    downloadBlob(blob, safeFilename(`delivery-note-${num}.html`))
    toast.success('Delivery note generated.')
  }, [company, customer, note, noteNumber, validItems, date, escapeHtml])

  const print = useCallback(() => {
    if (!company.trim() || !customer.trim() || validItems.length === 0) {
      toast.error('Fill in company, customer, and at least one item.')
      return
    }
    const w = window.open('', '_blank')
    if (!w) {
      toast.error('Popup blocked. Please allow popups to print.')
      return
    }
    const num = noteNumber.trim() || `DN-${date.replace(/-/g, '')}-${String(Math.floor(Math.random() * 900) + 100)}`
    const rows = validItems
      .map((it, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(it.name)}</td><td>${escapeHtml(it.qty)}</td></tr>`)
      .join('')
    w.document.write(`<!DOCTYPE html><html><head><title>Delivery Note</title><style>
      body { font-family: Arial, sans-serif; margin: 40px; color: #111; }
      h1 { font-size: 24px; margin-bottom: 4px; }
      .meta { display: flex; justify-content: space-between; margin-bottom: 24px; font-size: 14px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
      th, td { border: 1px solid #999; padding: 8px; text-align: left; font-size: 14px; }
      th { background: #f5f5f5; }
      .sig { display: flex; justify-content: space-between; margin-top: 48px; font-size: 14px; }
      .sig div { width: 40%; }
      .sig-line { border-top: 1px solid #333; margin-top: 40px; padding-top: 4px; }
      .note { margin-top: 24px; font-size: 13px; white-space: pre-wrap; }
    </style></head><body>
      <h1>Delivery Note</h1>
      <div class="meta">
        <div><strong>${escapeHtml(company)}</strong><br>Date: ${date}</div>
        <div style="text-align:right"><strong>Customer:</strong> ${escapeHtml(customer)}<br>Note #: ${escapeHtml(num)}</div>
      </div>
      <table><thead><tr><th>#</th><th>Item</th><th>Qty</th></tr></thead><tbody>${rows}</tbody></table>
      ${note ? `<div class="note"><strong>Notes:</strong><br>${escapeHtml(note)}</div>` : ''}
      <div class="sig">
        <div class="sig-line">Delivered by (signature)</div>
        <div class="sig-line">Received by (signature)</div>
      </div>
    </body></html>`)
    w.document.close()
    w.focus()
    w.print()
  }, [company, customer, note, noteNumber, validItems, date, escapeHtml])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="company">Your company</Label>
          <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer">Customer</Label>
          <Input id="customer" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Jane Doe" className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="noteNumber">Note number (optional)</Label>
        <Input id="noteNumber" value={noteNumber} onChange={(e) => setNoteNumber(e.target.value)} placeholder={`Auto: DN-${date.replace(/-/g, '')}-XXX`} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Items</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>
            <Plus className="mr-1 h-4 w-4" /> Add item
          </Button>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={it.name}
                onChange={(e) => updateItem(it.id, 'name', e.target.value)}
                placeholder="Item name"
                aria-label={`Item ${it.id + 1} name`}
                className="min-h-11 flex-1"
              />
              <Input
                value={it.qty}
                onChange={(e) => updateItem(it.id, 'qty', e.target.value)}
                placeholder="Qty"
                aria-label={`Item ${it.id + 1} quantity`}
                className="min-h-11 w-full sm:w-20"
              />
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11 self-end sm:self-auto" onClick={() => removeItem(it.id)} aria-label={`Remove item ${it.id + 1}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="note">Notes (optional)</Label>
        <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Any special instructions…" className="min-h-11" />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={print} className="min-h-11 flex-1">
          <Printer className="mr-2 h-4 w-4" /> Print
        </Button>
        <Button variant="outline" onClick={run} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download HTML
        </Button>
      </div>
      <div className="flex items-center gap-2 rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
        <FileText className="h-4 w-4 shrink-0" />
        <span>The printed note includes signature lines for both the deliverer and the receiver.</span>
      </div>
    </div>
  )
}