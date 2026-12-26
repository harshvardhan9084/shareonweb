'use client'

// List to JSON — converts newline-separated text into a JSON array or an array of
// objects using a template with {value} and {index} placeholders. All logic runs
// in this tab; nothing is ever sent off-device.

import { useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ListToJsonTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('array')
  const [template, setTemplate] = useState('{value}')
  const [copied, setCopied] = useState(false)

  const [settings, setSettings] = useToolSettings('list-to-json', {
    mode: 'array',
    template: '{value}',
  })

  const lines = useMemo(() => {
    return input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
  }, [input])

  const result = useMemo(() => {
    if (lines.length === 0) return ''
    try {
      if (mode === 'array') {
        return JSON.stringify(lines, null, 2)
      }
      const objects = lines.map((line, index) => {
        const rendered = template
          .replace(/\{value\}/g, line)
          .replace(/\{index\}/g, String(index + 1))
        return JSON.parse(rendered)
      })
      return JSON.stringify(objects, null, 2)
    } catch {
      toast.error('Template must produce valid JSON.')
      return ''
    }
  }, [lines, mode, template])

  const handleModeChange = (value: string) => {
    setMode(value)
    settings.mode = value
  }

  const handleTemplateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTemplate(e.target.value)
    settings.template = e.target.value
  }

  const handleCopy = async () => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleDownload = () => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, safeFilename('list-to-json.json'))
  }

  const handleClear = () => {
    setInput('')
    setResult('')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="list-input">Your list</Label>
        <Textarea
          id="list-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="One item per line..."
          className="min-h-32"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Output mode</Label>
          <Select value={mode} onValueChange={handleModeChange}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="array">Array of strings</SelectItem>
              <SelectItem value="objects">Array of objects</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {mode === 'objects' && (
          <div className="space-y-2">
            <Label htmlFor="template-input">Template</Label>
            <Input
              id="template-input"
              value={template}
              onChange={handleTemplateChange}
              placeholder='{"value": "{value}"}' 
              className="min-h-11 font-mono"
            />
            <p className="text-xs text-muted-foreground">
              Use {'{value}'} and {'{index}'} as placeholders.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => result && copyWithFeedback(result)}
          className="min-h-11"
          disabled={!result}
        >
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy JSON'}
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="min-h-11"
          disabled={!result}
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button
          variant="ghost"
          onClick={handleClear}
          className="min-h-11"
          disabled={!input}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
