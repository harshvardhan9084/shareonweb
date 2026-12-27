'use client'

// Password Strength Auditor — estimates entropy in bits for each pasted password
// using length, character-set variety, and common-pattern penalties. All math
// happens in this tab with plain browser APIs; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minLength: 8 }

interface Entry { password: string; bits: number; score: string; reasons: string[] }

function charSetBits(pw: string): number {
  let sets = 0
  if (/[a-z]/.test(pw)) sets += 26
  if (/[A-Z]/.test(pw)) sets += 26
  if (/[0-9]/.test(pw)) sets += 10
  if (/[^a-zA-Z0-9]/.test(pw)) sets += 33
  return sets > 0 ? Math.log2(sets) : 0
}

function penalty(pw: string): number {
  let p = 0
  if (/(.)\1{2,}/.test(pw)) p += 8
  if (/abcdefghijklmnopqrstuvwxyz|zyxwvutsrqponmlkjihgfedcba|0123456789|9876543210/.test(pw.toLowerCase())) p += 10
  const common = ['password','123456','qwerty','letmein','admin','welcome','monkey','dragon','baseball','iloveyou','trustno1','sunshine','master','shadow','superman','michael','football','batman','passw0rd','abc123']
  if (common.includes(pw.toLowerCase())) p += 25
  return p
}

function analyze(pw: string): Entry {
  const bitsPerChar = charSetBits(pw)
  const rawBits = pw.length * bitsPerChar
  const penaltyBits = penalty(pw)
  const bits = Math.max(0, Math.round(rawBits - penaltyBits))
  let score = 'Weak'
  if (bits >= 80) score = 'Strong'
  else if (bits >= 50) score = 'Fair'
  else if (bits >= 28) score = 'Weak'
  else score = 'Very weak'
  const reasons: string[] = []
  if (pw.length < 8) reasons.push('Too short')
  if (bitsPerChar < 20) reasons.push('Limited character variety')
  if (/(.)\1{2,}/.test(pw)) reasons.push('Repeated characters')
  if (/abcdefghijklmnopqrstuvwxyz|zyxwvutsrqponmlkjihgfedcba|0123456789|9876543210/.test(pw.toLowerCase())) reasons.push('Sequential pattern')
  if (['password','123456','qwerty','letmein','admin','welcome','monkey','dragon','baseball','iloveyou','trustno1','sunshine','master','shadow','superman','michael','football','batman','passw0rd','abc123'].includes(pw.toLowerCase())) reasons.push('Common password')
  return { password: pw, bits, score, reasons }
}

function scoreColor(score: string): string {
  if (score === 'Strong') return 'bg-green-500/15 text-green-600 border-green-500/30'
  if (score === 'Fair') return 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30'
  if (score === 'Weak') return 'bg-orange-500/15 text-orange-600 border-orange-500/30'
  return 'bg-red-500/15 text-red-600 border-red-500/30'
}

export function PasswordStrengthAuditorTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('password-strength-auditor', DEFAULTS)

  const entries = useMemo(() => {
    return input.split('\n').map(l => l.trim()).filter(Boolean).map(analyze)
  }, [input])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste a password or a list first.')
      return
    }
    const lines = input.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('No valid lines found.')
      return
    }
    const report = lines.map((pw, i) => {
      const e = analyze(pw)
      return `${i + 1}. ${pw} — ${e.score} (${e.bits} bits)${e.reasons.length ? ' — ' + e.reasons.join(', ') : ''}`
    }).join('\n')
    void copyWithFeedback(report)
    toast.success('Audit report copied.')
  }, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All analysis runs in this tab. Passwords never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="pw-input">Passwords (one per line)</Label>
        <Textarea
          id="pw-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste one password per line…"
          className="min-h-28 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Copy audit report</Button>
        <TwoStepClear
          question="Clear all passwords?"
          onErase={() => setInput('')}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>
      {entries.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Results</h3>
          {entries.map((e, i) => (
            <div key={i} className="flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm">{e.password}</p>
                {e.reasons.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">{e.reasons.join(', ')}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-sm tabular-nums">{e.bits} bits</span>
                <Badge className={scoreColor(e.score)}>{e.score}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
