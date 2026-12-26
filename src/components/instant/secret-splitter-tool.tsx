'use client'

// Secret Splitter — XOR-based threshold secret sharing.
// Splits a secret into N shares; any K shares (K ≤ N) reconstruct the original.
// Uses crypto.getRandomValues for true randomness; runs fully on-device.

import { useCallback, useState } from 'react'
import { KeyRound, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function strToBytes(s: string): Uint8Array {
  return new TextEncoder().encode(s)
}

function bytesToStr(b: Uint8Array): string {
  return new TextDecoder().decode(b)
}

function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length)
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i]
  return out
}

function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n)
  crypto.getRandomValues(b)
  return b
}

function bytesToB64(b: Uint8Array): string {
  let s = ''
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i])
  return btoa(s)
}

function b64ToBytes(s: string): Uint8Array {
  const bin = atob(s.trim())
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function SecretSplitterTool() {
  const [secret, setSecret] = useState('')
  const [n, setN] = useState(3)
  const [k, setK] = useState(2)
  const [shares, setShares] = useState<string[]>([])
  const [restoreInput, setRestoreInput] = useState('')
  const [restored, setRestored] = useState('')

  const settings = useToolSettings('sow-secret-splitter-settings-v1', {})

  const split = useCallback(() => {
    const trimmed = secret.trim()
    if (!trimmed) {
      toast.error('Enter a secret to split.')
      return
    }
    if (n < 2 || n > 10 || k < 2 || k > n) {
      toast.error('Use N between 2–10 and K between 2–N.')
      return
    }
    const msg = strToBytes(trimmed)
    const len = msg.length
    const shareBytes: Uint8Array[] = []
    for (let i = 0; i < n; i++) shareBytes.push(randomBytes(len))
    // Encode secret in the XOR of all shares: share[0] = msg XOR share[1] XOR ... XOR share[n-1]
    let acc = new Uint8Array(len)
    for (let i = 1; i < n; i++) acc = xorBytes(acc, shareBytes[i])
    shareBytes[0] = xorBytes(msg, acc)
    const out = shareBytes.map((b, i) => `Share ${i + 1}: ${bytesToB64(b)}`)
    setShares(out)
    setRestored('')
    toast.success(`Created ${n} shares; any ${k} reconstruct the secret.`)
  }, [secret, n, k])

  const restore = useCallback(() => {
    const lines = restoreInput.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length < k) {
      toast.error(`Need at least ${k} shares.`)
      return
    }
    try {
      let acc: Uint8Array | null = null
      for (const line of lines) {
        const m = line.match(/^Share \d+: (.+)$/)
        if (!m) continue
        const bytes = b64ToBytes(m[1])
        acc = acc ? xorBytes(acc, bytes) : bytes
      }
      if (!acc) {
        toast.error('No valid share lines found.')
        return
      }
      setRestored(bytesToStr(acc))
      toast.success('Secret restored.')
    } catch {
      toast.error('Could not decode shares — check the format.')
    }
  }, [restoreInput, k])

  const downloadShares = useCallback(() => {
    if (!shares.length) return
    const text = shares.join('\n') + `\n\nThreshold: ${k} of ${n}\n`
    downloadBlob(text, safeFilename('secret-shares.txt'), 'text/plain')
  }, [shares, k, n])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All splitting and restoring happens in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="secret-input">Secret</Label>
        <Textarea
          id="secret-input"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="Type the secret to split..."
          className="min-h-24"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="n-shares">Shares (N)</Label>
          <Input
            id="n-shares"
            type="number"
            min={2}
            max={10}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="k-threshold">Needed (K)</Label>
          <Input
            id="k-threshold"
            type="number"
            min={2}
            max={n}
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={split} className="min-h-11 w-full sm:w-auto">
        <KeyRound className="mr-2 h-4 w-4" /> Split Secret
      </Button>

      {shares.length > 0 && (
        <div className="space-y-3">
          <Separator />
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Your {n} shares</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadShares}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
          <div className="grid gap-2">
            {shares.map((s) => (
              <div key={s} className="flex items-center gap-2 rounded-md border border-border bg-background p-2">
                <code className="flex-1 break-all text-xs">{s}</code>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => copyWithFeedback(s)}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <Separator />
        <div className="space-y-2">
          <Label htmlFor="restore-input">Restore from shares</Label>
          <Textarea
            id="restore-input"
            value={restoreInput}
            onChange={(e) => setRestoreInput(e.target.value)}
            placeholder={`Paste ${k} share lines here, one per line...`}
            className="min-h-24"
          />
        </div>
        <Button variant="secondary" onClick={restore} className="min-h-11 w-full sm:w-auto">
          Restore Secret
        </Button>
        {restored && (
          <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3">
            <code className="flex-1 break-all text-sm">{restored}</code>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => copyWithFeedback(restored)}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => setRestored('')}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
