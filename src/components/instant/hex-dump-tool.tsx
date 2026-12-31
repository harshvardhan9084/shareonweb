'use client'

// Hex Dump — inspect any file or text as a classic hex and ASCII dump.
// Everything is read and formatted in this tab with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  DropZone,
  downloadBlob,
  PrivacyStrip,
  formatBytes,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { upper: false }

export function HexDumpTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [byteCount, setByteCount] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [settings, set] = useToolSettings('hex-dump', DEFAULTS)

  const computeDump = useCallback(
    (bytes: Uint8Array, label: string) => {
      const hex = settings.upper ? '0123456789ABCDEF' : '0123456789abcdef'
      const lines: string[] = []
      for (let i = 0; i < bytes.length; i += 16) {
        const slice = bytes.slice(i, i + 16)
        const offset = i.toString(16).padStart(8, '0')
        const hexPart = Array.from(slice)
          .map((b) => hex[b >> 4] + hex[b & 15])
          .join(' ')
          .padEnd(47, ' ')
        const asciiPart = Array.from(slice)
          .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
          .join('')
        lines.push(`${offset}  ${hexPart}  |${asciiPart}|`)
      }
      setResult(lines.join('\n'))
      setByteCount(bytes.length)
      setCharCount(label.length)
    },
    [settings.upper]
  )

  const runFromText = useCallback(() => {
    if (!input) {
      toast.error('Enter some text or pick a file first.')
      return
    }
    const bytes = new TextEncoder().encode(input)
    computeDump(bytes, input)
  }, [input, computeDump])

  const runFromFile = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const bytes = new Uint8Array(reader.result as ArrayBuffer)
        computeDump(bytes, file.name)
        toast.success(`Read ${formatBytes(bytes.length)} from ${file.name}`)
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsArrayBuffer(file)
    },
    [computeDump]
  )

  const loadSample = useCallback(() => {
    const sample = 'Hello, Hex! 123\n\tThis is a sample.'
    setInput(sample)
    computeDump(new TextEncoder().encode(sample), sample)
  }, [computeDump])

  const downloadDump = useCallback(() => {
    if (!result) {
      toast.error('Generate a dump first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'hex-dump.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — files are read locally and never leave your device." />

      <DropZone
        onFiles={runFromFile}
        title="Drop a file to dump"
        hint="or click to browse — any file works"
        accept="*"
        multiple={false}
      />

      <div className="space-y-2">
        <Label htmlFor="hex-input">Text input</Label>
        <Textarea
          id="hex-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste or type text here…"
          rows={4}
          className="min-h-11 font-mono"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={runFromText} className="min-h-11">
          Generate dump
        </Button>
        <Button variant="outline" onClick={loadSample} className="min-h-11">
          Load sample
        </Button>
        <div className="flex items-center gap-2">
          <Switch
            id="upper-hex"
            checked={settings.upper}
            onCheckedChange={(v) => set({ upper: v })}
          />
          <Label htmlFor="upper-hex" className="text-sm">
            Uppercase hex
          </Label>
        </div>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{formatBytes(byteCount)} · {charCount} characters</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <pre className="flex-1 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed whitespace-pre">
              {result}
            </pre>
            <div className="flex shrink-0 flex-row gap-2 sm:flex-col">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadDump}>
                Download
              </Button>
              <TwoStepClear
                question="Clear the dump?"
                onErase={() => { setInput(''); setResult(''); setByteCount(0); setCharCount(0) }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
