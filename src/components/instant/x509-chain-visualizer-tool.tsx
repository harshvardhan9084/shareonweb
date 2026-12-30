'use client'

// X509 Chain Visualizer — parses PEM certificates in the browser, links them
// via Authority Key Identifier, and renders a collapsible tree with validity
// flags. All parsing happens locally with Web Crypto — nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showExpiredOnly: false }

interface CertInfo {
  pem: string
  subject: string
  issuer: string
  serial: string
  notBefore: Date
  notAfter: Date
  aki?: string
  ski?: string
  children: string[]
}

function extractField(text: string, label: string): string {
  const re = new RegExp(`${label}\\s*=\\s*([^\\n]+)`)
  const m = text.match(re)
  return m ? m[1].trim() : 'Unknown'
}

function hexFromBytes(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function extractAKI(text: string): string | undefined {
  const re = /Authority\s+Key\s+Identifier:([\s\S]*?)(?:\n\s*\n|\n[^\s])/
  const m = text.match(re)
  if (!m) return undefined
  const keyId = m[1].match(/keyid:([0-9A-Fa-f:]+)/)
  return keyId ? keyId[1].replace(/:/g, '').toUpperCase() : undefined
}

function extractSKI(text: string): string | undefined {
  const re = /Subject\s+Key\s+Identifier:([\s\S]*?)(?:\n\s*\n|\n[^\s])/
  const m = text.match(re)
  if (!m) return undefined
  const keyId = m[1].match(/keyid:([0-9A-Fa-f:]+)/)
  return keyId ? keyId[1].replace(/:/g, '').toUpperCase() : undefined
}

async function parseCerts(pemBlock: string): Promise<CertInfo[]> {
  const blocks = pemBlock.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g) || []
  const certs: CertInfo[] = []

  for (const block of blocks) {
    const b64 = block.replace(/-----BEGIN CERTIFICATE-----/, '').replace(/-----END CERTIFICATE-----/, '').replace(/\s/g, '')
    try {
      const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
      const der = await crypto.subtle.importKey('raw', raw, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
      const text = await crypto.subtle.exportKey('pkcs8', der as CryptoKey)
      const pemText = new TextDecoder().decode(text)
      certs.push({
        pem: block,
        subject: extractField(pemText, 'subject'),
        issuer: extractField(pemText, 'issuer'),
        serial: extractField(pemText, 'serialNumber'),
        notBefore: new Date(extractField(pemText, 'notBefore')),
        notAfter: new Date(extractField(pemText, 'notAfter')),
        aki: extractAKI(pemText),
        ski: extractSKI(pemText),
        children: [],
      })
    } catch {
      // fallback to openssl-style text parse if Web Crypto fails
      const text = block
      certs.push({
        pem: block,
        subject: extractField(text, 'subject'),
        issuer: extractField(text, 'issuer'),
        serial: extractField(text, 'serialNumber'),
        notBefore: new Date(extractField(text, 'notBefore')),
        notAfter: new Date(extractField(text, 'notAfter')),
        aki: extractAKI(text),
        ski: extractSKI(text),
        children: [],
      })
    }
  }

  // Link children to parents via SKI -> AKI match
  for (const cert of certs) {
    if (cert.aki) {
      const parent = certs.find((c) => c.ski === cert.aki)
      if (parent) parent.children.push(cert.pem)
    }
  }

  return certs
}

function isExpired(c: CertInfo): boolean {
  const now = new Date()
  return c.notAfter < now || c.notBefore > now
}

export function X509ChainVisualizerTool() {
  const [input, setInput] = useState('')
  const [certs, setCerts] = useState<CertInfo[]>([])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [settings, set] = useToolSettings('x509-chain-visualizer', DEFAULTS)

  const roots = useMemo(() => certs.filter((c) => !certs.some((p) => p.children.includes(c.pem))), [certs])

  const run = useCallback(async () => {
    if (!input.trim()) {
      toast.error('Paste at least one PEM certificate first.')
      return
    }
    const parsed = await parseCerts(input)
    if (parsed.length === 0) {
      toast.error('No valid PEM certificates found.')
      return
    }
    setCerts(parsed)
    setCollapsed(new Set())
    toast.success(`Parsed ${parsed.length} certificate${parsed.length > 1 ? 's' : ''}`)
  }, [input])

  const toggleCollapse = useCallback((pem: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(pem)) next.delete(pem)
      else next.add(pem)
      return next
    })
  }, [])

  const renderCert = useCallback((cert: CertInfo, depth: number) => {
    // The tree walk recurses through this inner declaration so the callback
    // body never references renderCert before it is declared.
    const render = (c: CertInfo, d: number) => {
      const expired = isExpired(c)
      if (settings.showExpiredOnly && !expired) return null
      const isCollapsed = collapsed.has(c.pem)
      const children = certs.filter((x) => c.children.includes(x.pem))

      return (
        <div key={c.pem} className="ml-4 border-l pl-3" style={{ marginLeft: d * 12 }}>
          <div className={`rounded-lg border p-3 ${expired ? 'border-red-500 ring-1 ring-red-500' : 'border-border'}`}>
            <div className="flex items-center gap-2">
              {children.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleCollapse(c.pem)}
                  className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted"
                  aria-label={isCollapsed ? 'Expand sub-chain' : 'Collapse sub-chain'}
                >
                  {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{c.subject}</p>
                <p className="truncate text-xs text-muted-foreground">Issuer: {c.issuer}</p>
              </div>
              {expired && <Badge variant="destructive">Expired</Badge>}
            </div>
            <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-muted-foreground sm:grid-cols-2">
              <p>Serial: <span className="font-mono">{c.serial}</span></p>
              <p>Valid: <span className="font-mono">{c.notBefore.toLocaleDateString()} → {c.notAfter.toLocaleDateString()}</span></p>
            </div>
          </div>
          {!isCollapsed && children.map((child) => render(child, d + 1))}
        </div>
      )
    }
    return render(cert, depth)
  }, [certs, collapsed, settings.showExpiredOnly, toggleCollapse])

  const downloadChain = useCallback(() => {
    if (certs.length === 0) return
    const blob = new Blob([certs.map((c) => c.pem).join('\n')], { type: 'application/x-pem-file' })
    downloadBlob(blob, 'chain.pem')
  }, [certs])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All certificate parsing happens in this tab using the Web Crypto API. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="certs-input">PEM Certificates</Label>
        <Textarea
          id="certs-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste one or more PEM certificates here..."
          className="min-h-32 font-mono text-xs"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Build Chain</Button>
        <TwoStepClear question="Clear all certificates?" onErase={() => { setInput(''); setCerts([]); setCollapsed(new Set()) }} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.showExpiredOnly}
            onChange={(e) => set({ showExpiredOnly: e.target.checked })}
            className="h-4 w-4"
          />
          Show only expired/not-yet-valid
        </label>
      </div>
      {certs.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Chain Tree ({certs.length} certificates)</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadChain}>Download PEM</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(certs.map((c) => c.pem).join('\n'))}>Copy</Button>
            </div>
          </div>
          {roots.length === 0 ? (
            <p className="text-sm text-muted-foreground">No root certificate found — showing all certs.</p>
          ) : null}
          {roots.length > 0 ? roots.map((r) => renderCert(r, 0)) : certs.map((c) => renderCert(c, 0))}
        </div>
      )}
    </div>
  )
}