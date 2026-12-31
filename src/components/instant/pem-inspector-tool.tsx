'use client'

// PEM Inspector — decodes PEM-encoded X.509 certificates locally via Web Crypto.
// The certificate text is parsed in this tab and never leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lastInput: '' }

interface CertInfo {
  subject: string
  issuer: string
  notBefore: string
  notAfter: string
  san: string[]
  algorithm: string
  fingerprint: string
}

function pemToDer(pem: string): ArrayBuffer {
  const base64 = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

function decodeAsn1(der: ArrayBuffer): Record<string, unknown> {
  const view = new DataView(der)
  const bytes = new Uint8Array(der)
  const readLen = (offset: number): number => {
    const first = view.getUint8(offset)
    if (first < 0x80) return first
    const count = first & 0x7f
    let len = 0
    for (let i = 0; i < count; i++) len = len * 256 + view.getUint8(offset + 1 + i)
    return len
  }
  const readString = (offset: number, len: number): string => {
    const decoder = new TextDecoder()
    return decoder.decode(bytes.subarray(offset, offset + len)).trim()
  }
  const findOid = (start: number, end: number): string | null => {
    let i = start
    while (i < end) {
      const tag = view.getUint8(i)
      const len = readLen(i + 1)
      const contentStart = i + 2 + (view.getUint8(i + 1) >= 0x80 ? (view.getUint8(i + 1) & 0x7f) : 0)
      if (tag === 0x06) {
        const oidBytes = bytes.subarray(contentStart, contentStart + len)
        const oid = [oidBytes[0] / 40, oidBytes[0] % 40]
        let val = 0
        for (let j = 1; j < oidBytes.length; j++) {
          val = val * 128 + (oidBytes[j] & 0x7f)
          if (!(oidBytes[j] & 0x80)) {
            oid.push(val)
            val = 0
          }
        }
        return oid.join('.')
      }
      i = contentStart + len
    }
    return null
  }
  const findStrings = (start: number, end: number): string[] => {
    const out: string[] = []
    let i = start
    while (i < end) {
      const tag = view.getUint8(i)
      const len = readLen(i + 1)
      const contentStart = i + 2 + (view.getUint8(i + 1) >= 0x80 ? (view.getUint8(i + 1) & 0x7f) : 0)
      if (tag === 0x0c || tag === 0x13 || tag === 0x16) {
        out.push(readString(contentStart, len))
      }
      i = contentStart + len
    }
    return out
  }
  const findDates = (start: number, end: number): string[] => {
    const out: string[] = []
    let i = start
    while (i < end) {
      const tag = view.getUint8(i)
      const len = readLen(i + 1)
      const contentStart = i + 2 + (view.getUint8(i + 1) >= 0x80 ? (view.getUint8(i + 1) & 0x7f) : 0)
      if (tag === 0x17 || tag === 0x18) {
        const raw = readString(contentStart, len)
        const date = new Date(raw.length === 13 ? `20${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4, 6)}T${raw.slice(6, 8)}:${raw.slice(8, 10)}:${raw.slice(10, 12)}Z` : raw)
        out.push(date.toISOString())
      }
      i = contentStart + len
    }
    return out
  }
  const findSan = (start: number, end: number): string[] => {
    let i = start
    while (i < end) {
      const tag = view.getUint8(i)
      const len = readLen(i + 1)
      const contentStart = i + 2 + (view.getUint8(i + 1) >= 0x80 ? (view.getUint8(i + 1) & 0x7f) : 0)
      if (tag === 0x30 && len > 2) {
        const inner = findSan(contentStart, contentStart + len)
        if (inner.length) return inner
      }
      if (tag === 0x03 && len > 4) {
        const octets = bytes.subarray(contentStart + 1, contentStart + len)
        const sanList: string[] = []
        let j = 0
        while (j < octets.length) {
          const sanTag = octets[j]
          const sanLen = octets[j + 1]
          if (sanTag === 0x82) {
            sanList.push(readString(contentStart + 1 + j + 2, sanLen))
          } else if (sanTag === 0x87) {
            const ip = Array.from(octets.subarray(j + 2, j + 2 + sanLen)).join('.')
            sanList.push(`IP: ${ip}`)
          }
          j += 2 + sanLen
        }
        if (sanList.length) return sanList
      }
      i = contentStart + len
    }
    return []
  }
  const subjectStart = bytes.findIndex((b, i) => b === 0x30 && view.getUint8(i + 1) === 0x31 && i > 0)
  const subjectEnd = subjectStart >= 0 ? subjectStart + 2 + readLen(subjectStart + 1) : -1
  const issuerStart = subjectEnd >= 0 ? bytes.findIndex((b, i) => b === 0x30 && view.getUint8(i + 1) === 0x31 && i > subjectEnd) : -1
  const issuerEnd = issuerStart >= 0 ? issuerStart + 2 + readLen(issuerStart + 1) : -1
  const validityStart = issuerEnd >= 0 ? issuerEnd : -1
  const validityEnd = validityStart >= 0 ? validityStart + 2 + readLen(validityStart + 1) : -1
  const sanStart = validityEnd >= 0 ? bytes.findIndex((b, i) => b === 0x03 && view.getUint8(i + 1) === 0x00 && i > validityEnd) : -1
  const sanEnd = sanStart >= 0 ? sanStart + 2 + readLen(sanStart + 1) : -1
  return {
    subject: subjectStart >= 0 ? findStrings(subjectStart, subjectEnd).join(', ') : '',
    issuer: issuerStart >= 0 ? findStrings(issuerStart, issuerEnd).join(', ') : '',
    notBefore: validityStart >= 0 ? findDates(validityStart, validityEnd)[0] || '' : '',
    notAfter: validityStart >= 0 ? findDates(validityStart, validityEnd)[1] || '' : '',
    san: sanStart >= 0 ? findSan(sanStart, sanEnd) : [],
    algorithm: findOid(0, bytes.length) || '',
    fingerprint: ''
  }
}

async function inspectPem(pem: string): Promise<CertInfo> {
  const der = pemToDer(pem)
  const info = decodeAsn1(der)
  const hash = await crypto.subtle.digest('SHA-256', der)
  const fingerprint = Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join(':')
  const algMap: Record<string, string> = {
    '1.2.840.113549.1.1.1': 'RSA',
    '1.2.840.10045.2.1': 'EC',
    '1.2.840.113549.1.1.10': 'RSA-PSS',
    '1.3.101.112': 'Ed25519',
    '1.3.101.110': 'Ed448'
  }
  return {
    subject: info.subject as string,
    issuer: info.issuer as string,
    notBefore: info.notBefore as string,
    notAfter: info.notAfter as string,
    san: info.san as string[],
    algorithm: algMap[info.algorithm as string] || (info.algorithm as string) || 'Unknown',
    fingerprint
  }
}

function formatDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString()
}

