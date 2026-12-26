'use client'

// Text to Binary — encode text into binary bytes and decode binary back to text.
// Everything runs in this tab using TextEncoder/TextDecoder; nothing is sent anywhere.

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Mode = 'encode' | 'decode'

export function TextToBinaryTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<Mode>('encode')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('text-to-binary', { autoRun: true })

  const encode = useCallback((text: string): string => {
    const bytes = new TextEncoder().encode(text)
    return Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' ')
  }, [])

  const decode = useCallback((binary: string): string => {
    const cleaned = binary.replace(/[^01]/g, '')
    if (!cleaned) {
      throw new Error('Binary must contain only 0s and 1s.')
    }
    if (cleaned.length % 8 !== 0) {
      throw new Error('Binary length must be a multiple of 8 bits.')
    }
    const bytes = new Uint8Array(cleaned.length / 8)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2)
    }
    return new TextDecoder().decode(bytes)
  }, [])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error(mode === 'encode' ? 'Type some text to encode.' : 'Paste binary to decode.')
      setOutput('')
      return
    }
    try {
      const result = mode === 'encode' ? encode(input) : decode(input)
      setOutput(result)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.')
      setOutput('')
    }
  }, [input, mode, encode, decode])

  useEffect(() => {
    if (settings.autoRun && input.trim()) {
      try {
        setOutput(mode === 'encode' ? encode(input) : decode(input))
      } catch {
        // keep previous output on invalid input while typing
      }
    }
  }, [input, mode, settings.autoRun, encode, decode])

  const download = useCallback(() => {
    if (!output) return
    const name = safeFilename('binary-output.txt')
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), name)
  }, [output])

  const clearAll = useCallback(() => {
    setInput('')
    setOutput('')
    setCopied(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="mode">Mode</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <SelectTrigger id="mode" className="min-h-11">
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="encode">Text → Binary</SelectItem>
              <SelectItem value="decode">Binary → Text</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          {mode === 'encode' ? 'Encode' : 'Decode'}
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="input">{mode === 'encode' ? 'Text input' : 'Binary input'}</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'encode' ? 'Type or paste text here…' : 'Paste binary (spaces allowed) here…'}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="output">Result</Label>
          <div className="flex flex-col gap-2">
            <Textarea
              id="output"
              value={output}
              readOnly
              className="min-h-32 font-mono text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 flex-1 sm:flex-none"
                onClick={() => {
                  copyWithFeedback(output)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1 sm:flex-none" onClick={download}>
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1 sm:flex-none" onClick={clearAll}>
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}