'use client'

// Template Literal Converter — converts between plain JS strings and template
// literals (backticks with ${} interpolation). All processing happens in the
// browser, nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { direction: 'to-template' }

function escapeTemplateLiteral(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
}

function unescapeTemplateLiteral(str: string): string {
  return str
    .replace(/\\\\`/g, '`')
    .replace(/\\\\\$/g, '$')
    .replace(/\\\\n/g, '\n')
    .replace(/\\\\r/g, '\r')
    .replace(/\\\\t/g, '\t')
    .replace(/\\\\/g, '\\')
}

export function TemplateLiteralConvertTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('template-literal-convert', DEFAULTS)

  const convert = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some text to convert.')
      setOutput('')
      return
    }
    if (settings.direction === 'to-template') {
      setOutput(`\`${escapeTemplateLiteral(input)}\``)
    } else {
      setOutput(unescapeTemplateLiteral(input))
    }
  }, [input, settings.direction])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'converted.txt')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This conversion happens entirely in your browser tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="direction">Conversion direction</Label>
        <Select value={settings.direction} onValueChange={(v) => set({ direction: v })}>
          <SelectTrigger id="direction" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="to-template">String to template literal</SelectItem>
            <SelectItem value="to-string">Template literal to string</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="src">Input</Label>
        <Textarea
          id="src"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={settings.direction === 'to-template' ? "const name = 'World';" : '`Hello ${name}!`'}
          className="min-h-28 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={convert} className="min-h-11 w-full sm:w-auto">Convert</Button>
        <Button variant="outline" onClick={() => { setInput(''); setOutput('') }} className="min-h-11 w-full sm:w-auto">Clear</Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="out">Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <code id="out" className="flex-1 break-all rounded-md border bg-background p-3 font-mono text-sm">{output}</code>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>Download</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
