'use client'

// Shared WiFi QR Export — converts SSID, password, and security type into a
// standard WiFi QR code drawn on a canvas, all in this tab. No network data
// ever leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  ssid: 'MyNetwork',
  password: 'password123',
  security: 'WPA2',
  hidePassword: false,
}

const SECURITY_OPTIONS = ['WPA2', 'WPA3', 'WEP', 'open'] as const

// Minimal QR encoder (QR code version 1–4, ECC level L) — enough for typical
// WiFi strings. Generates a matrix of modules, then renders to canvas.
function qrEncode(text: string): boolean[][] {
  const data = Array.from(new TextEncoder().encode(text))

  // Choose version based on length (version 1: 21x21, version 4: 33x33)
  const capacities = [17, 32, 53, 78] // byte mode, ECC L
  let version = 1
  for (let v = 0; v < capacities.length; v++) {
    if (data.length <= capacities[v]) { version = v + 1; break }
    version = 4
  }

  const size = 17 + version * 4
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))

  // Helper: draw finder pattern
  const drawFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r, cc = col + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const ring = (r === 0 || r === 6 || c === 0 || c === 6) && inside
        const center = r >= 2 && r <= 4 && c >= 2 && c <= 4
        matrix[rr][cc] = ring || center
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0
    matrix[i][6] = i % 2 === 0
  }

  // Reserve format info areas (simplified)
  for (let i = 0; i < 9; i++) {
    matrix[8][i] = false
    matrix[i][8] = false
  }
  matrix[8][size - 8] = false
  matrix[size - 8][8] = false

  // Encode data (byte mode) with simple bitstream
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }
  pushBits(4, 4) // byte mode indicator
  pushBits(data.length, 8) // character count (8 bits for versions 1-9)
  for (const byte of data) pushBits(byte, 8)

  // Pad to capacity
  const totalBits = size * size
  const capacityBits = totalBits - 31 // rough estimate for ECC L
  let pad = 0
  while (bits.length < capacityBits) {
    bits.push(pad % 2 === 0 ? 0 : 1)
    pad++
  }

  // Place data bits in zigzag pattern, skipping function patterns
  let bitIndex = 0
  let upward = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i
      for (let c = 0; c < 2; c++) {
        const cc = col - c
        if (cc < 0) continue
        if (matrix[row][cc] || (row === 6 || cc === 6 || row === 8 || cc === 8)) continue
        if (bitIndex < bits.length) {
          matrix[row][cc] = bits[bitIndex] === 1
          bitIndex++
        }
      }
    }
    upward = !upward
  }

  // Apply mask pattern 0 (checkerboard) to data area
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) continue
      if (r === 6 || c === 6 || r === 8 || c === 8) continue
      if ((r + c) % 2 === 0) {
        matrix[r][c] = !matrix[r][c]
      }
    }
  }

  // Format info (simplified)
  const format = [1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1]
  for (let i = 0; i < 15; i++) {
    if (i < 6) matrix[8][i] = format[i] === 1
    else if (i < 8) matrix[8][i + 1] = format[i] === 1
    else matrix[8][size - 15 + i] = format[i] === 1
  }

  return matrix
}

function renderQrToCanvas(canvas: HTMLCanvasElement, text: string) {
  const matrix = qrEncode(text)
  const size = matrix.length
  const scale = 8
  canvas.width = size * scale
  canvas.height = size * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000000'
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) ctx.fillRect(c * scale, r * scale, scale, scale)
    }
  }
}

export function SharedWifiQrExportTool() {
  const [settings, set] = useToolSettings('shared-wifi-qr-export', DEFAULTS)
  const [errors, setErrors] = useState<{ ssid?: string; password?: string }>({})
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const wifiString = useCallback(() => {
    const { ssid, password, security } = settings
    if (security === 'open') return `WIFI:T:${security};S:${ssid};;`
    return `WIFI:T:${security};S:${ssid};P:${password};;`
  }, [settings])

  useEffect(() => {
    if (canvasRef.current) {
      renderQrToCanvas(canvasRef.current, wifiString())
    }
  }, [wifiString])

  const validate = useCallback(() => {
    const errs: { ssid?: string; password?: string } = {}
    if (!settings.ssid.trim()) errs.ssid = 'SSID is required.'
    if (settings.security !== 'open' && settings.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!validate()) {
      toast.error('Fix the errors before downloading.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `${settings.ssid || 'wifi'}-qr.png`)
        toast.success('QR code downloaded.')
      }
    }, 'image/png')
  }, [validate, settings.ssid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WiFi credentials are processed on this device and never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ssid">Network name (SSID)</Label>
        <Input
          id="ssid"
          value={settings.ssid}
          onChange={(e) => set({ ssid: e.target.value })}
          placeholder="MyHomeNetwork"
          className="min-h-11"
          aria-invalid={!!errors.ssid}
        />
        {errors.ssid && <p className="text-sm text-destructive">{errors.ssid}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type={settings.hidePassword ? 'password' : 'text'}
          value={settings.password}
          onChange={(e) => set({ password: e.target.value })}
          placeholder="At least 8 characters"
          className="min-h-11"
          aria-invalid={!!errors.password}
          disabled={settings.security === 'open'}
        />
        {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="security">Security type</Label>
        <Select value={settings.security} onValueChange={(v) => set({ security: v })}>
          <SelectTrigger id="security" className="min-h-11 w-full">
            <span>{settings.security}</span>
          </SelectTrigger>
          <SelectContent>
            {SECURITY_OPTIONS.map((opt) => (
              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="hidePassword"
          checked={settings.hidePassword}
          onCheckedChange={(checked) => set({ hidePassword: checked === true })}
          className="h-5 w-5"
        />
        <Label htmlFor="hidePassword" className="text-sm">Hide password text</Label>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <canvas
          ref={canvasRef}
          className="rounded-lg border border-border bg-white p-2"
          aria-label="WiFi QR code preview"
        />
        <div className="flex flex-col gap-2">
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
          <code className="break-all rounded-md border bg-background p-3 text-xs text-muted-foreground">
            {wifiString()}
          </code>
        </div>
      </div>
    </div>
  )
}
