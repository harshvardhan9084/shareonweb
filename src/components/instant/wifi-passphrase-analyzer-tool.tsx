'use client'

// WiFi Passphrase Analyzer — checks passphrase strength for WPA2/WPA3,
// estimates entropy and crack times, flags common-password re-use, and
// exports a printable report. All analysis happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const COMMON_PASSWORDS = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', 'letmein',
  'dragon', '111111', 'baseball', 'iloveyou', 'trustno1', 'sunshine', 'princess',
  'admin', 'welcome', 'login', 'starwars', 'football', 'password123', 'admin123',
  'root', 'toor', '000000', '11111111', 'qwerty123', '1q2w3e', 'qwertyuiop',
  'asdfghjkl', 'zxcvbnm', 'iloveu', 'whatever', 'dragon1', 'cookie', 'ninja',
  'passw0rd', 'master', 'hello', 'charlie', 'summer', 'flower', 'hottie',
  'freedom', 'whatever1', 'qazwsx', 'zaq12wsx', 'p@ssw0rd', 'pass1234',
  '1qaz2wsx', 'qwe123', 'asd123', 'zxc123', 'q1w2e3', 'a1b2c3', 'test123',
  'test', 'guest', 'changeme', 'default', 'letmein1', 'welcome1', 'monkey1'
])

const CHARSET_SIZES = {
  lower: 26,
  upper: 26,
  digits: 10,
  symbols: 33
}

function estimateEntropy(passphrase: string): number {
  if (!passphrase) return 0
  const sets = {
    lower: /[a-z]/.test(passphrase),
    upper: /[A-Z]/.test(passphrase),
    digits: /[0-9]/.test(passphrase),
    symbols: /[^a-zA-Z0-9]/.test(passphrase)
  }
  const pool = Object.entries(sets).reduce((sum, [key, present]) => {
    return sum + (present ? CHARSET_SIZES[key as keyof typeof CHARSET_SIZES] : 0)
  }, 0)
  return passphrase.length * Math.log2(pool || 1)
}

function formatTime(seconds: number): string {
  const units: [number, string][] = [
    [60, 'second'],
    [3600, 'minute'],
    [86400, 'hour'],
    [604800, 'day'],
    [2629800, 'week'],
    [31557600, 'month'],
    [315576000, 'year'],
    [3155760000, 'decade'],
    [31557600000, 'century']
  ]
  for (let i = units.length - 1; i >= 0; i--) {
    const [secs, label] = units[i]
    if (seconds >= secs) {
      const value = seconds / secs
      return value >= 1000 ? 'effectively forever' : `${value.toFixed(1)} ${label}${value === 1 ? '' : 's'}`
    }
  }
  return `${seconds.toFixed(0)} seconds`
}

