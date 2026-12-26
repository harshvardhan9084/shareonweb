'use client'

// Vigenere Cipher — encrypts and decrypts text using a keyword-based
// polyalphabetic shift. All math happens in this tab with the standard
// browser API, so the message never leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function VigenereCipherTool() {
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)

  const [settings, setSettings] = useToolSettings('vigenere-cipher', { mode: 'encode' as 'encode' | 'decode' })

  const cleanKeyword = useMemo(() => keyword.toUpperCase().replace(/[^A-Z]/g, ''), [keyword])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter a message first.')
      return
    }
    if (!cleanKeyword) {
      toast.error('Enter a keyword with at least one letter.')
      return
    }

    const keywordLen = cleanKeyword.length
    let keyIndex = 0
    let out = ''

    for (const ch of text) {
      const code = ch.charCodeAt(0)
      if (code >= 65 && code <= 90) {
        const shift = cleanKeyword.charCodeAt(keyIndex % keywordLen) - 65
        const shifted = (code - 65 + (mode === 'encode' ? shift : -shift + 26)) % 26
        out += String.fromCharCode(shifted + 65)
        keyIndex++
      } else if (code >= 97 && code <= 122) {
        const shift = cleanKeyword.charCodeAt(keyIndex % keywordLen) - 65
        const shifted = (code - 97 + (mode === 'encode' ? shift : -shift + 26)) % 26
        out += String.fromCharCode(shifted + 97)
        keyIndex++
      } else {
        out += ch
      }
    }

    setResult(out)
    if (!out) toast.error('No letters to transform.')
  }, [text, cleanKeyword, mode])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    const filename = safeFilename(`${mode === 'encode' ? 'encoded' : 'decoded'}-vigenere.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, mode])

  const handleClear = useCallback(() => {
    setText('')
    setKeyword('')
    setResult('')
  }, [])

  const handleModeChange = useCallback((value: string) => {
    const newMode = value === 'decode' ? 'decode' : 'encode'
    setMode(newMode)
    settings.mode = newMode
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="vigenere-text">Message</Label>
        <Input
          id="vigenere-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your message…"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="vigenere-keyword">Keyword</Label>
        <Input
          id="vigenere-keyword"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="e.g. LEMON"
          className="min-h-11 uppercase"
        />
      </div>

      <div className="space-y-2">
        <Label>Mode</Label>
        <RadioGroup value={mode} onValueChange={handleModeChange} className="flex gap-4">
          <div className="flex items-center gap-2">
            <RadioGroupItem value="encode" id="mode-encode" className="h-5 w-5" />
            <Label htmlFor="mode-encode" className="cursor-pointer">Encode</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="decode" id="mode-decode" className="h-5 w-5" />
            <Label htmlFor="mode-decode" className="cursor-pointer">Decode</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          {mode === 'encode' ? 'Encode' : 'Decode'}
        </Button>
        <Button variant="outline" onClick={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
