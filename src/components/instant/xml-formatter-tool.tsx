'use client'

// XML Formatter — pretty-prints or minifies XML entirely client-side using
// the browser's native DOMParser. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function XmlFormatterTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const settings = useToolSettings('sow-xml-formatter-settings-v1', { mode: 'pretty' })

  const formatXml = useCallback((xml: string, mode: string): string => {
    const trimmed = xml.trim()
    if (!trimmed) {
      setOutput('')
      setError('')
      return ''
    }

    const parser = new DOMParser()
    const doc = parser.parseFromString(trimmed, 'text/xml')
    const parseError = doc.querySelector('parsererror')
    if (parseError) {
      const msg = parseError.textContent?.replace(/^.*:\s*/, '').trim() || 'Invalid XML'
      throw new Error(msg)
    }

    if (mode === 'minify') {
      const serializer = new XMLSerializer()
      return serializer.serializeToString(doc)
    }

    // Pretty print with 2-space indentation
    const serializer = new XMLSerializer()
    const serialized = serializer.serializeToString(doc)
    const lines = serialized.replace(/>\s*</g, '>\n<').split('\n')
    let indent = 0
    const pretty = lines.map((line) => {
      const l = line.trim()
      if (!l) return ''
      if (l.match(/^<\//)) {
        indent = Math.max(0, indent - 1)
      }
      const out = '  '.repeat(indent) + l
      if (l.match(/^<[^!?][^>]*[^/]>$/) && !l.match(/^<\//)) {
        indent++
      }
      return out
    }).join('\n')
    return pretty
  }, [])

  const run = useCallback(() => {
    try {
      const result = formatXml(input, settings.mode)
      if (!result) {
        toast.error('Paste some XML first.')
        return
      }
      setOutput(result)
      setError('')
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Invalid XML'
      setError(msg)
      setOutput('')
      toast.error(msg)
    }
  }, [input, settings.mode, formatXml])

  const handleModeChange = useCallback((value: string) => {
    settings.set(value === 'minify' ? { mode: 'minify' } : { mode: 'pretty' })
    if (input) {
      try {
        setOutput(formatXml(input, value))
        setError('')
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Invalid XML')
        setOutput('')
      }
    }
  }, [input, formatXml, settings])

  const handleClear = useCallback(() => {
    setInput('')
    setOutput('')
    setError('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'application/xml' })
    downloadBlob(blob, safeFilename('formatted.xml'))
  }, [output])

  const charCount = useMemo(() => input.length, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your XML never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="xml-input">XML input</Label>
        <Textarea
          id="xml-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="<note><to>User</to><body>Hello</body></note>"
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">{charCount} characters</p>
      </div>

      <div className="space-y-2">
        <Label>Mode</Label>
        <RadioGroup
          value={settings.mode}
          onValueChange={handleModeChange}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="pretty" id="mode-pretty" />
            <Label htmlFor="mode-pretty">Pretty</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="minify" id="mode-minify" />
            <Label htmlFor="mode-minify">Minify</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Format</Button>
        <Button variant="outline" onClick={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {output && (
        <div className="space-y-2">
          <Label>Output</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm font-mono">
            {output}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => copyWithFeedback(output)} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}