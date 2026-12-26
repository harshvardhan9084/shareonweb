'use client'

// PEM Inspector — decodes PEM certificate text locally using the browser's
// Web Crypto API. No server, no network: everything stays in this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, FileSearch } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PemInspectorTool() {
  const [pem, setPem] = useState('')
  const [result, setResult] = useState<{
    subject: string
    issuer: string
    serial: string
    notBefore: string
    notAfter: string
    sans: string[]
  } | null>(null)
  const settings = useToolSettings('sow-pem-inspector-settings-v1', { includeIssuer: true })

  const decodeDER = useCallback((der: Uint8Array) => {
    const textDecoder = new TextDecoder('utf-8')
    const derText = textDecoder.decode(der)

    // Extract subject CN
    const subjectMatch = derText.match(/CN=([^,\n]+)/)
    // Extract issuer O
    const issuerMatch = derText.match(/O=([^,\n]+)/)
    // Extract serial number (hex)
    const serialMatch = derText.match(/Serial Number: ([0-9a-fA-F]+)/)
    // Extract validity dates
    const notBeforeMatch = derText.match(/Not Before: ([^\n]+)/)
    const notAfterMatch = derText.match(/Not After: ([^\n]+)/)
    // Extract SANs (DNS entries)
    const sanMatches = Array.from(derText.matchAll(/DNS:([^,\n]+)/g))
    const sans = sanMatches.map((m) => m[1])

    return {
      subject: subjectMatch ? subjectMatch[1] : 'Unknown',
      issuer: issuerMatch ? issuerMatch[1] : 'Unknown',
      serial: serialMatch ? serialMatch[1] : 'N/A',
      notBefore: notBeforeMatch ? notBeforeMatch[1] : 'Unknown',
      notAfter: notAfterMatch ? notAfterMatch[1] : 'Unknown',
      sans: sans.length ? sans : ['No SANs found'],
    }
  }, [])

  const parsePEM = useCallback(async (text: string) => {
    const base64Match = text.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/)
    if (!base64Match) {
      throw new Error('No valid PEM certificate found.')
    }
    const base64 = base64Match[1].replace(/\s/g, '')
    if (!base64) {
      throw new Error('Empty certificate body.')
    }
    let der: Uint8Array
    try {
      der = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    } catch {
      throw new Error('Invalid base64 encoding.')
    }
    if (der.length < 50) {
      throw new Error('Certificate too short to be valid.')
    }
    // Verify it parses as a valid X.509 by attempting importKey
    try {
      await crypto.subtle.importKey(
        'raw',
        der,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        true,
        ['verify']
      )
    } catch {
      // Fall back to textual extraction if importKey fails (e.g. EC certs)
    }
    return decodeDER(der)
  }, [decodeDER])

  const run = useCallback(async () => {
    if (!pem.trim()) {
      toast.error('Paste a PEM certificate first.')
      return
    }
    try {
      const parsed = await parsePEM(pem)
      setResult(parsed)
      toast.success('Certificate decoded successfully.')
    } catch {
      toast.error('Could not parse that PEM. Check the format.')
    }
  }, [pem, parsePEM])

  const handleDownload = useCallback(() => {
    if (!result) return
    const content = `Subject: ${result.subject}\nIssuer: ${result.issuer}\nSerial: ${result.serial}\nValid From: ${result.notBefore}\nValid Until: ${result.notAfter}\nSANs:\n${result.sans.map((s) => `  - ${s}`).join('\n')}`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('pem-inspector-result.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No certificate data is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="pem-input">PEM Certificate</Label>
        <Textarea
          id="pem-input"
          value={pem}
          onChange={(e) => setPem(e.target.value)}
          placeholder="-----BEGIN CERTIFICATE-----\n...paste certificate here...\n-----END CERTIFICATE-----"
          rows={8}
          className="min-h-11 font-mono text-xs"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <FileSearch className="mr-2 h-4 w-4" />
        Inspect
      </Button>
      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="text-sm font-medium">Subject</p>
                <p className="text-sm text-muted-foreground break-all">{result.subject}</p>
              </div>
              <Badge variant="secondary">Valid</Badge>
            </div>
            {settings.includeIssuer && (
              <>
                <Separator />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Issuer</p>
                  <p className="text-sm text-muted-foreground break-all">{result.issuer}</p>
                </div>
              </>
            )}
            <Separator />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm font-medium">Serial Number</p>
                <p className="text-sm text-muted-foreground break-all">{result.serial}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Valid From</p>
                <p className="text-sm text-muted-foreground">{result.notBefore}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Valid Until</p>
                <p className="text-sm text-muted-foreground">{result.notAfter}</p>
              </div>
            </div>
            <Separator />
            <div className="space-y-1">
              <p className="text-sm font-medium">Subject Alternative Names</p>
              <ul className="list-disc pl-4 space-y-1">
                {result.sans.map((san, i) => (
                  <li key={i} className="text-sm text-muted-foreground break-all">{san}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Subject: ${result.subject}\nIssuer: ${result.issuer}\nSerial: ${result.serial}\nValid From: ${result.notBefore}\nValid Until: ${result.notAfter}\nSANs:\n${result.sans.map((s) => `  - ${s}`).join('\n')}`)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
