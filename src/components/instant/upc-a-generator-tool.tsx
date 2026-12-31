'use client'

// UPC-A Generator — draws a UPC-A barcode on a canvas from a 12-digit
// GTIN-12 value, validates the check digit, and allows PNG download.
// Everything runs locally in the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showDigits: true }

const DIGIT_PATTERNS: string[] = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
]
const LEFT_GUARD = '101'
const CENTER_GUARD = '01010'
const RIGHT_GUARD = '101'

export function UpcAGeneratorTool() {
  const [value, setValue] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('upc-a-generator', DEFAULTS)

  const computeCheckDigit = useCallback((digits: string): number => {
    let sum = 0
    for (let i = 0; i < digits.length; i++) {
      const d = parseInt(digits[i], 10)
      sum += i % 2 === 0 ? d * 3 : d
    }
    return (10 - (sum % 10)) % 10
  }, [])

  const validate = useCallback((raw: string): { digits: string; error: string } => {
    const cleaned = raw.replace(/\D/g, '')
    if (cleaned.length === 0) return { digits: '', error: 'Enter a UPC-A number.' }
    if (cleaned.length !== 11 && cleaned.length !== 12) {
      return { digits: '', error: 'UPC-A requires 11 or 12 digits.' }
    }
    if (cleaned.length === 12) {
      const expected = computeCheckDigit(cleaned.slice(0, 11))
      if (expected !== parseInt(cleaned[11], 10)) {
        return { digits: '', error: 'Check digit is invalid.' }
      }
    }
    return { digits: cleaned, error: '' }
  }, [computeCheckDigit])

  const drawBarcode = useCallback((digits: string) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const fullCode = digits.length === 11 ? digits + computeCheckDigit(digits) : digits
    const barWidth = 2
    const barHeight = 100
    const quietZone = 10
    const width = quietZone * 2 + (LEFT_GUARD.length + 6 * 10 + CENTER_GUARD.length + 6 * 10 + RIGHT_GUARD.length) * barWidth
    const height = barHeight + (settings.showDigits ? 20 : 0)

    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#000000'

    let pattern = LEFT_GUARD
    for (let i = 0; i < 6; i++) pattern += DIGIT_PATTERNS[parseInt(fullCode[i], 10)]
    pattern += CENTER_GUARD
    for (let i = 6; i < 12; i++) pattern += DIGIT_PATTERNS[parseInt(fullCode[i], 10)]
    pattern += RIGHT_GUARD

    let x = quietZone
    for (const bit of pattern) {
      if (bit === '1') ctx.fillRect(x, 0, barWidth, barHeight)
      x += barWidth
    }

    if (settings.showDigits) {
      ctx.font = '12px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(fullCode[0], quietZone + 4, height - 4)
      for (let i = 1; i <= 5; i++) {
        ctx.fillText(fullCode[i], quietZone + LEFT_GUARD.length * barWidth + (i - 1) * 14 + 7, height - 4)
      }
      for (let i = 6; i <= 11; i++) {
        ctx.fillText(fullCode[i], quietZone + LEFT_GUARD.length * barWidth + 60 + (i - 6) * 14 + 7, height - 4)
      }
      ctx.fillText(fullCode[11], width - quietZone - 4, height - 4)
    }
  }, [computeCheckDigit, settings.showDigits])

  const handleGenerate = useCallback(() => {
    const { digits, error } = validate(value)
    if (error) {
      toast.error(error)
      return
    }
    drawBarcode(digits)
  }, [value, validate, drawBarcode])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || canvas.width === 0) {
      toast.error('Generate a barcode first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) return
      downloadBlob(blob, 'upc-a-barcode.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The barcode is drawn on a canvas in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="upc-input">UPC-A number</Label>
        <Input
          id="upc-input"
          inputMode="numeric"
          placeholder="11 or 12 digits"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ''))}
          className="min-h-11"
        />
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.showDigits}
            onChange={(e) => set({ showDigits: e.target.checked })}
            className="h-4 w-4"
          />
          Show digits
        </label>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleGenerate} className="min-h-11 flex-1">Generate barcode</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">Download PNG</Button>
      </div>
      <canvas ref={canvasRef} className="mx-auto max-w-full rounded-md border border-border" />
    </div>
  )
}
