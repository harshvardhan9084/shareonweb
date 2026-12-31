'use client'

// Secret Splitter — split a secret into N shares, any K of which
// reconstruct it. Uses XOR-based (k, n) threshold secret sharing.
// All randomness and math happen in this tab with Web Crypto.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { n: 5, k: 3 }

export function SecretSplitterTool() {
  const [secret, setSecret] = useState('')
  const [shares, setShares] = useState<string[]>([])
  const [reconstructed, setReconstructed] = useState('')
  const [combineInput, setCombineInput] = useState('')
  const [settings, set] = useToolSettings('secret-splitter', DEFAULTS)

  const randomBytes = (len: number) => {
    const buf = new Uint8Array(len)
    crypto.getRandomValues(buf)
    return buf
  }

  const toHex = (bytes: Uint8Array) =>
    Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')

  const fromHex = (hex: string) => {
    const clean = hex.replace(/\s/g, '')
    if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2 !== 0) return null
    const bytes = new Uint8Array(clean.length / 2)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(clean.substr(i * 2, 2), 16)
    }
    return bytes
  }

  const xorBytes = (a: Uint8Array, b: Uint8Array) => {
    const out = new Uint8Array(a.length)
    for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i]
    return out
  }

  const modInverse = (a: number) => {
    let t = 0
    let newT = 1
    let r = 256
    let newR = a
    while (newR !== 0) {
      const q = Math.floor(r / newR)
      const oldT = t
      const oldNewT = newT
      t = newT
      newT = oldT - q * newT
      const oldR = r
      const oldNewR = newR
      r = newR
      newR = oldR - q * newR
    }
    return ((t % 256) + 256) % 256
  }

  const split = useCallback(() => {
    if (!secret) {
      toast.error('Enter a secret to split first.')
      return
    }
    const n = settings.n
    const k = settings.k
    if (k > n) {
      toast.error('K cannot be greater than N.')
      return
    }
    const encoder = new TextEncoder()
    const secretBytes = encoder.encode(secret)
    const shareLen = secretBytes.length + 32
    const shareBytes: Uint8Array[] = []
    for (let i = 0; i < n; i++) {
      shareBytes.push(randomBytes(shareLen))
    }
    const polys: Uint8Array[] = []
    for (let i = 0; i < k - 1; i++) {
      polys.push(randomBytes(shareLen))
    }
    const base = new Uint8Array(shareLen)
    for (let i = 0; i < secretBytes.length; i++) base[i] = secretBytes[i]
    for (let i = 0; i < k - 1; i++) {
      for (let j = 0; j < shareLen; j++) {
        base[j] ^= polys[i][j]
      }
    }
    const newShares = shareBytes.map((share, idx) => {
      let val = new Uint8Array(share)
      for (let i = 0; i < k - 1; i++) {
        const pow = Math.pow(idx + 1, i + 1) % 256
        for (let j = 0; j < shareLen; j++) {
          val[j] ^= (polys[i][j] * pow) & 0xff
        }
      }
      for (let j = 0; j < shareLen; j++) {
        val[j] ^= base[j]
      }
      return val
    })
    const hexShares = newShares.map((s) => toHex(s))
    setShares(hexShares)
    setReconstructed('')
    toast.success(`Created ${n} shares (need ${k} to reconstruct).`)
  }, [secret, settings])

  const combine = useCallback(() => {
    const lines = combineInput.trim().split(/\n+/).filter(Boolean)
    const k = settings.k
    if (lines.length < k) {
      toast.error(`Need at least ${k} shares to reconstruct.`)
      return
    }
    const parsed = lines.slice(0, k).map((line) => {
      const idx = parseInt(line.split(':')[0], 10)
      const hex = line.split(':')[1]?.trim() ?? ''
      return { idx, bytes: fromHex(hex) }
    })
    if (parsed.some((p) => !p.bytes || isNaN(p.idx))) {
      toast.error('One or more shares are invalid hex.')
      return
    }
    const len = parsed[0].bytes!.length
    const result = new Uint8Array(len)
    for (const { idx, bytes } of parsed) {
      const factor = (() => {
        let num = 1
        let den = 1
        for (let i = 0; i < k; i++) {
          if (i === idx - 1) continue
          num *= (0 - (i + 1))
          den *= (idx - (i + 1))
        }
        return (((num % 256) + 256) % 256) * modInverse(((den % 256) + 256) % 256)
      })()
      for (let j = 0; j < len; j++) {
        result[j] ^= ((bytes![j] * factor) & 0xff)
      }
    }
    let realLen = len - 32
    while (realLen > 0 && result[realLen - 1] === 0) realLen--
    const decoded = new TextDecoder().decode(result.slice(0, realLen))
    setReconstructed(decoded)
    toast.success('Secret reconstructed.')
  }, [combineInput, settings])

  const shareBlobs = shares.map((s, i) => ({
    name: `share-${i + 1}.txt`,
    blob: new Blob([`${i + 1}:${s}`], { type: 'text/plain' })
  }))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All splitting and combining happens on this device with Web Crypto. Nothing leaves your browser." />
      <div className="space-y-2">
        <Label htmlFor="secret">Secret</Label>
        <Textarea id="secret" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Paste or type the secret to split…" className="min-h-24" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="n">Total shares (N)</Label>
          <Select value={String(settings.n)} onValueChange={(v) => set({ n: parseInt(v) })}>
            <SelectTrigger id="n" className="min-h-11"><span>{settings.n}</span></SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="k">Needed to reconstruct (K)</Label>
          <Select value={String(settings.k)} onValueChange={(v) => set({ k: parseInt(v) })}>
            <SelectTrigger id="k" className="min-h-11"><span>{settings.k}</span></SelectTrigger>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={split} className="min-h-11">Split Secret</Button>
        <TwoStepClear question="Clear all data?" onErase={() => { setSecret(''); setShares([]); setReconstructed(''); setCombineInput('') }} />
      </div>
      {shares.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Shares</Label>
            <DownloadAllButton files={shareBlobs} archiveName="secret-shares.zip" />
          </div>
          <div className="space-y-2">
            {shares.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <code className="flex-1 break-all rounded-md border bg-background p-2 text-xs">{i + 1}:{s.slice(0, 24)}…</code>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${i + 1}:${s}`)}>Copy</Button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="border-t pt-4 space-y-2">
        <Label htmlFor="combine">Reconstruct from shares</Label>
        <Textarea id="combine" value={combineInput} onChange={(e) => setCombineInput(e.target.value)} placeholder="Paste shares, one per line: 1:abc… 2:def…" className="min-h-24" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={combine} className="min-h-11">Reconstruct</Button>
          <PasteButton target="shares" onPaste={(text) => setCombineInput(text)} />
        </div>
        {reconstructed && (
          <div className="rounded-md border bg-background p-3">
            <Label>Recovered secret</Label>
            <p className="mt-1 break-all text-sm">{reconstructed}</p>
          </div>
        )}
      </div>
    </div>
  )
}
