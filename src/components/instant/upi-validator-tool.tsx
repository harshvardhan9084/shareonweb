'use client'

// UPI ID Validator — checks a UPI ID's format and shows which payments app
// the handle usually belongs to. Everything runs in this tab; nothing leaves
// the device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Check, Copy, Eraser, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

// Known UPI handles and the app they usually belong to.
const HANDLES: Record<string, string> = {
  upi: 'NPCI',
  ybl: 'PhonePe',
  okaxis: 'Axis Bank',
  okhdfcbank: 'HDFC Bank',
  okicici: 'ICICI Bank',
  okkotak: 'Kotak Bank',
  okpnb: 'Punjab National Bank',
  kbl: 'Karnataka Bank',
  paytm: 'Paytm',
  axl: 'Axis Bank',
  sbi: 'SBI',
  ibfs: 'SBI',
  barodampay: 'Bank of Baroda',
  cnrb: 'Canara Bank',
  fbl: 'Federal Bank',
  jsb: 'Jana Small Finance Bank',
  kmbl: 'Karur Vysya Bank',
  pingpay: 'Ping Pay',
  pnb: 'PNB',
  rbl: 'RBL Bank',
  unionbankofindia: 'Union Bank of India',
  yesbank: 'Yes Bank',
  zeta: 'Zeta',
}

// Official UPI format: local part (letters, digits, dots, hyphens, underscores)
// followed by @ and a handle (letters, digits, dots, hyphens).
const UPI_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/

export function UpiValidatorTool() {
  const [upiId, setUpiId] = useState('')
  const [settings, set] = useToolSettings('upi-validator', DEFAULTS)

  const result = useMemo(() => {
    if (!upiId) return null
    if (upiId.length > 100) {
      return { valid: false, app: null, reason: 'UPI ID is too long — keep it under 100 characters.' }
    }
    if (!UPI_REGEX.test(upiId)) {
      return { valid: false, app: null, reason: 'Format should be localpart@handle, e.g. name@ybl.' }
    }
    const handle = upiId.split('@')[1].toLowerCase()
    const app = HANDLES[handle] ?? null
    return { valid: true, app, reason: null }
  }, [upiId])

  const handleCopy = async () => {
    if (!result?.valid) {
      toast.error('Enter a valid UPI ID first.')
      return
    }
    await copyWithFeedback(upiId)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This runs entirely in your browser. Your UPI ID never leaves this tab." />

      <div className="space-y-2">
        <Label htmlFor="upi-input">UPI ID</Label>
        <Input
          id="upi-input"
          type="text"
          placeholder="name@ybl"
          value={upiId}
          onChange={(e) => setUpiId(e.target.value)}
          className="min-h-11 font-mono"
          autoComplete="off"
          spellCheck={false}
        />
        <p className="text-xs text-muted-foreground">Format: localpart@handle, e.g. yourname@upi.</p>
      </div>

      {result && (
        <Card className={result.valid ? 'border-green-500/50' : 'border-red-500/50'}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              {result.valid ? (
                <><Check className="h-4 w-4 text-green-500" /> Valid UPI ID</>
              ) : (
                <><X className="h-4 w-4 text-red-500" /> Invalid UPI ID</>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.reason && <p className="text-sm text-muted-foreground">{result.reason}</p>}
            {result.valid && (
              <>
                <p className="text-sm">The handle <span className="font-mono font-medium">@{upiId.split('@')[1]}</span> looks good.</p>
                {result.app && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Likely app:</span>
                    <Badge variant="secondary">{result.app}</Badge>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button onClick={handleCopy} disabled={!result?.valid} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="h-4 w-4" /> Copy ID
        </Button>
        <TwoStepClear
          question="Clear the UPI ID?"
          onErase={() => setUpiId('')}
          className="min-h-11 flex-1 sm:flex-none"
        />
      </div>
    </div>
  )
}
