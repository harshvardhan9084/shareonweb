'use client'

// XML Formatter — pretty-prints or minifies XML using the browser's DOMParser
// and a custom serializer. Everything runs on-device; no data ever leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function XmlFormatterTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const DEFAULTS = { mode: 'pretty' as 'pretty' | 'minify', indent: '2' }
  const [settings, set] = useToolSettings('xml-formatter', DEFAULTS)

  const formatXml = useCallback((source: string, mode: string, indentSize: string) => {
    const trimmed = source.trim()
    if (!trimmed) {
      throw new Error('Input is empty. Paste some XML first.')
    }

    let doc: Document
    try {
      doc = new DOMParser().parseFromString(trimmed, 'application/xml')
    } catch {
      throw new Error('Could not parse XML. Check for syntax errors.')
    }

    const parseError = doc.getElementsByTagName('parsererror')
    if (parseError.length > 0) {
      const msg = parseError[0].textContent || 'Unknown parse error'
      throw new Error('Invalid XML: ' + msg.trim().slice(0, 120))
    }

    if (mode === 'minify') {
      return new XMLSerializer().serializeToString(doc).replace(/\s+/g, ' ').trim()
    }

    const spaces = ' '.repeat(Number(indentSize) || 2)
    const result: string[] = []
    let depth = 0

    const visit = (node: Node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element
        const attrs = Array.from(el.attributes)
          .map((a) => ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`)
          .join('')
        const hasChildren = Array.from(el.childNodes).some((c) => c.nodeType === Node.ELEMENT_NODE)
        const hasText = Array.from(el.childNodes).some((c) => c.nodeType === Node.TEXT_NODE && c.textContent && c.textContent.trim())

        if (!hasChildren && !hasText) {
          result.push(spaces.repeat(depth) + `<${el.tagName}${attrs} />`)
        } else if (hasChildren) {
          result.push(spaces.repeat(depth) + `<${el.tagName}${attrs}>`)
          depth++
          Array.from(el.childNodes).forEach(visit)
          depth--
          result.push(spaces.repeat(depth) + `</${el.tagName}>`)
        } else {
          const text = el.textContent?.trim() || ''
          result.push(spaces.repeat(depth) + `<${el.tagName}${attrs}>${text}</${el.tagName}>`)
        }
      } else if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent?.trim()
        if (text) {
          result.push(spaces.repeat(depth) + text)
        }
      } else if (node.nodeType === Node.COMMENT_NODE) {
        result.push(spaces.repeat(depth) + `<!--${node.textContent}-->`)
      } else if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
        const pi = node as ProcessingInstruction
        result.push(spaces.repeat(depth) + `<?${pi.target} ${pi.data}?>`)
      }
    }

    Array.from(doc.childNodes).forEach(visit)
    return result.join('\n')
  }, [])

  const handleFormat = useCallback(() => {
    try {
      const formatted = formatXml(input, settings.mode, settings.indent)
      setOutput(formatted)
      setError('')
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Formatting failed.'
      setError(message)
      setOutput('')
      toast.error(message)
    }
  }, [input, settings, formatXml])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'application/xml' })
    downloadBlob(blob, 'formatted.xml')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your XML never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="xml-input">XML input</Label>
        <Textarea
          id="xml-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="<note><to>You</to><from>Me</from></note>"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'pretty' | 'minify' })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pretty">Pretty print</SelectItem>
              <SelectItem value="minify">Minify</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'pretty' && (
          <div className="space-y-2">
            <Label htmlFor="indent-select">Indent</Label>
            <Select value={settings.indent} onValueChange={(v) => set({ indent: v })}>
              <SelectTrigger id="indent-select" className="min-h-11 w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 spaces</SelectItem>
                <SelectItem value="4">4 spaces</SelectItem>
                <SelectItem value="8">8 spaces</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <Button onClick={handleFormat} className="min-h-11 w-full sm:w-auto">
          Format
        </Button>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {output && (
        <div className="space-y-2">
          <Label htmlFor="xml-output">Result</Label>
          <Textarea
            id="xml-output"
            value={output}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
