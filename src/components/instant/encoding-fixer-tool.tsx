'use client'

// Encoding Fixer — repairs mojibake text by re-decoding bytes that were
// misread as the wrong character set. All work happens in this tab using
// TextEncoder/TextDecoder, so nothing is ever sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const ENCODINGS = [
  { value: 'latin1', label: 'Latin-1 (ISO-8859-1)' },
  { value: 'windows1252', label: 'Windows-1252 (CP1252)' },
  { value: 'utf8', label: 'UTF-8' },
  { value: 'utf16le', label: 'UTF-16LE' },
  { value: 'ascii', label: 'ASCII' },
]

function decodeText(input: string, encoding: string): string {
  try {
    // Recover original bytes: each character in the mojibake text came
    // from one byte of the original encoding.
    const bytes = new Uint8Array(input.length)
    for (let i = 0; i < input.length; i++) {
      const code = input.charCodeAt(i)
      // For Latin-1/Windows-1252 misreads, code points are 1:1 with bytes.
      // For UTF-8 misread as Latin-1, each byte became a char 0-255.
      // If a char is above 255, it's likely a multi-byte sequence that
      // was decoded as UTF-8 — take the low byte as best effort.
      bytes[i] = code & 0xff
    }

    // The bytes we recovered were originally encoded with the "wrong"
    // encoding. Decode them with that encoding to get the original text.
    const decoder = new TextDecoder(encoding === 'latin1' ? 'iso-8859-1' : encoding)
    return decoder.decode(bytes)
  } catch {
    return ''
  }
}

export function EncodingFixerTool() {
  const [input, setInput] = useState('')
  const [wrongEncoding, setWrongEncoding] = useState('latin1')
  const [output, setOutput] = useState('')

  const [settings, setSettings] = useToolSettings('encoding-fixer', {
    wrongEncoding: 'latin1',
    autoFix: true,
  })

  const result = useMemo(() => {
    if (!input.trim()) return ''
    return decodeText(input, wrongEncoding)
  }, [input, wrongEncoding])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some garbled text first.')
      return
    }
    const fixed = decodeText(input, wrongEncoding)
    if (!fixed) {
      toast.error('Could not decode that text with the chosen encoding.')
      return
    }
    setOutput(fixed)
    toast.success('Text repaired.')
  }, [input, wrongEncoding])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('encoding-fixed.txt'))
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="garbled-input">Garbled text</Label>
        <Textarea
          id="garbled-input"
          value={input}
          onChange={(e) => { setInput(e.target.value); setOutput('') }}
          placeholder="Paste the mojibake text here…"
          rows={5}
          className="min-h-11 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="wrong-encoding">Text was incorrectly read as</Label>
        <Select
          id="wrong-encoding"
          value={wrongEncoding}
          onValueChange={(v) => { setWrongEncoding(v); setOutput('') }}
        >
          {ENCODINGS.map((enc) => (
            <option key={enc.value} value={enc.value}>{enc.label}</option>
          ))}
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <RefreshCw className="mr-2 h-4 w-4" />
        Fix encoding
      </Button>

      {result && (
        <div className="space-y-2">
          <Label>Repaired text</Label>
          <div className="rounded-md border bg-background p-3">
            <p className="whitespace-pre-wrap break-words text-sm">{result}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
