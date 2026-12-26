'use client'

// Hash Compare — compares two hashes or a hash against text using timing-safe
// matching. All hashing is done with the Web Crypto API in this tab; nothing
// is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HashCompareTool() {
  const settings = useToolSettings('sow-hash-compare-settings-v1', {
    algorithm: 'SHA-256',
  })
  const [inputA, setInputA] = useState('')
  const [inputB, setInputB] = useState('')
  const [status, setStatus] = useState<'idle' | 'checking' | 'match' | 'mismatch'>('idle')
  const [computedHash, setComputedHash] = useState('')

  const algorithms = useMemo(
    () => ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'],
    [],
  )

  const constantTimeEqual = (a: string, b: string): boolean => {
    const maxLen = Math.max(a.length, b.length)
    let diff = 0
    for (let i = 0; i < maxLen; i++) {
      const ca = i < a.length ? a.charCodeAt(i) : 0
      const cb = i < b.length ? b.charCodeAt(i) : 0
      diff |= ca ^ cb
    }
    return diff === 0
  }

  const hashString = useCallback(
    async (text: string, algo: string): Promise<string> => {
      const encoder = new TextEncoder()
      const data = encoder.encode(text)
      const digest = await crypto.subtle.digest(algo, data)
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    },
    [],
  )

  const run = useCallback(async () => {
    const a = inputA.trim()
    const b = inputB.trim()

    if (!a || !b) {
      toast.error('Both fields must be filled in.')
      return
    }

    setStatus('checking')
    let hashA = a.toLowerCase()
    let hashB = b.toLowerCase()

    // If one side looks like text (not a hex hash), hash it first.
    const looksLikeHash = (s: string) => /^[0-9a-fA-F]+$/.test(s)
    const aIsHash = looksLikeHash(a)
    const bIsHash = looksLikeHash(b)

    if (!aIsHash && bIsHash) {
      hashA = await hashString(a, settings.algorithm)
      setComputedHash(hashA)
    } else if (aIsHash && !bIsHash) {
      hashB = await hashString(b, settings.algorithm)
      setComputedHash(hashB)
    } else if (!aIsHash && !bIsHash) {
      // Both are text — hash both and compare.
      hashA = await hashString(a, settings.algorithm)
      hashB = await hashString(b, settings.algorithm)
      setComputedHash('')
    }

    const match = constantTimeEqual(hashA, hashB)
    setStatus(match ? 'match' : 'mismatch')
  }, [inputA, inputB, settings.algorithm, hashString])

  const clear = useCallback(() => {
    setInputA('')
    setInputB('')
    setStatus('idle')
    setComputedHash('')
  }, [])

  const resultMessage = useMemo(() => {
    if (status === 'match') return 'Hashes match — they are identical.'
    if (status === 'mismatch') return 'Hashes do not match.'
    if (status === 'checking') return 'Comparing…'
    return 'Enter two values to compare.'
  }, [status])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using Web Crypto. No data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="hash-algo">Hash algorithm</Label>
        <Select
          value={settings.algorithm}
          onValueChange={(v) => settings.set({ algorithm: v })}
        >
          <SelectTrigger id="hash-algo" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Choose algorithm" />
          </SelectTrigger>
          <SelectContent>
            {algorithms.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="input-a">Value A (hash or text)</Label>
          <Input
            id="input-a"
            value={inputA}
            onChange={(e) => setInputA(e.target.value)}
            placeholder="Paste hash or text"
            className="min-h-11 font-mono text-sm"
            spellCheck={false}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="input-b">Value B (hash or text)</Label>
          <Input
            id="input-b"
            value={inputB}
            onChange={(e) => setInputB(e.target.value)}
            placeholder="Paste hash or text"
            className="min-h-11 font-mono text-sm"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={run}
          disabled={status === 'checking'}
          className="min-h-11 w-full sm:w-auto"
        >
          <ShieldCheck className="mr-2 h-4 w-4" />
          {status === 'checking' ? 'Comparing…' : 'Compare'}
        </Button>
        <Button
          variant="outline"
          onClick={clear}
          className="min-h-11 w-full sm:w-auto"
        >
          Clear
        </Button>
      </div>

      {status === 'match' || status === 'mismatch' ? (
        <div
          className={`flex items-center justify-between gap-3 rounded-md border p-3 ${
            status === 'match'
              ? 'border-green-500/30 bg-green-500/5'
              : 'border-red-500/30 bg-red-500/5'
          }`}
        >
          <div className="flex items-center gap-2">
            {status === 'match' ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <X className="h-4 w-4 text-red-500" />
            )}
            <p className="text-sm font-medium">{resultMessage}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11 shrink-0"
            onClick={() => copyWithFeedback(resultMessage)}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      ) : status === 'checking' ? (
        <p className="text-sm text-muted-foreground">{resultMessage}</p>
      ) : null}

      {computedHash && status !== 'idle' && (
        <p className="text-xs text-muted-foreground">
          Hashed text with {settings.algorithm}:{' '}
          <code className="break-all font-mono">{computedHash}</code>
        </p>
      )}
    </div>
  )
}
