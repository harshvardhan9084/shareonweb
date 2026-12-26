'use client'

// UPI ID Validator — validates UPI ID format (username@handle) entirely
// on this device. Nothing is sent to any server; the check is a pure
// client-side format validation using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, X, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UpiValidatorTool() {
  const [upiId, setUpiId] = useState('')
  const [settings, setSettings] = useToolSettings('upi-validator', { liveValidate: true })

  const validateUpi = useCallback((id: string): { valid: boolean; reason: string } => {
    const trimmed = id.trim()
    if (!trimmed) return { valid: false, reason: 'Enter a UPI ID first.' }
    if (trimmed.length > 50) return { valid: false, reason: 'UPI ID is too long (max 50 characters).' }
    const atIndex = trimmed.indexOf('@')
    if (atIndex === -1) return { valid: false, reason: 'Missing "@" separator — format is username@handle.' }
    const username = trimmed.slice(0, atIndex)
    const handle = trimmed.slice(atIndex + 1)
    if (!username) return { valid: false, reason: 'Username part is empty.' }
    if (!handle) return { valid: false, reason: 'Handle part (after @) is empty.' }
    if (username.length < 2) return { valid: false, reason: 'Username must be at least 2 characters.' }
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) return { valid: false, reason: 'Username can only contain letters, numbers, dots, dashes, underscores.' }
    if (/^[._-]|[._-]$/.test(username)) return { valid: false, reason: 'Username cannot start or end with a dot, dash, or underscore.' }
    if (handle.length < 3) return { valid: false, reason: 'Handle must be at least 3 characters.' }
    if (!/^[a-zA-Z0-9.-]+$/.test(handle)) return { valid: false, reason: 'Handle can only contain letters, numbers, dots, and dashes.' }
    return { valid: true, reason: 'This is a correctly formatted UPI ID.' }
  }, [])

  const result = useMemo(() => {
    if (!settings.liveValidate) return null
    if (!upiId.trim()) return null
    return validateUpi(upiId)
  }, [upiId, settings.liveValidate, validateUpi])

  const runValidation = useCallback(() => {
    const verdict = validateUpi(upiId)
    if (!verdict.valid) {
      toast.error(verdict.reason)
    } else {
      toast.success(verdict.reason)
    }
  }, [upiId, validateUpi])

  const clear = useCallback(() => {
    setUpiId('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="upi-input">UPI ID</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="upi-input"
            type="text"
            placeholder="name@bank"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="min-h-11 flex-1 font-mono"
            aria-describedby="upi-hint"
          />
          <div className="flex gap-2">
            <Button onClick={runValidation} className="min-h-11 flex-1 sm:flex-none">
              Validate
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={clear}
              aria-label="Clear input"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p id="upi-hint" className="text-sm text-muted-foreground">
          Format: username@handle (e.g. john.doe@okaxis)
        </p>
      </div>

      {result && (
        <div
          className={`flex items-center gap-3 rounded-md border p-3 ${
            result.valid ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-red-500/50 bg-red-500/5'
          }`}
          role="status"
          aria-live="polite"
        >
          {result.valid ? (
            <Check className="h-5 w-5 shrink-0 text-emerald-500" />
          ) : (
            <X className="h-5 w-5 shrink-0 text-red-500" />
          )}
          <div className="min-w-0 flex-1">
            <Badge
              variant={result.valid ? 'default' : 'destructive'}
              className="mb-1"
            >
              {result.valid ? 'Valid' : 'Invalid'}
            </Badge>
            <p className="text-sm">{result.reason}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 shrink-0"
            onClick={() => copyWithFeedback(result.valid ? 'Valid UPI ID' : 'Invalid UPI ID')}
          >
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
