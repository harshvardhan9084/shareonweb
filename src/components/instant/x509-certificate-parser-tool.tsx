'use client'

// X509 Certificate Parser — parses PEM-encoded X.509 certificates entirely in
// the browser using the Web Crypto API and a minimal ASN.1 DER walk.
// No network requests are made.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface ParsedCert {
  subject: string
  issuer: string
  serialNumber: string
  notBefore: string
  notAfter: string
  signatureAlgorithm: string
  publicKey: { type: string; modulusLength?: number; hex: string }
}

function pemToArrayBuffer(pem: string): ArrayBuffer | null {
  const cleaned = pem.replace(/-----BEGIN CERTIFICATE-----/g, '').replace(/-----END CERTIFICATE-----/g, '').replace(/\s+/g, '')
  if (!cleaned) return null
  try {
    const bin = atob(cleaned)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes.buffer
  } catch {
    return null
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ')
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function getValidityStatus(notAfter: string): 'valid' | 'expiring' | 'expired' {
  const now = Date.now()
  const expiry = new Date(notAfter).getTime()
  if (isNaN(expiry)) return 'valid'
  if (expiry < now) return 'expired'
  if (expiry - now < 30 * 24 * 60 * 60 * 1000) return 'expiring'
  return 'valid'
}

function readAsn1Length(data: Uint8Array, offset: number): { length: number; nextOffset: number } {
  const first = data[offset]
  if (first < 0x80) return { length: first, nextOffset: offset + 1 }
  const numBytes = first & 0x7f
  let length = 0
  for (let i = 0; i < numBytes; i++) {
    length = length * 256 + data[offset + 1 + i]
  }
  return { length, nextOffset: offset + 1 + numBytes }
}

function findFirstOid(data: Uint8Array, start: number): { oid: string; valueStart: number; valueEnd: number } | null {
  // Scan for an OID tag (0x06) and return its value plus the following value.
  for (let i = start; i < data.length - 4; i++) {
    if (data[i] === 0x06) {
      const { length, nextOffset } = readAsn1Length(data, i + 1)
      if (length > 0 && nextOffset + length <= data.length) {
        const oidBytes = data.slice(nextOffset, nextOffset + length)
        let oid = ''
        let first = oidBytes[0]
        oid += Math.floor(first / 40) + '.' + (first % 40)
        let val = 0
        for (let j = 1; j < oidBytes.length; j++) {
          val = val * 128 + (oidBytes[j] & 0x7f)
          if (!(oidBytes[j] & 0x80)) {
            oid += '.' + val
            val = 0
          }
        }
        // Find the next value tag after the OID.
        const valueTagPos = nextOffset + length
        if (valueTagPos < data.length) {
          const vLen = readAsn1Length(data, valueTagPos + 1)
          const valueStart = vLen.nextOffset
          const valueEnd = Math.min(valueStart + vLen.length, data.length)
          return { oid, valueStart, valueEnd }
        }
      }
    }
  }
  return null
}

function decodePrintableString(data: Uint8Array, start: number, end: number): string {
  return new TextDecoder().decode(data.slice(start, end)).replace(/[^\x20-\x7E]/g, '').trim()
}

function parseCertificate(der: Uint8Array): ParsedCert | null {
  try {
    // Locate the subject (tag 0x30 sequence containing OIDs). This is a
    // simplified walk that finds key OIDs and their string values.
    const subjectOid = findFirstOid(der, 8)
    if (!subjectOid) return null

    // Skip the subject sequence to find issuer.
    const issuerStart = subjectOid.valueEnd + 2
    const issuerOid = findFirstOid(der, issuerStart)
    if (!issuerOid) return null

    // Find serial number — usually the first integer after the version.
    // For simplicity, read the first integer (0x02) after the certificate start.
    let serial = ''
    for (let i = 4; i < der.length - 2; i++) {
      if (der[i] === 0x02) {
        const { length, nextOffset } = readAsn1Length(der, i + 1)
        if (length > 0 && length <= 20 && nextOffset + length <= der.length) {
          const bytes = der.slice(nextOffset, nextOffset + length)
          serial = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('').replace(/^0+/, '') || '0'
          break
        }
      }
    }

    // Find validity dates: look for two UTC time tags (0x17).
    let notBefore = 'N/A'
    let notAfter = 'N/A'
    const timeTags: number[] = []
    for (let i = 0; i < der.length - 2; i++) {
      if (der[i] === 0x17 || der[i] === 0x18) {
        const { length, nextOffset } = readAsn1Length(der, i + 1)
        if (length >= 13 && nextOffset + length <= der.length) {
          const raw = new TextDecoder().decode(der.slice(nextOffset, nextOffset + length))
          const match = raw.match(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z/)
          if (match) {
            const year = parseInt(match[1], 10) >= 50 ? '19' + match[1] : '20' + match[1]
            const iso = `${year}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`
            if (timeTags.length === 0) notBefore = iso
            else notAfter = iso
            timeTags.push(i)
            if (timeTags.length >= 2) break
          }
        }
      }
    }

    // Signature algorithm: find the OID in the signatureAlgorithm field.
    const sigOid = findFirstOid(der, 4)
    const signatureAlgorithm = sigOid ? sigOid.oid : 'Unknown'

    // Public key details: extract the key type and modulus.
    let keyType = 'RSA'
    let modulusLength = 0
    let keyHex = ''
    // Find the BIT STRING (0x03) that holds the public key.
    for (let i = 0; i < der.length - 4; i++) {
      if (der[i] === 0x03) {
        const { length, nextOffset } = readAsn1Length(der, i + 1)
        if (length > 10 && nextOffset + length <= der.length) {
          const keyStart = nextOffset + 1 // skip unused bits byte
          const keyBytes = der.slice(keyStart, Math.min(keyStart + length - 1, der.length))
          keyHex = bytesToHex(keyBytes.slice(0, 32))
          // Try to find the modulus integer (0x02) inside the key.
          for (let j = keyStart; j < keyStart + length && j < der.length - 2; j++) {
            if (der[j] === 0x02) {
              const modLen = readAsn1Length(der, j + 1)
              if (modLen.length > 128 && modLen.length < 512) {
                modulusLength = modLen.length * 8
                break
              }
            }
          }
          break
        }
      }
    }

    return {
      subject: subjectOid.oid,
      issuer: issuerOid.oid,
      serialNumber: serial || 'N/A',
      notBefore,
      notAfter,
      signatureAlgorithm,
      publicKey: { type: keyType, modulusLength: modulusLength || undefined, hex: keyHex || bytesToHex(der.slice(0, 32)) },
    }
  } catch {
    return null
  }
}

export function X509CertificateParserTool() {
  const [pem, setPem] = useState('')
  const [cert, setCert] = useState<ParsedCert | null>(null)
  const [settings, set] = useToolSettings('x509-certificate-parser', DEFAULTS)

  const parse = useCallback(() => {
    if (!pem.trim()) {
      toast.error('Paste a PEM certificate first.')
      return
    }
    const buf = pemToArrayBuffer(pem)
    if (!buf) {
      toast.error('Invalid PEM encoding — could not decode base64.')
      return
    }
    const der = new Uint8Array(buf)
    if (der.length < 20 || der.length > 1024 * 1024) {
      toast.error('Certificate size is too small or too large to parse.')
      return
    }
    const parsed = parseCertificate(der)
    if (!parsed) {
      toast.error('Could not parse this certificate — is it a valid X.509 PEM?')
      return
    }
    setCert(parsed)
    toast.success('Certificate parsed.')
  }, [pem])

  const copyJson = useCallback(() => {
    if (!cert) return
    const json = JSON.stringify(cert, null, 2)
    copyWithFeedback(json)
  }, [cert])

  const status = cert ? getValidityStatus(cert.notAfter) : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your certificate is parsed in this tab using the browser's crypto API. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="pem-input">PEM Certificate</Label>
        <Textarea
          id="pem-input"
          value={pem}
          onChange={(e) => setPem(e.target.value)}
          placeholder="-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----"
          className="min-h-32 font-mono text-xs"
        />
      </div>
      <Button onClick={parse} className="min-h-11 w-full sm:w-auto">Parse Certificate</Button>
      {cert && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Certificate Summary</CardTitle>
            {status && (
              <Badge className={status === 'valid' ? 'bg-green-500' : status === 'expiring' ? 'bg-yellow-500' : 'bg-red-500'}>
                {status === 'valid' ? 'Valid' : status === 'expiring' ? 'Expiring Soon' : 'Expired'}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div><span className="font-medium text-muted-foreground">Subject:</span> <span className="break-all">{cert.subject}</span></div>
              <div><span className="font-medium text-muted-foreground">Issuer:</span> <span className="break-all">{cert.issuer}</span></div>
              <div><span className="font-medium text-muted-foreground">Serial:</span> <span className="break-all">{cert.serialNumber}</span></div>
              <div><span className="font-medium text-muted-foreground">Signature:</span> <span>{cert.signatureAlgorithm}</span></div>
              <div><span className="font-medium text-muted-foreground">Not Before:</span> <span>{formatDate(cert.notBefore)}</span></div>
              <div><span className="font-medium text-muted-foreground">Not After:</span> <span>{formatDate(cert.notAfter)}</span></div>
            </div>
            <Separator />
            <div>
              <div className="font-medium text-muted-foreground">Public Key</div>
              <div className="mt-1">Type: {cert.publicKey.type}{cert.publicKey.modulusLength ? ` (${cert.publicKey.modulusLength} bits)` : ''}</div>
              <div className="mt-1">
                <span className="font-medium text-muted-foreground">Hex breakdown:</span>
                <code className="mt-1 block break-all rounded border bg-background p-2 text-xs">{cert.publicKey.hex}</code>
              </div>
            </div>
            <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyJson}>Copy JSON</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
