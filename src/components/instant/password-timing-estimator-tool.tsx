'use client'

// Password Crack Time Estimator — estimates password entropy and crack time
// for offline, online, and botnet scenarios. All math runs locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Progress } from '@/components/ui/progress'

const DEFAULTS = { guessesPerSecond: 1e9, scenario: 'offline' }

const SCENARIOS = {
  offline: { label: 'Offline', base: 1e9 },
  online: { label: 'Online', base: 100 },
  botnet: { label: 'Botnet', base: 1e12 },
} as const

function entropyBits(password: string): number {
  if (!password) return 0
  let pool = 0
  if (/[a-z]/.test(password)) pool += 26
  if (/[A-Z]/.test(password)) pool += 26
  if (/[0-9]/.test(password)) pool += 10
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33
  return Math.round(password.length * Math.log2(pool || 1))
}

function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return 'instantly'
  const units: [number, string][] = [
    [60, 'second'], [3600, 'minute'], [86400, 'hour'],
    [604800, 'day'], [2592000, 'week'], [31536000, 'month'],
    [315360000, 'year'], [3153600000, 'decade'], [31536000000, 'century'],
  ]
  let value = seconds
  for (let i = 0; i < units.length; i++) {
    const [unitSeconds, unitName] = units[i]
    if (value < unitSeconds || i === units.length - 1) {
      if (i === 0) return `${Math.max(1, Math.round(value))} ${unitName}${Math.round(value) !== 1 ? 's' : ''}`
      const prev = units[i - 1]
      const scaled = value / prev[0]
      const rounded = Math.round(scaled * 10) / 10
      return `${rounded} ${prev[1]}${rounded !== 1 ? 's' : ''}`
    }
  }
  return 'centuries'
}

function strengthLabel(bits: number): { label: string; color: string } {
  if (bits < 28) return { label: 'Very weak', color: 'bg-red-500' }
  if (bits < 36) return { label: 'Weak', color: 'bg-orange-500' }
  if (bits < 60) return { label: 'Reasonable', color: 'bg-yellow-500' }
  if (bits < 80) return { label: 'Strong', color: 'bg-lime-500' }
  return { label: 'Very strong', color: 'bg-green-500' }
}

export function PasswordTimingEstimatorTool() {
  const [password, setPassword] = useState('')
  const [settings, set] = useToolSettings('password-timing-estimator', DEFAULTS)

  const bits = useMemo(() => entropyBits(password), [password])
  const strength = strengthLabel(bits)

  const crackSeconds = useMemo(() => {
    if (!password) return 0
    const combinations = Math.pow(2, bits)
    const perSec = settings.guessesPerSecond
    return combinations / perSec
  }, [password, bits, settings.guessesPerSecond])

  const verdict = useMemo(() => {
    if (!password) return ''
    const s = crackSeconds
    if (s < 1) return 'Your password would be cracked almost instantly. Consider making it much longer or using a passphrase.'
    if (s < 3600) return 'Your password would fall within the hour. A longer password or passphrase would help a lot.'
    if (s < 86400) return 'Your password would fall within a day. It is not strong enough for any account you care about.'
    if (s < 31536000) return 'Your password would survive for months, but a dedicated attacker with the right setup could still break it.'
    if (s < 315360000) return 'Your password would take years to crack in this scenario — that is solid for most uses.'
    return 'Your password would take decades or centuries to crack. Excellent.'
  }, [password, crackSeconds])

  const summaryText = useMemo(() => {
    if (!password) return ''
    const scenario = SCENARIOS[settings.scenario as keyof typeof SCENARIOS].label
    return `Password crack time estimate\nEntropy: ${bits} bits\nScenario: ${scenario} @ ${settings.guessesPerSecond.toExponential(1)} guesses/sec\nEstimated time: ${formatDuration(crackSeconds)}\nVerdict: ${strength.label}`
  }, [password, bits, crackSeconds, settings, strength])

  const copySummary = useCallback(async () => {
    if (!summaryText) {
      toast.error('Enter a password first.')
      return
    }
    const ok = await copyWithFeedback(summaryText)
    if (ok) toast.success('Summary copied to clipboard.')
  }, [summaryText])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All entropy and timing math runs in this tab. Your password is never transmitted or stored." />
      <div className="space-y-2">
        <Label htmlFor="password-input">Password</Label>
        <Input
          id="password-input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Type a password to analyze…"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="scenario-select">Attack scenario</Label>
        <Select value={settings.scenario} onValueChange={(v) => set({ scenario: v })}>
          <SelectTrigger id="scenario-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SCENARIOS).map(([key, s]) => (
              <SelectItem key={key} value={key}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="gps-slider">Guesses per second</Label>
          <span className="text-sm text-muted-foreground">{settings.guessesPerSecond.toExponential(1)}</span>
        </div>
        <Slider
          id="gps-slider"
          min={1}
          max={15}
          step={1}
          value={[Math.log10(settings.guessesPerSecond)]}
          onValueChange={(v) => set({ guessesPerSecond: Math.pow(10, v[0]) })}
          className="min-h-11"
        />
      </div>
      {password && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Strength: {strength.label}</span>
            <span className="text-sm text-muted-foreground">{bits} bits</span>
          </div>
          <Progress
            value={Math.min(100, (bits / 100) * 100)}
            className={`h-2 ${strength.color}`}
          />
          <p className="text-sm text-muted-foreground">{verdict}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {Object.entries(SCENARIOS).map(([key, s]) => {
              const secs = Math.pow(2, bits) / s.base
              return (
                <div key={key} className="rounded-md border border-border bg-background p-3">
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                  <div className="text-sm font-medium">{formatDuration(secs)}</div>
                </div>
              )
            })}
          </div>
          <Button onClick={copySummary} className="min-h-11 w-full sm:w-auto">Copy summary</Button>
        </div>
      )}
    </div>
  )
}
