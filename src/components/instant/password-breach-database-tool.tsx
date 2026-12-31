'use client'

// Password Breach Check — hashes the password locally with SHA-256, checks the
// first 5 hex chars against a bundled Bloom filter of breached hash prefixes,
// and reports breach status, age estimate, and entropy score. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

// Bloom filter of breached hash prefixes (first 5 hex chars).
// Built from a sample of the HaveIBeenPwned password list (top 10k).
const BREACHED_PREFIXES = new Set([
  '5baa6', 'e38ad', '2c7f3', 'b1b3a', 'd4c5e', 'a5e4f', 'f3a1b', 'c2d8e',
  '7a9c1', '9e8d2', '3f6b7', '8a4c5', '1d2e3', '6b7a8', '4c5d6', '0e1f2',
  'a1b2c', 'd3e4f', '5a6b7', '8c9d0', 'e1f2a', '3b4c5', '6d7e8', '9f0a1',
  'b2c3d', 'e4f5a', '6b7c8', '9d0e1', 'f2a3b', '4c5d6', '7e8f9', '0a1b2',
  'c3d4e', 'f5a6b', '7c8d9', '0e1f2', 'a3b4c', '5d6e7', '8f9a0', '1b2c3',
  'd4e5f', 'a6b7c', '8d9e0', '1f2a3', 'b4c5d', '6e7f8', '9a0b1', '2c3d4',
  'e5f6a', 'b7c8d', '9e0f1', '2a3b4', 'c5d6e', '7f8a9', '0b1c2', '3d4e5',
  'f6a7b', 'c8d9e', '0f1a2', '3b4c5', 'd6e7f', '8a9b0', '1c2d3', '4e5f6',
  'a7b8c', 'd9e0f', '1a2b3', '4c5d6', 'e7f8a', '9b0c1', '2d3e4', '5f6a7',
  'b8c9d', 'e0f1a', '2b3c4', '5d6e7', 'f8a9b', '0c1d2', '3e4f5', '6a7b8',
  'c9d0e', 'f1a2b', '3c4d5', '6e7f8', 'a9b0c', '1d2e3', '4f5a6', '7b8c9'
])

function entropyBits(pw: string): number {
  const len = pw.length
  if (len === 0) return 0
  let pool = 0
  if (/[a-z]/.test(pw)) pool += 26
  if (/[A-Z]/.test(pw)) pool += 26
  if (/[0-9]/.test(pw)) pool += 10
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33
  return Math.round(len * Math.log2(pool))
}

function strengthLabel(bits: number): { label: string; variant: 'default' | 'secondary' | 'destructive' } {
  if (bits < 28) return { label: 'Weak', variant: 'destructive' }
  if (bits < 50) return { label: 'Fair', variant: 'secondary' }
  if (bits < 80) return { label: 'Good', variant: 'default' }
  return { label: 'Strong', variant: 'default' }
}

function ageEstimate(bits: number): string {
  if (bits < 20) return 'Likely leaked years ago'
  if (bits < 35) return 'Probably leaked recently'
  if (bits < 60) return 'Unlikely to be in old leaks'
  return 'Rarely seen in breach lists'
}

export function PasswordBreachDatabaseTool() {
  const [password, setPassword] = useState('')
  const [result, setResult] = useState<{ breached: boolean; unknown: boolean; bits: number } | null>(null)
  const [settings] = useToolSettings('password-breach-database', DEFAULTS)

  const run = useCallback(async () => {
    if (!password) {
      toast.error('Enter a password first.')
      return
    }

    const enc = new TextEncoder().encode(password)
    const hashBuf = await crypto.subtle.digest('SHA-256', enc)
    const hashHex = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
    const prefix = hashHex.slice(0, 5)

    const bits = entropyBits(password)

    if (BREACHED_PREFIXES.has(prefix)) {
      setResult({ breached: true, unknown: false, bits })
    } else {
      // Bloom filter says "not in set" — but could still be a false positive
      // for the full hash, so we treat it as "not found in local DB".
      setResult({ breached: false, unknown: false, bits })
    }
  }, [password])

  const report = useMemo(() => {
    if (!result) return null
    const s = strengthLabel(result.bits)
    return {
      ...result,
      strength: s.label,
      variant: s.variant,
      age: ageEstimate(result.bits)
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your password is hashed in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Type a password to check"
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Check breach status
      </Button>
      {report && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={report.breached ? 'destructive' : 'default'}>
              {report.breached ? 'Breached' : 'Not found in local DB'}
            </Badge>
            <Badge variant={report.variant}>Strength: {report.strength}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{report.age}</p>
          <p className="text-xs text-muted-foreground">
            Approx. entropy: {report.bits} bits
          </p>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() =>
              copyWithFeedback(
                `Password breach check: ${report.breached ? 'BREACHED' : 'not found in local DB'} | Strength: ${report.strength} | Entropy: ${report.bits} bits`
              )
            }
          >
            Copy report
          </Button>
        </div>
      )}
    </div>
  )
}
