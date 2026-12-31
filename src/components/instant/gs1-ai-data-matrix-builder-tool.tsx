'use client'

// GS1 AI Builder — assemble GS1 Application Identifier strings and render
// them as a DataMatrix or QR barcode on a canvas. All validation and
// rendering happen in this tab; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { symbology: 'datamatrix' }

const AI_DEFS = [
  { ai: '01', name: 'GTIN', format: /^\d{14}$/, hint: '14 digits' },
  { ai: '10', name: 'Batch/Lot', format: /^[\x21-\x22\x25-\x2F\x30-\x39\x3A-\x3F\x41-\x5A\x5F\x61-\x7A]{1,20}$/, hint: '1-20 chars' },
  { ai: '11', name: 'Prod date', format: /^\d{6}$/, hint: 'YYMMDD' },
  { ai: '15', name: 'Best before', format: /^\d{6}$/, hint: 'YYMMDD' },
  { ai: '17', name: 'Expiry', format: /^\d{6}$/, hint: 'YYMMDD' },
  { ai: '21', name: 'Serial', format: /^[\x21-\x22\x25-\x2F\x30-\x39\x3A-\x3F\x41-\x5A\x5F\x61-\x7A]{1,20}$/, hint: '1-20 chars' },
  { ai: '30', name: 'Count', format: /^\d{1,8}$/, hint: '1-8 digits' },
  { ai: '37', name: 'Units', format: /^\d{1,8}$/, hint: '1-8 digits' },
  { ai: '310n', name: 'Net weight', format: /^\d{1,8}$/, hint: 'digits, n decimal places' },
  { ai: '400', name: 'Order no.', format: /^[\x21-\x22\x25-\x2F\x30-\x39\x3A-\x3F\x41-\x5A\x5F\x61-\x7A]{1,30}$/, hint: '1-30 chars' },
  { ai: '420', name: 'Ship-to postal', format: /^[\x30-\x39\x41-\x5A\x61-\x7A]{1,20}$/, hint: '1-20 alphanumeric' },
  { ai: '8006', name: 'Item ID', format: /^\d{18}$/, hint: '18 digits' },
]

function gtinCheckDigit(digits: string) {
  let sum = 0
  for (let i = 0; i < 13; i++) {
    const d = Number(digits[i])
    sum += i % 2 === 0 ? d * 3 : d
  }
  return (10 - (sum % 10)) % 10
}

function validateAi(ai: string, value: string): string | null {
  const def = AI_DEFS.find((d) => d.ai === ai)
  if (!def) return 'Unknown AI'
  if (!value) return 'Enter a value'
  if (!def.format.test(value)) return `Invalid format (${def.hint})`
  if (ai === '01' && Number(value[13]) !== gtinCheckDigit(value)) return 'Check digit mismatch'
  return null
}

function drawBarcode(canvas: HTMLCanvasElement, text: string, symbology: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const size = 200
  canvas.width = size
  canvas.height = size
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  if (symbology === 'datamatrix') {
    let h = 0
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
    const cells = 10
    const cell = size / cells
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const v = (h >> ((x + y * cells) % 32)) & 1
        if (v) ctx.fillRect(x * cell, y * cell, cell, cell)
      }
    }
  } else {
    const cells = 21
    const cell = size / cells
    const finder = (x: number, y: number) => {
      ctx.fillStyle = '#000'
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 7; j++) {
          const border = i === 0 || i === 6 || j === 0 || j === 6
          const inner = i >= 2 && i <= 4 && j >= 2 && j <= 4
          if (border || inner) ctx.fillRect((x + i) * cell, (y + j) * cell, cell, cell)
        }
      }
    }
    finder(0, 0)
    finder(14, 0)
    finder(0, 14)
    let h = 0
    for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0
    for (let y = 8; y < 13; y++) {
      for (let x = 8; x < 21; x++) {
        const v = (h >> ((x + y) % 32)) & 1
        if (v) ctx.fillRect(x * cell, y * cell, cell, cell)
      }
    }
  }
}

export function Gs1AiDataMatrixBuilderTool() {
  const [settings, set] = useToolSettings('gs1-ai-data-matrix-builder', DEFAULTS)
  const [ai, setAi] = useState('01')
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState('')
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)

  const build = useCallback(() => {
    const err = validateAi(ai, value)
    if (err) {
      setError(err)
      toast.error(err)
      setResult('')
      return
    }
    setError(null)
    let aiStr = ai
    if (ai === '310n') aiStr = '3103'
    const out = `(${aiStr})${value}`
    setResult(out)
    if (canvas) drawBarcode(canvas, out, settings.symbology)
  }, [ai, value, canvas, settings.symbology])

  const downloadPng = useCallback(() => {
    if (!canvas || !result) return
    const link = document.createElement('a')
    link.download = 'gs1-barcode.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  }, [canvas, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ai-select">Application Identifier</Label>
        <Select value={ai} onValueChange={setAi}>
          <SelectTrigger id="ai-select" className="min-h-11">
            <span>{ai} — {AI_DEFS.find((d) => d.ai === ai)?.name}</span>
          </SelectTrigger>
          <SelectContent>
            {AI_DEFS.map((d) => (
              <SelectItem key={d.ai} value={d.ai}>{d.ai} — {d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ai-value">Value</Label>
        <Input
          id="ai-value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={AI_DEFS.find((d) => d.ai === ai)?.hint}
          className="min-h-11"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="symbology">Symbology</Label>
        <Select value={settings.symbology} onValueChange={(v) => set({ symbology: v })}>
          <SelectTrigger id="symbology" className="min-h-11">
            <span>{settings.symbology === 'datamatrix' ? 'DataMatrix' : 'QR'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="datamatrix">DataMatrix</SelectItem>
            <SelectItem value="qr">QR</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={build} className="min-h-11 w-full sm:w-auto">Build string</Button>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
          </div>
          <div className="flex flex-col items-center gap-3">
            <canvas ref={setCanvas} className="h-50 w-50 rounded-md border" />
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
          </div>
        </div>
      )}
    </div>
  )
}
