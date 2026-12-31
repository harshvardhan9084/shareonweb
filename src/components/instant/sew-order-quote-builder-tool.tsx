'use client'

// Sewing Quote Builder — creates a professional, itemized quote for custom
// sewing projects. All calculations and document generation happen on-device
// using browser APIs; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  projectType: 'Garment',
  pieces: 1,
  laborHours: 4,
  laborRate: 35,
  fabricCost: 20,
  threadCost: 3,
  notionsCost: 5,
  marginPercent: 20,
  notes: '',
  extras: [] as { name: string; qty: number; price: number }[],
}

const PROJECT_TYPES = ['Garment', 'Quilt', 'Alteration', 'Costume', 'Home Décor', 'Other']

export function SewOrderQuoteBuilderTool() {
  const [settings, set] = useToolSettings('sew-order-quote-builder', DEFAULTS)
  const [extraName, setExtraName] = useState('')
  const [extraQty, setExtraQty] = useState(1)
  const [extraPrice, setExtraPrice] = useState(0)

  const laborCost = settings.laborHours * settings.laborRate
  const materialsCost = settings.fabricCost + settings.threadCost + settings.notionsCost
  const extrasCost = settings.extras.reduce((sum, e) => sum + e.qty * e.price, 0)
  const subtotal = laborCost + materialsCost + extrasCost
  const margin = subtotal * (settings.marginPercent / 100)
  const total = subtotal + margin

  const addExtra = useCallback(() => {
    if (!extraName.trim()) {
      toast.error('Enter a name for the extra.')
      return
    }
    if (extraQty <= 0 || extraPrice < 0) {
      toast.error('Quantity must be positive and price cannot be negative.')
      return
    }
    set({ extras: [...settings.extras, { name: extraName.trim(), qty: extraQty, price: extraPrice }] })
    setExtraName('')
    setExtraQty(1)
    setExtraPrice(0)
  }, [extraName, extraQty, extraPrice, settings.extras, set])

  const removeExtra = useCallback((index: number) => {
    set({ extras: settings.extras.filter((_, i) => i !== index) })
  }, [settings.extras, set])

  const buildHtml = useCallback(() => {
    const date = new Date().toLocaleDateString()
    const extrasRows = settings.extras
      .map((e) => `<tr><td>${e.name.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] || c))}</td><td>${e.qty}</td><td>$${e.price.toFixed(2)}</td><td>$${(e.qty * e.price).toFixed(2)}</td></tr>`)
      .join('')
    const safeNotes = settings.notes.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] || c)).replace(/\n/g, '<br>')
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Sewing Quote — ${settings.projectType}</title>
<style>body{font-family:Georgia,serif;max-width:700px;margin:40px auto;padding:0 20px;color:#1a1a1a}h1{font-size:24px;border-bottom:2px solid #333;padding-bottom:8px}.meta{color:#555;margin-bottom:24px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{padding:8px;text-align:left;border-bottom:1px solid #ddd}th{background:#f5f5f5}.total{font-weight:bold;font-size:18px;margin-top:16px}.notes{margin-top:24px;padding:12px;background:#fafafa;border-left:3px solid #333}.sig{margin-top:48px;border-top:1px solid #ccc;padding-top:8px;font-size:14px;color:#555}</style></head><body>
<h1>Sewing Quote — ${settings.projectType}</h1>
<div class="meta">Date: ${date} • Pieces: ${settings.pieces}</div>
<table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>
<tr><td>Labor (${settings.laborHours} hrs)</td><td>${settings.pieces}</td><td>$${settings.laborRate.toFixed(2)}/hr</td><td>$${laborCost.toFixed(2)}</td></tr>
<tr><td>Fabric</td><td>—</td><td>—</td><td>$${settings.fabricCost.toFixed(2)}</td></tr>
<tr><td>Thread</td><td>—</td><td>—</td><td>$${settings.threadCost.toFixed(2)}</td></tr>
<tr><td>Notions</td><td>—</td><td>—</td><td>$${settings.notionsCost.toFixed(2)}</td></tr>
${extrasRows}
</tbody></table>
<div>Subtotal: $${subtotal.toFixed(2)}</div>
<div>Margin (${settings.marginPercent}%): $${margin.toFixed(2)}</div>
<div class="total">Total: $${total.toFixed(2)}</div>
${settings.notes ? `<div class="notes"><strong>Notes:</strong><br>${safeNotes}</div>` : ''}
<div class="sig">Signature: ______________________ Date: ____________</div>
</body></html>`
  }, [settings, laborCost, subtotal, margin, total])

  const downloadHtml = useCallback(() => {
    const blob = new Blob([buildHtml()], { type: 'text/html' })
    downloadBlob(blob, safeFilename(`sewing-quote-${settings.projectType.toLowerCase()}`, 'sewing-quote.html'))
  }, [buildHtml, settings.projectType])

  const downloadPdf = useCallback(() => {
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Use HTML download instead.')
      return
    }
    win.document.write(buildHtml())
    win.document.close()
    win.focus()
    win.print()
  }, [buildHtml])

  const copyText = useCallback(async () => {
    const lines = [
      `SEWING QUOTE — ${settings.projectType}`,
      `Date: ${new Date().toLocaleDateString()} | Pieces: ${settings.pieces}`,
      '',
      `Labor (${settings.laborHours} hrs @ $${settings.laborRate}/hr): $${laborCost.toFixed(2)}`,
      `Fabric: $${settings.fabricCost.toFixed(2)}`,
      `Thread: $${settings.threadCost.toFixed(2)}`,
      `Notions: $${settings.notionsCost.toFixed(2)}`,
      ...settings.extras.map((e) => `${e.name} (x${e.qty}): $${(e.qty * e.price).toFixed(2)}`),
      '',
      `Subtotal: $${subtotal.toFixed(2)}`,
      `Margin (${settings.marginPercent}%): $${margin.toFixed(2)}`,
      `TOTAL: $${total.toFixed(2)}`,
    ]
    if (settings.notes) lines.push('', `Notes: ${settings.notes}`)
    lines.push('', 'Signature: ______________________')
    await copyWithFeedback(lines.join('\n'))
  }, [settings, laborCost, subtotal, margin, total])

  const quoteFiles = useMemo(() => [
    { name: 'quote.html', blob: new Blob([buildHtml()], { type: 'text/html' }) },
  ], [buildHtml])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays on this device — no uploads, no servers." />

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="project-type">Project type</Label>
            <Select value={settings.projectType} onValueChange={(v) => set({ projectType: v })}>
              <SelectTrigger id="project-type" className="min-h-11">
                <span>{settings.projectType}</span>
              </SelectTrigger>
              <SelectContent>
                {PROJECT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pieces">Number of pieces</Label>
            <Input id="pieces" type="number" min="1" value={settings.pieces} onChange={(e) => set({ pieces: Math.max(1, Number(e.target.value)) })} className="min-h-11" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="labor-hours">Labor hours</Label>
            <Input id="labor-hours" type="number" min="0" step="0.5" value={settings.laborHours} onChange={(e) => set({ laborHours: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="labor-rate">Labor rate ($/hr)</Label>
            <Input id="labor-rate" type="number" min="0" step="0.5" value={settings.laborRate} onChange={(e) => set({ laborRate: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="margin">Margin (%)</Label>
            <Input id="margin" type="number" min="0" max="200" value={settings.marginPercent} onChange={(e) => set({ marginPercent: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="fabric">Fabric cost ($)</Label>
            <Input id="fabric" type="number" min="0" step="0.5" value={settings.fabricCost} onChange={(e) => set({ fabricCost: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="thread">Thread cost ($)</Label>
            <Input id="thread" type="number" min="0" step="0.5" value={settings.threadCost} onChange={(e) => set({ threadCost: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notions">Notions cost ($)</Label>
            <Input id="notions" type="number" min="0" step="0.5" value={settings.notionsCost} onChange={(e) => set({ notionsCost: Math.max(0, Number(e.target.value)) })} className="min-h-11" />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border p-4">
        <h3 className="mb-3 text-sm font-semibold">Per-piece extras</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input placeholder="Extra name" value={extraName} onChange={(e) => setExtraName(e.target.value)} className="min-h-11" />
          <Input type="number" min="1" placeholder="Qty" value={extraQty} onChange={(e) => setExtraQty(Math.max(1, Number(e.target.value)))} className="min-h-11" />
          <Input type="number" min="0" step="0.5" placeholder="Price ($)" value={extraPrice} onChange={(e) => setExtraPrice(Math.max(0, Number(e.target.value)))} className="min-h-11" />
          <Button onClick={addExtra} className="min-h-11">Add extra</Button>
        </div>
        {settings.extras.length > 0 && (
          <ul className="mt-3 space-y-2">
            {settings.extras.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded border border-border px-3 py-2 text-sm">
                <span className="flex-1">{e.name} × {e.qty}</span>
                <span className="font-medium">${(e.qty * e.price).toFixed(2)}</span>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeExtra(i)}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <h3 className="mb-2 text-sm font-semibold">Price breakdown</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>Labor</span><span>${laborCost.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Materials (fabric + thread + notions)</span><span>${materialsCost.toFixed(2)}</span></div>
          {settings.extras.length > 0 && (
            <div className="flex justify-between"><span>Extras</span><span>${extrasCost.toFixed(2)}</span></div>
          )}
          <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Margin ({settings.marginPercent}%)</span><span>${margin.toFixed(2)}</span></div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span><span>${total.toFixed(2)}</span></div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (shown on quote)</Label>
        <Textarea id="notes" rows={3} placeholder="Payment terms, turnaround, etc." value={settings.notes} onChange={(e) => set({ notes: e.target.value })} className="min-h-11" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={downloadHtml} className="min-h-11">Download HTML</Button>
        <Button variant="outline" onClick={downloadPdf} className="min-h-11">Print / PDF</Button>
        <Button variant="outline" onClick={copyText} className="min-h-11">Copy text</Button>
      </div>
    </div>
  )
}
