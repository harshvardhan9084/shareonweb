'use client'

// SSH Key Diff Checker — compares two SSH public keys by generating local
// fingerprints and Drunken Bishop visual hashes. All crypto happens on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))
}

function drunkenBishop(hash: Uint8Array): string {
  const w = 17, h = 9
  const board: number[][] = Array.from({ length: h }, () => Array(w).fill(0))
  let x = 8, y = 4
  const dirs = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
  for (const byte of hash) {
    for (let b = 0; b < 4; b++) {
      const bit = (byte >> (b * 2)) & 3
      x = Math.max(0, Math.min(w - 1, x + dirs[bit][0]))
      y = Math.max(0, Math.min(h - 1, y + dirs[bit][1]))
      board[y][x]++
    }
  }
  const chars = ' .o+=*BOX@%&#/^SE'
  let out = '+---[SHA-256]---+\n'
  for (let r = 0; r < h; r++) {
    out += '|'
    for (let c = 0; c < w; c++) out += chars[Math.min(board[r][c], chars.length - 1)]
    out += '|\n'
  }
  return out + '+-----------------+'
}

async function parseKey(pem: string) {
  const cleaned = pem.trim().replace(/\r\n/g, '\n')
  const match = cleaned.match(/^-----BEGIN (RSA|EC) PUBLIC KEY-----(\n|\r\n)([\s\S]*?)(\n|\r\n)-----END (RSA|EC) PUBLIC KEY-----$/)
  if (!match) return null
  const b64 = match[3].replace(/\s+/g, '')
  let bytes: Uint8Array
  try {
    bytes = base64ToBytes(b64)
  } catch {
    return null
  }
  const hash = await sha256(bytes)
  const fingerprint = btoa(String.fromCharCode(...hash)).replace(/=+$/, '')
  return { fingerprint, visual: drunkenBishop(hash) }
}

export function SshKeyDiffCheckerTool() {
  const [keyA, setKeyA] = useState('')
  const [keyB, setKeyB] = useState('')
  const [resultA, setResultA] = useState<{ fingerprint: string; visual: string } | null>(null)
  const [resultB, setResultB] = useState<{ fingerprint: string; visual: string } | null>(null)
  const [error, setError] = useState('')
  const [settings] = useToolSettings('ssh-key-diff-checker', DEFAULTS)

  const run = useCallback(async () => {
    setError('')
    if (!keyA.trim() || !keyB.trim()) {
      toast.error('Paste both public keys first.')
      return
    }
    const a = await parseKey(keyA)
    const b = await parseKey(keyB)
    if (!a || !b) {
      setError('One or both inputs are not valid PEM public keys (RSA or ECDSA).')
      toast.error('Invalid key format.')
      return
    }
    setResultA(a)
    setResultB(b)
  }, [keyA, keyB])

  const identical = resultA && resultB && resultA.fingerprint === resultB.fingerprint

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Key comparison runs entirely in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="key-a">Public Key A</Label>
          <Textarea
            id="key-a"
            value={keyA}
            onChange={(e) => setKeyA(e.target.value)}
            placeholder="-----BEGIN PUBLIC KEY-----..."
            className="min-h-32 font-mono text-xs"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="key-b">Public Key B</Label>
          <Textarea
            id="key-b"
            value={keyB}
            onChange={(e) => setKeyB(e.target.value)}
            placeholder="-----BEGIN PUBLIC KEY-----..."
            className="min-h-32 font-mono text-xs"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Compare Keys</Button>
        <TwoStepClear
          question="Clear both keys and results?"
          onErase={() => { setKeyA(''); setKeyB(''); setResultA(null); setResultB(null); setError('') }}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {resultA && resultB && (
        <div className={`space-y-4 rounded-lg border p-4 ${identical ? 'border-destructive bg-destructive/5' : 'border-border'}`}>
          {identical && (
            <p className="text-sm font-medium text-destructive">These keys are identical.</p>
          )}
          {!identical && (
            <p className="text-sm text-muted-foreground">These keys differ. A diff is informational and does not prove trust.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {[resultA, resultB].map((res, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label>Fingerprint {idx === 0 ? 'A' : 'B'}</Label>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(res.fingerprint)}>Copy</Button>
                </div>
                <code className="block break-all rounded-md border bg-background p-3 text-xs">{res.fingerprint}</code>
                <pre className="overflow-x-auto rounded-md border bg-background p-3 font-mono text-xs leading-tight">{res.visual}</pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
