'use client'

// Lug Nut Size Matrix — matches a wheel stud measurement or vehicle make to the
// correct hex socket size and torque spec. All lookups happen locally in this
// tab via plain browser APIs; nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { studMm: 12, seat: 'conical' }

const VEHICLES: Record<string, { socket: string; torque: string }> = {
  'Ford F-150': { socket: '13/16"', torque: '150 lb-ft' },
  'Chevrolet Silverado': { socket: '13/16"', torque: '140 lb-ft' },
  'Toyota Camry': { socket: '21 mm', torque: '76 lb-ft' },
  'Honda Civic': { socket: '19 mm', torque: '80 lb-ft' },
  'Jeep Wrangler': { socket: '3/4"', torque: '95 lb-ft' },
  'Subaru Outback': { socket: '19 mm', torque: '89 lb-ft' },
}

const SEAT_INFO = {
  conical: { label: 'Conical (60°)', desc: 'Most common on aftermarket and many OEM wheels.' },
  ball: { label: 'Ball Seat', desc: 'Found on many European vehicles, e.g. VW and Audi.' },
  flat: { label: 'Flat / Mag Seat', desc: 'Used on some racing and older mag wheels.' },
}

export function LugNutSizeMatrixTool() {
  const [settings, set] = useToolSettings('lug-nut-size-matrix', DEFAULTS)
  const [studMmInput, setStudMmInput] = useState('12')
  const [vehicle, setVehicle] = useState('')
  const [result, setResult] = useState<{ socket: string; torque: string } | null>(null)

  const socketFromStud = useCallback((mm: number) => {
    if (mm <= 10) return '17 mm'
    if (mm <= 12) return '19 mm'
    if (mm <= 14) return '21 mm'
    if (mm <= 16) return '22 mm'
    return '24 mm'
  }, [])

  const torqueFromStud = useCallback((mm: number) => {
    if (mm <= 10) return '70–80 lb-ft'
    if (mm <= 12) return '80–90 lb-ft'
    if (mm <= 14) return '95–105 lb-ft'
    if (mm <= 16) return '110–120 lb-ft'
    return '130–140 lb-ft'
  }, [])

  const run = useCallback(() => {
    const cleaned = studMmInput.trim().replace(',', '.')
    const mm = Number(cleaned)
    if (!cleaned || Number.isNaN(mm) || mm <= 0 || mm > 50) {
      toast.error('Enter a valid wheel stud measurement between 1 and 50 mm.')
      return
    }
    if (vehicle && VEHICLES[vehicle]) {
      setResult(VEHICLES[vehicle])
    } else {
      setResult({ socket: socketFromStud(mm), torque: torqueFromStud(mm) })
    }
  }, [studMmInput, vehicle, socketFromStud, torqueFromStud])

  const specText = useMemo(() => {
    if (!result) return ''
    const seatLabel = SEAT_INFO[settings.seat as keyof typeof SEAT_INFO].label
    return `Lug nut spec (${vehicle || studMmInput + ' mm stud'}):\nSeat: ${seatLabel}\nSocket: ${result.socket}\nTorque: ${result.torque}`
  }, [result, vehicle, studMmInput, settings.seat])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements and lookups stay in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="stud-mm">Wheel stud diameter (mm)</Label>
        <Input
          id="stud-mm"
          type="number"
          min="1"
          max="50"
          step="0.1"
          value={studMmInput}
          onChange={(e) => setStudMmInput(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="vehicle-select">Or pick a vehicle (optional)</Label>
        <Select value={vehicle} onValueChange={setVehicle}>
          <SelectTrigger id="vehicle-select" className="min-h-11 w-full">
            <span>{vehicle || 'Select a vehicle'}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.keys(VEHICLES).map((v) => (
              <SelectItem key={v} value={v}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="seat-select">Lug nut seat type</Label>
        <Select
          value={settings.seat}
          onValueChange={(v) => set({ seat: v })}
        >
          <SelectTrigger id="seat-select" className="min-h-11 w-full">
            <span>{SEAT_INFO[settings.seat as keyof typeof SEAT_INFO].label}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SEAT_INFO).map(([key, info]) => (
              <SelectItem key={key} value={key}>{info.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {SEAT_INFO[settings.seat as keyof typeof SEAT_INFO].desc}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2">
        {Object.entries(SEAT_INFO).map(([key, info]) => (
          <div
            key={key}
            className={`flex flex-col items-center rounded-md border p-3 text-center ${
              settings.seat === key ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <div
              className="mb-1 h-8 w-8 border-2 border-current"
              style={{
                clipPath: key === 'conical' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' :
                  key === 'ball' ? 'circle(50% at 50% 50%)' :
                  key === 'flat' ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' : undefined,
              }}
            />
            <span className="text-xs font-medium">{info.label}</span>
          </div>
        ))}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Get socket & torque
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Socket size</p>
              <p className="text-lg font-semibold">{result.socket}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Torque spec</p>
              <p className="text-lg font-semibold">{result.torque}</p>
            </div>
          </div>
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => copyWithFeedback(specText)}
          >
            Copy spec text
          </Button>
        </div>
      )}
    </div>
  )
}
