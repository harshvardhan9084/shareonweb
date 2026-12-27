'use client'

// Base64 Validator — validates Base64 strings, reports length/padding, and
// shows a decode preview. All parsing happens in this tab with plain browser APIs.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showPreview: true }

interface ValidationResult {
  valid: boolean
  urlSafe: boolean
  length: number
  padded: boolean
  paddingLength: number
  decodedBytes: number | null
  issues: { message: string; line: number; col: number }[]
}

function validateBase64(input: string): ValidationResult {
  const issues: ValidationResult['issues'] = []
  const lines = input.split('\n')
  let sawNonWhitespace = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    for (let j = 0; j < line.length; j++) {
      const ch = line[j]
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        if (sawNonWhitespace) {
          issues.push({ message: 'Embedded whitespace', line: i + 1, col: j + 1 })
        }
        continue
      }
      sawNonWhitespace = true
      if (ch === '=') {
        continue
      }
      const isStd = /[A-Za-z0-9+\/]/.test(ch)
      const isUrlSafe = /[A-Za-z0-9_-]/.test(ch)
      if (!isStd && !isUrlSafe) {
        issues.push({ message: `Invalid character '${ch}'`, line: i + 1, col: j + 1 })
      }
    }
  }

  const compact = input.replace(/[\s]/g, '')
  const urlSafe = /^[A-Za-z0-9_-]+={0,2}$/.test(compact)
  const isStd = /^[A-Za-z0-9+\/]+={0,2}$/.test(compact)
  const padded = compact.endsWith('=')
  const paddingLength = padded ? compact.match(/=+$/)?.[0].length ?? 0 : 0

  let valid = (urlSafe || isStd) && compact.length % 4 === 0
  if (valid && paddingLength > 2) valid = false

  let decodedBytes: number | null = null
  if (valid) {
    const noPad = compact.replace(/=+$/, '')
    decodedBytes = Math.floor((noPad.length * 3) / 4)
  }

  if (!compact) {
    issues.push({ message: 'Empty string', line: 1, col: 1 })
  } else if (compact.length % 4 !== 0) {
    issues.push({ message: 'Length not a multiple of 4', line: 1, col: compact.length })
  }

  return { valid, urlSafe, length: compact.length, padded, paddingLength, decodedBytes, issues }
}

function decodePreview(input: string): { text: string; isBinary: boolean; hex: string } {
  const compact = input.replace(/[\s]/g, '')
  try {
    const binary = atob(compact)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    let printable = 0
    for (let i = 0; i < Math.min(bytes.length, 200); i++) {
      const b = bytes[i]
      if (b >= 32 && b <= 126) printable++
    }
    const isBinary = bytes.length > 0 && printable / bytes.length < 0.8
    if (isBinary) {
      const hex = Array.from(bytes.slice(0, 200))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ')
      return { text: '', isBinary: true, hex }
    }
    const decoder = new TextDecoder('utf-8', { fatal: false })
    const text = decoder.decode(bytes.slice(0, 200))
    return { text, isBinary: false, hex: '' }
  } catch {
    return { text: '', isBinary: false, hex: '' }
  }
}

export function Base64ValidatorTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('base64-validator', DEFAULTS)

  const result = useMemo(() => validateBase64(value), [value])
  const preview = useMemo(() => (result.valid && settings.showPreview ? decodePreview(value) : null), [result.valid, settings.showPreview, value])

  const copyDecoded = () => {
    if (!preview) return
    const text = preview.isBinary
      ? preview.hex
      : preview.text
    copyWithFeedback(text)
    toast.success('Decoded content copied')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your Base64 string never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="base64-input">Base64 string</Label>
        <Textarea
          id="base64-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste Base64 here…"
          className="min-h-32 font-mono"
        />
      </div>

      {value && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.valid ? 'default' : 'destructive'}>
              {result.valid ? 'Valid' : 'Invalid'}
            </Badge>
            <Badge variant="outline">Length: {result.length}</Badge>
            {result.valid && (
              <>
                <Badge variant="outline">{result.padded ? `Padded (=${result.paddingLength})` : 'Unpadded'}</Badge>
                <Badge variant="outline">{result.urlSafe ? 'URL-safe' : 'Standard'}</Badge>
                <Badge variant="outline">≈ {result.decodedBytes} bytes decoded</Badge>
              </>
            )}
          </div>

          {result.issues.length > 0 && (
            <div className="rounded-md border border-border bg-background p-3 text-sm">
              <p className="font-medium mb-2">Issues found:</p>
              <ul className="list-disc pl-5 space-y-1">
                {result.issues.map((issue, i) => (
                  <li key={i} className="text-muted-foreground">
                    Line {issue.line}, column {issue.col}: {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Decode preview (first 200 chars)</Label>
                <Button variant="outline" size="sm" className="min-h-11" onClick={copyDecoded}>
                  Copy decoded
                </Button>
              </div>
              <div className="rounded-md border border-border bg-background p-3">
                {preview.isBinary ? (
                  <code className="font-mono text-xs break-all">{preview.hex}</code>
                ) : (
                  <code className="font-mono text-sm break-all whitespace-pre-wrap">{preview.text}</code>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {!value && (
        <p className="text-sm text-muted-foreground">Paste a Base64 string to validate it.</p>
      )}
    </div>
  )
}