export function PemInspectorTool() {
  const [input, setInput] = useState('')
  const [cert, setCert] = useState<CertInfo | null>(null)
  const [settings, set] = useToolSettings('pem-inspector', DEFAULTS)

  const run = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste a PEM certificate first.')
      return
    }
    if (!trimmed.includes('BEGIN CERTIFICATE')) {
      toast.error('That does not look like a PEM certificate.')
      return
    }
    try {
      const info = await inspectPem(trimmed)
      setCert(info)
      set({ lastInput: trimmed })
    } catch {
      toast.error('Could not decode this certificate. Check the PEM text.')
    }
  }, [input, set])

  const copyField = (value: string) => {
    if (value) copyWithFeedback(value)
  }

  const copySan = () => {
    if (cert?.san.length) copyWithFeedback(cert.san.join('\n'))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your certificate is decoded in this tab with Web Crypto — it never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="pem-input">PEM certificate</Label>
        <Textarea
          id="pem-input"
          placeholder="-----BEGIN CERTIFICATE-----
..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-40 font-mono text-xs"
          spellCheck={false}
        />
        <TwoStepClear
          onErase={() => {
            setInput('')
            setCert(null)
          }}
          question="Clear the certificate input?"
          className=""
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Inspect</Button>
      {cert && (
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{cert.algorithm}</Badge>
              <Badge variant="outline">SHA-256</Badge>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <div className="font-medium text-muted-foreground">Subject</div>
                <button type="button" onClick={() => copyField(cert.subject)} className="w-full text-left break-all hover:text-primary">
                  {cert.subject || '—'}
                </button>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">Issuer</div>
                <button type="button" onClick={() => copyField(cert.issuer)} className="w-full text-left break-all hover:text-primary">
                  {cert.issuer || '—'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="font-medium text-muted-foreground">Not before</div>
                  <div>{formatDate(cert.notBefore)}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Not after</div>
                  <div>{formatDate(cert.notAfter)}</div>
                </div>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">Subject Alternative Names</div>
                {cert.san.length ? (
                  <button type="button" onClick={copySan} className="w-full text-left break-all hover:text-primary">
                    {cert.san.join(', ')}
                  </button>
                ) : (
                  <div>—</div>
                )}
              </div>
              <div>
                <div className="font-medium text-muted-foreground">Fingerprint</div>
                <button type="button" onClick={() => copyField(cert.fingerprint)} className="w-full text-left break-all font-mono text-xs hover:text-primary">
                  {cert.fingerprint}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}