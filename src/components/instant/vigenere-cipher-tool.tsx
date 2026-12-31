'use client'

// Vigenere Cipher — encode or decode text with a keyword using the classic
// A–Z Vigenere table. All math happens in this tab with plain JavaScript.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Toggle } from '@/components/ui/toggle'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'encode' as 'encode' | 'decode' }

function vigenere(text: string, keyword: string, mode: 'encode' | 'decode'): string {
  const key = keyword.toLowerCase().replace(/[^a-z]/g, '')
  if (key.length === 0) return text
  let keyIndex = 0
  let out = ''
  for (const ch of text) {
    const isLower = ch >= 'a' && ch <= 'z'
    const isUpper = ch >= 'A' && ch <= 'Z'
    if (!isLower && !isUpper) {
      out += ch
      continue
    }
    const base = isLower ? 97 : 65
    const offset = key.charCodeAt(keyIndex % key.length) - 97
    const shift = mode === 'encode' ? offset : (26 - offset) % 26
    const code = ((ch.charCodeAt(0) - base + shift) % 26) + base
    out += String.fromCharCode(code)
    keyIndex++
  }
  return out
}

export function VigenereCipherTool() {
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const [settings, set] = useToolSettings('vigenere-cipher', DEFAULTS)

  const result = useMemo(
    () => vigenere(text, keyword, settings.mode),
    [text, keyword, settings.mode]
  )

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'vigenere-output.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your message and keyword are processed entirely on this device. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="vigenere-keyword">Keyword</Label>
        <Input
          id="vigenere-keyword"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="e.g. lemon"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="vigenere-text">Message</Label>
        <Input
          id="vigenere-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your message here…"
          className="min-h-11"
        />
      </div>
      <div className="flex items-center gap-2">
        <Toggle
          pressed={settings.mode === 'encode'}
          onPressedChange={(pressed) => set({ mode: pressed ? 'encode' : 'decode' })}
          className="min-h-11"
        >
          {settings.mode === 'encode' ? 'Encode' : 'Decode'}
        </Toggle>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
