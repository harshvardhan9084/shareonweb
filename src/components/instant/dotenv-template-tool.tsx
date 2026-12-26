'use client'

// Env Template Maker — reads .env content and outputs a .env.example with
// all values blanked, keeping keys, comments, and spacing intact. All logic
// stays in the browser; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { Check, Copy, Download, FileUp } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DotenvTemplateTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useToolSettings('dotenv-template', { keepComments: true })

  const blankValues = useCallback((text: string) => {
    const lines = text.split(/\r?\n/)
    const result = lines.map((line) => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) return line
      const eqIndex = line.indexOf('=')
      if (eqIndex === -1) return line
      const key = line.slice(0, eqIndex + 1)
      const trailing = line.slice(eqIndex + 1).match(/\s*$/)?.[0] ?? ''
      return key + trailing
    })
    return result.join('\n')
  }, [])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste your .env content first.')
      return
    }
    const out = blankValues(input)
    setOutput(out)
    if (!out) toast.error('Could not generate a template from that input.')
  }, [input, blankValues])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setInput(text)
      const out = blankValues(text)
      setOutput(out)
      if (!out) toast.error('No values found to blank in that file.')
    }
    reader.readAsText(file)
  }, [blankValues])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('.env.example'))
  }, [output])

  const handleCopy = useCallback(async () => {
    await copyWithFeedback(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [output])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your .env never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="env-input">Paste your .env content</Label>
        <Textarea
          id="env-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="DB_HOST=localhost\nDB_USER=admin\nDB_PASS=secret"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Generate Template
        </Button>
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => fileRef.current?.click()}
        >
          <FileUp className="mr-2 h-4 w-4" />
          Pick File
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".env,.txt"
          className="hidden"
          aria-label="Choose an .env file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
            e.target.value = ''
          }}
        />
      </div>

      {output && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold">.env.example</h2>
            <div className="ml-auto flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleCopy}
              >
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 font-mono text-sm">
            {output}
          </pre>
        </div>
      )}
    </div>
  )
}
