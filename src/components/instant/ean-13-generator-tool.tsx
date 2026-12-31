'use client'

// EAN-13 Generator — creates an EAN-13 barcode from a 12- or 13-digit number.
// Computes or verifies the check digit, draws guard bars and human-readable digits
// on a canvas, and exports as PNG. All local — no data leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'

const DEFAULTS = {}

const L_CODE = [
  [0, 0, 0, 1, 1, 0, 1], [0, 0, 1, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1],
  [0, 1, 1, 1, 1, 0, 1], [0, 1, 0, 0, 0, 1, 1], [0, 1, 1, 0, 0, 0, 1],
  [0, 1, 0, 1, 1, 1, 1], [0, 1, 1, 1, 0, 1, 1], [0, 1, 1, 0, 1, 1, 1],
  [0, 0, 0, 1, 0, 1, 1]
]
const G_CODE = [
  [0, 1, 0, 0, 1, 1, 1], [0, 1, 1, 0, 0, 1, 1], [0, 0, 1, 1, 0, 1, 1],
  [0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 1, 0, 1], [0, 1, 1, 1, 0, 0, 1],
  [0, 0, 0, 0, 1, 0, 1], [0, 0, 1, 0, 0, 0, 1], [0, 0, 0, 1, 0, 0, 1],
  [0, 0, 1, 0, 1, 1, 1]
]
const R_CODE = [
  [1, 1, 1, 0, 0, 1, 0], [1, 1, 0, 0, 1, 1, 0], [1, 1, 0, 1, 1, 0, 0],
  [1, 0, 0, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 0], [1, 0, 0, 1, 1, 1, 0],
  [1, 0, 1, 0, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0], [1, 0, 0, 1, 0, 0, 0],
  [1, 1, 1, 0, 1, 0, 0]
]
const PARITY = [
  [0, 0, 0, 0, 0, 0], [0, 1, 0, 1, 1, 1], [0, 1, 1, 0, 1, 1],
  [0, 1, 1, 1, 0, 1], [0, 1, 1, 1, 1, 0], [0, 0, 1, 1, 1, 1],
  [0, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0],
  [0, 0, 0, 0, 1, 0]
]

function computeCheckDigit(digits: string): number {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const d = digits.charCodeAt(i) - 48
    sum += i % 2 === 0 ? d : d * 3
  }
  return (10 - (sum % 10)) % 10
}

function encodeDigits(digits: string): number[] {
  const parity = PARITY[digits.charCodeAt(0) - 48]
  const bits: number[] = [1, 0, 1]
  for (let i = 1; i <= 6; i++) {
    const table = parity[i - 1] === 0 ? L_CODE : G_CODE
    bits.push(...table[digits.charCodeAt(i) - 48])
  }
  bits.push(0, 1, 0, 1, 0)
  for (let i = 7; i <= 12; i++) {
    bits.push(...R_CODE[digits.charCodeAt(i) - 48])
  }
  bits.push(1, 0, 1)
  return bits
}

function drawBarcode(canvas: HTMLCanvasElement, digits: string) {
  const scale = 2
  const moduleWidth = 2 * scale
  const height = 100 * scale
  const bits = encodeDigits(digits)
  const width = bits.length * moduleWidth
  canvas.width = width
  canvas.height = height + 24 * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000000'
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === 1) {
      ctx.fillRect(i * moduleWidth, 0, moduleWidth, height)
    }
  }
  ctx.font = `${12 * scale}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  const leftText = digits.slice(0, 1)
  const midText = digits.slice(1, 7)
  const rightText = digits.slice(7, 13)
  ctx.fillText(leftText, 10 * scale, height + 6 * scale)
  ctx.fillText(midText, 29 * scale, height + 6 * scale)
  ctx.fillText(rightText, 62 * scale, height + 6 * scale)
}

export function Ean13GeneratorTool() {
  const [value, setValue] = useState('')
  const [digits, setDigits] = useState<string | null>(null)
  const [warning, setWarning] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (digits && canvasRef.current) {
      drawBarcode(canvasRef.current, digits)
    }
  }, [digits])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 13)
    setValue(raw)
    setWarning('')
    if (raw.length === 12) {
      const cd = computeCheckDigit(raw)
      setDigits(raw + String(cd))
    } else if (raw.length === 13) {
      const cd = computeCheckDigit(raw.slice(0, 12))
      if (cd !== raw.charCodeAt(12) - 48) {
        setWarning(`Check digit ${raw[12]} is invalid — expected ${cd}.`)
      }
      setDigits(raw)
    } else {
      setDigits(null)
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (!digits || !canvasRef.current) {
      toast.error('Enter a valid 12- or 13-digit number first.')
      return
    }
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `ean-13-${digits}.png`)
    }, 'image/png')
  }, [digits])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your number never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ean-input">12- or 13-digit number</Label>
        <Input
          id="ean-input"
          inputMode="numeric"
          placeholder="e.g. 400638133393"
          value={value}
          onChange={handleChange}
          className="min-h-11 font-mono"
        />
      </div>
      {warning && (
        <p className="text-sm text-destructive">{warning}</p>
      )}
      {digits ? (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-md border bg-background p-3">
            <canvas ref={canvasRef} className="mx-auto" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter 12 digits to auto-compute the check digit, or 13 digits to verify it.
        </p>
      )}
    </div>
  )
}