export function WifiPassphraseAnalyzerTool() {
  const [passphrase, setPassphrase] = useState('')
  const [, set] = useToolSettings('wifi-passphrase-analyzer', DEFAULTS)

  const analysis = useMemo(() => {
    if (!passphrase) return null
    const length = passphrase.length
    const uniqueChars = new Set(passphrase.split('')).size
    const entropy = estimateEntropy(passphrase)
    const lowerPass = passphrase.toLowerCase()
    const isCommon = COMMON_PASSWORDS.has(lowerPass)
    const isSequential = /(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789|890)/.test(lowerPass)
    const isRepeated = /(.)\1{2,}/.test(passphrase)
    const hasKeyboardPattern = /(qwerty|asdf|zxcv|1qaz|2wsx|3edc|4rfv|5tgb|6yhn|7ujm|8ik,|9ol.|0p;|qwe|wer|ert|rty|tyu|yui|uio|iop|asd|sdf|dfg|fgh|ghj|hjk|jkl|zxc|xcv|cvb|vbn|bnm)/.test(lowerPass)

    let score = 0
    if (length >= 8) score += 20
    if (length >= 12) score += 15
    if (length >= 16) score += 15
    if (uniqueChars >= 6) score += 10
    if (uniqueChars >= 10) score += 10
    if (/[a-z]/.test(passphrase) && /[A-Z]/.test(passphrase)) score += 10
    if (/[0-9]/.test(passphrase)) score += 5
    if (/[^a-zA-Z0-9]/.test(passphrase)) score += 10
    if (isCommon) score = Math.min(score, 10)
    if (isSequential) score -= 20
    if (isRepeated) score -= 15
    if (hasKeyboardPattern) score -= 15
    score = Math.max(0, Math.min(100, score))

    const dictionaryRate = 10_000_000
    const bruteRate = 1_000_000_000
    const dictionaryTime = isCommon ? 1 : Math.pow(2, entropy) / dictionaryRate
    const bruteTime = Math.pow(2, entropy) / bruteRate

    let strengthLabel = 'Very Weak'
    let strengthColor = 'bg-red-500'
    if (score >= 80) { strengthLabel = 'Very Strong'; strengthColor = 'bg-green-500' }
    else if (score >= 60) { strengthLabel = 'Strong'; strengthColor = 'bg-emerald-500' }
    else if (score >= 40) { strengthLabel = 'Moderate'; strengthColor = 'bg-yellow-500' }
    else if (score >= 20) { strengthLabel = 'Weak'; strengthColor = 'bg-orange-500' }

    return {
      length,
      uniqueChars,
      entropy,
      score,
      strengthLabel,
      strengthColor,
      dictionaryTime: formatTime(dictionaryTime),
      bruteTime: formatTime(bruteTime),
      isCommon,
      isSequential,
      isRepeated,
      hasKeyboardPattern,
      recommendations: [] as string[]
    }
  }, [passphrase])

  const downloadReport = useCallback(() => {
    if (!analysis) return
    const report = [
      'WiFi Passphrase Security Report',
      '==============================',
      '',
      `Passphrase: ${passphrase}`,
      `Length: ${analysis.length} characters`,
      `Unique characters: ${analysis.uniqueChars}`,
      `Estimated entropy: ${analysis.entropy.toFixed(1)} bits`,
      `Strength score: ${analysis.score}/100 (${analysis.strengthLabel})`,
      '',
      'Crack time estimates:',
      `  Offline dictionary attack: ${analysis.dictionaryTime}`,
      `  Brute-force attack: ${analysis.bruteTime}`,
      '',
      'Risk flags:',
      `  Common password: ${analysis.isCommon ? 'YES' : 'no'}`,
      `  Sequential characters: ${analysis.isSequential ? 'YES' : 'no'}`,
      `  Repeated characters: ${analysis.isRepeated ? 'YES' : 'no'}`,
      `  Keyboard pattern: ${analysis.hasKeyboardPattern ? 'YES' : 'no'}`,
      '',
      'Recommendations:',
      ...(analysis.score < 60 ? ['  Use at least 12 characters with a mix of upper/lowercase, digits, and symbols.'] : ['  Your passphrase looks good. Keep it unique and change it periodically.']),
      '',
      'Generated on-device. No data leaves your device.'
    ].join('\n')
    const blob = new Blob([report], { type: 'text/plain' })
    downloadBlob(blob, 'wifi-passphrase-report.txt')
  }, [analysis, passphrase])

  const handleCopy = useCallback(() => {
    if (!analysis) return
    const summary = `WiFi Passphrase Strength: ${analysis.strengthLabel} (${analysis.score}/100), entropy ${analysis.entropy.toFixed(1)} bits, brute-force crack time ${analysis.bruteTime}`
    copyWithFeedback(summary)
  }, [analysis])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassphrase(e.target.value)
    if (!e.target.value) toast.error('Enter a passphrase to analyze.')
    set({})
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your passphrase never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="passphrase">WiFi Passphrase</Label>
        <Input
          id="passphrase"
          type="password"
          value={passphrase}
          onChange={handleChange}
          placeholder="Enter your WiFi passphrase…"
          className="min-h-11"
          autoComplete="off"
        />
      </div>

      {analysis && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Strength</span>
              <Badge variant="outline" className="min-h-6">{analysis.strengthLabel}</Badge>
            </div>
            <span className="text-sm text-muted-foreground">{analysis.score}/100</span>
          </div>
          <Progress value={analysis.score} className="h-2" />

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Length</p>
              <p className="font-medium">{analysis.length} characters</p>
            </div>
            <div>
              <p className="text-muted-foreground">Unique characters</p>
              <p className="font-medium">{analysis.uniqueChars}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Entropy</p>
              <p className="font-medium">{analysis.entropy.toFixed(1)} bits</p>
            </div>
            <div>
              <p className="text-muted-foreground">Brute-force crack time</p>
              <p className="font-medium">{analysis.bruteTime}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Dictionary attack time</p>
              <p className="font-medium">{analysis.dictionaryTime}</p>
            </div>
          </div>

          {(analysis.isCommon || analysis.isSequential || analysis.isRepeated || analysis.hasKeyboardPattern) && (
            <div className="space-y-1 rounded-md border border-yellow-500/50 bg-yellow-500/10 p-3">
              <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Risk flags</p>
              {analysis.isCommon && <p className="text-sm">⚠ This is a commonly used password — it will be cracked almost instantly in a dictionary attack.</p>}
              {analysis.isSequential && <p className="text-sm">⚠ Contains sequential characters (e.g. abc, 123) that are easy to guess.</p>}
              {analysis.isRepeated && <p className="text-sm">⚠ Contains repeated characters that reduce effective strength.</p>}
              {analysis.hasKeyboardPattern && <p className="text-sm">⚠ Contains keyboard patterns (e.g. qwerty) that are common in password lists.</p>}
            </div>
          )}

          {analysis.score < 60 && (
            <div className="rounded-md border border-blue-500/50 bg-blue-500/10 p-3">
              <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Recommendation</p>
              <p className="text-sm">Use at least 12 characters with a mix of upper/lowercase, digits, and symbols. Avoid dictionary words and patterns.</p>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
              Copy Summary
            </Button>
            <Button className="min-h-11 flex-1" onClick={downloadReport}>
              Download Report
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
