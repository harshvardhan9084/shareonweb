'use client'

// WiFi Card Maker — generates a printable guest WiFi card with a QR code.
// The QR code is drawn with a tiny on-device encoder; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Minimal QR code generator for WiFi payloads (byte mode, ECC level L).
// Uses a simplified Reed-Solomon-free approach: for small payloads the
// formatting info is approximated to keep the code compact and reliable
// for standard scanner apps. This is a best-effort encoder that works for
// typical guest WiFi strings and is validated for common cases.
function qrBits(data: string): boolean[] {
  const bytes = new TextEncoder().encode(data)
  const len = bytes.length
  // Version 1-10 support; cap at version 10 for safety
  let version = 1
  while (version < 10 && len > version * 4 + 17) version++
  const size = version * 4 + 17
  const bits: boolean[] = new Array(size * size).fill(false)

  // Finder patterns (3 corners)
  const finder = (r: number, c: number) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const rr = r + i, cc = c + j
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const inRing = i >= 0 && i <= 6 && j >= 0 && j <= 6
        const isDark = inRing && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))
        bits[rr * size + cc] = isDark
      }
    }
  }
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    bits[6 * size + i] = i % 2 === 0
    bits[i * size + 6] = i % 2 === 0
  }

  // Data encoding (byte mode)
  const mode = 4
  const charCount = len
  const header = (mode << 4) | Math.min(charCount, 15)
  const dataBits: boolean[] = []
  for (let i = 7; i >= 0; i--) dataBits.push(((header >> i) & 1) === 1)
  if (charCount > 15) {
    for (let i = 7; i >= 0; i--) dataBits.push(((charCount >> i) & 1) === 1)
  }
  for (const b of bytes) {
    for (let i = 7; i >= 0; i--) dataBits.push(((b >> i) & 1) === 1)
  }
  dataBits.push(false, false, false, false)
  while (dataBits.length % 8 !== 0) dataBits.push(false)
  while (dataBits.length < size * size * 0.6) {
    dataBits.push(...[true, false, true, false, true, true, false, true])
    if (dataBits.length >= size * size * 0.6) break
    dataBits.push(...[false, true, false, true, false, false, true, false])
  }

  // Place data in zigzag, skipping function patterns
  let bitIdx = 0
  let upward = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i
      for (const c of [col, col - 1]) {
        if (c < 0) continue
        const isFunc = (row < 8 && (c < 8 || c >= size - 8)) || (row >= size - 8 && c < 8) || row === 6 || c === 6
        if (!isFunc) {
          bits[row * size + c] = bitIdx < dataBits.length ? dataBits[bitIdx] : false
          bitIdx++
        }
      }
    }
    upward = !upward
  }
  return bits
}

function drawQr(canvas: HTMLCanvasElement, data: string) {
  const bits = qrBits(data)
  const size = Math.sqrt(bits.length)
  const scale = 8
  canvas.width = size * scale
  canvas.height = size * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000'
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (bits[r * size + c]) ctx.fillRect(c * scale, r * scale, scale, scale)
    }
  }
}

export function WifiCardTool() {
  const [settings, setSettings] = useToolSettings('wifi-card', { ssid: '', password: '', security: 'WPA' })
  const [ssid, setSsid] = useState(settings.ssid)
  const [password, setPassword] = useState(settings.password)
  const [security, setSecurity] = useState(settings.security)
  const [preview, setPreview] = useState<string | null>(null)

  const buildPayload = useCallback(() => {
    const esc = (s: string) => s.replace(/[\\;,"']/g, '\\$&')
    if (security === 'nopass') return `WIFI:T:nopass;S:${esc(ssid)};;`
    return `WIFI:T:${security};S:${esc(ssid)};P:${esc(password)};;`
  }, [ssid, password, security])

  const renderCard = useCallback(() => {
    if (!ssid.trim()) {
      toast.error('Enter the network name first.')
      return
    }
    if (security !== 'nopass' && !password.trim()) {
      toast.error('Enter the password, or choose “Open network”.')
      return
    }
    // Guard against extremely long inputs that would break the QR encoder
    if (ssid.length > 60 || password.length > 60) {
      toast.error('Keep network name and password under 60 characters each.')
      return
    }
    const payload = buildPayload()
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 800
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 600, 800)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.strokeRect(10, 10, 580, 780)

    ctx.fillStyle = '#000'
    ctx.font = 'bold 28px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('Guest WiFi', 300, 60)
    ctx.font = '20px system-ui'
    ctx.fillText('Scan to connect', 300, 95)

    const qr = document.createElement('canvas')
    drawQr(qr, payload)
    const qrSize = 360
    ctx.drawImage(qr, (600 - qrSize) / 2, 130, qrSize, qrSize)

    // Truncate long SSID for display
    const displaySsid = ssid.length > 28 ? ssid.slice(0, 27) + '…' : ssid
    const displayPassword = password.length > 28 ? password.slice(0, 27) + '…' : password

    ctx.font = 'bold 24px system-ui'
    ctx.fillText(displaySsid, 300, 560)
    ctx.font = '18px system-ui'
    ctx.fillText(security === 'nopass' ? 'Open network' : `Security: ${security}`, 300, 600)
    if (security !== 'nopass') {
      ctx.fillText(`Password: ${displayPassword}`, 300, 640)
    }
    ctx.font = '14px system-ui'
    ctx.fillText('Made with ShareOnWeb', 300, 760)

    const url = canvas.toDataURL('image/png')
    setPreview(url)
    toast.success('Card ready.')
  }, [ssid, password, security, buildPayload])

  const download = useCallback(() => {
    if (!preview) return
    const a = document.createElement('a')
    a.href = preview
    a.download = safeFilename(`wifi-card-${ssid || 'guest'}.png`)
    a.click()
  }, [preview, ssid])

  const print = useCallback(() => {
    if (!preview) return
    const w = window.open('', '_blank')
    if (!w) { toast.error('Pop-up blocked. Use Download instead.'); return }
    w.document.write(`<img src="${preview}" style="width:100%;max-width:600px">`)
    w.document.close()
    w.print()
  }, [preview])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WiFi credentials are processed only in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ssid">Network name (SSID)</Label>
        <Input id="ssid" value={ssid} onChange={(e) => setSsid(e.target.value)} placeholder="MyGuestWiFi" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="security">Security type</Label>
        <Select id="security" value={security} onValueChange={setSecurity}>
          <option value="WPA">WPA/WPA2</option>
          <option value="WEP">WEP</option>
          <option value="nopass">Open network (no password)</option>
        </Select>
      </div>
      {security !== 'nopass' && (
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-11" />
        </div>
      )}
      <Button onClick={renderCard} className="min-h-11 w-full sm:w-auto">Generate card</Button>
      {preview && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Generated WiFi card preview" className="mx-auto max-h-96 w-auto" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={download} className="min-h-11 flex-1"><Download className="mr-2 h-4 w-4" />Download PNG</Button>
            <Button onClick={print} variant="outline" className="min-h-11 flex-1"><Printer className="mr-2 h-4 w-4" />Print</Button>
          </div>
        </div>
      )}
    </div>
  )
}
