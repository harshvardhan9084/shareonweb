'use client'

// XML to JSON — converts XML text into a JSON structure with attribute handling
// using the browser's DOMParser. Everything stays on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function xmlToJson(xml: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'application/xml')
  const error = doc.querySelector('parsererror')
  if (error) throw new Error('Invalid XML: ' + error.textContent?.trim())

  const convert = (node: Element): Record<string, unknown> => {
    const result: Record<string, unknown> = {}
    for (const attr of Array.from(node.attributes)) {
      result['@' + attr.name] = attr.value
    }
    const children = Array.from(node.children)
    if (children.length > 0) {
      for (const child of children) {
        const key = child.tagName
        const value = convert(child)
        if (result[key] === undefined) {
          result[key] = value
        } else if (Array.isArray(result[key])) {
          (result[key] as Record<string, unknown>[]).push(value)
        } else {
          result[key] = [result[key], value]
        }
      }
    } else {
      const text = node.textContent?.trim()
      if (text) result['#text'] = text
    }
    return result
  }

  const root = doc.documentElement
  const output: Record<string, unknown> = {}
  output[root.tagName] = convert(root)
  return JSON.stringify(output, null, 2)
}

export function XmlToJsonTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings] = useToolSettings('xml-to-json', DEFAULTS)
  void settings

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some XML first.')
      return
    }
    try {
      setResult(xmlToJson(trimmed))
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not parse XML.'
      toast.error(message)
    }
  }, [input])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, 'output.json')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Parsing happens entirely in this tab with the browser's DOMParser. Nothing is sent anywhere." />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="xml-input">XML input</Label>
          <TwoStepClear
            question="Clear input and result?"
            onErase={() => { setInput(''); setResult('') }}
          />
        </div>
        <Textarea
          id="xml-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'<note>\n  <to>User</to>\n  <from>Me</from>\n  <priority level="high" />\n</note>'}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert to JSON
      </Button>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="json-output">JSON result</Label>
          <Textarea
            id="json-output"
            value={result}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={handleDownload}
            >
              Download .json
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}