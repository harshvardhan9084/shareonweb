'use client'

// JSON Flattener — flattens nested JSON into dotted-key rows and back,
// using only the browser's JSON parser. Everything stays on this device.

import { useCallback, useState } from 'react'
import { ArrowRightLeft, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonFlattenTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [mode, setMode] = useState<'flatten' | 'unflatten'>('flatten')
  const [settings, setSettings] = useToolSettings('json-flatten', { separator: '.' })

  const flatten = useCallback((obj: unknown, prefix = '', rows: string[][] = []): string[][] => {
    if (obj !== null && typeof obj === 'object') {
      if (Array.isArray(obj)) {
        obj.forEach((item, i) => flatten(item, `${prefix}[${i}]`, rows))
      } else {
        Object.entries(obj).forEach(([key, val]) => {
          const path = prefix ? `${prefix}${settings.separator}${key}` : key
          flatten(val, path, rows)
        })
      }
    } else {
      rows.push([prefix, String(obj)])
    }
    return rows
  }, [settings.separator])

  const unflatten = useCallback((rows: string[][]): Record<string, unknown> => {
    const result: Record<string, unknown> = {}
    rows.forEach(([path, value]) => {
      const keys = path.split(settings.separator)
      let current: Record<string, unknown> = result
      keys.forEach((key, idx) => {
        const isLast = idx === keys.length - 1
        if (isLast) {
          current[key] = value
        } else {
          current[key] = current[key] ?? {}
          current = current[key] as Record<string, unknown>
        }
      })
    })
    return result
  }, [settings.separator])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      if (mode === 'flatten') {
        const parsed = JSON.parse(input)
        const rows = flatten(parsed)
        if (rows.length === 0) {
          setOutput('')
          toast.error('No flat keys found.')
          return
        }
        setOutput(rows.map(r => r.join('\t')).join('\n'))
      } else {
        const rows = input.split('\n').filter(Boolean).map(line => {
          const [path, ...rest] = line.split('\t')
          return [path, rest.join('\t')]
        })
        const rebuilt = unflatten(rows)
        setOutput(JSON.stringify(rebuilt, null, 2))
      }
    } catch {
      toast.error('Invalid JSON — check the syntax.')
    }
  }, [input, mode, flatten, unflatten])

  const download = useCallback(() => {
    if (!output) return
    const ext = mode === 'flatten' ? 'tsv' : 'json'
    downloadBlob(new Blob([output], { type: 'text/plain' }), safeFilename(`json-${mode}.${ext}`))
  }, [output, mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves this device." />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 sm:flex-1">
          <Label htmlFor="mode">Direction</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'flatten' | 'unflatten')}>
            <SelectTrigger id="mode" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="flatten">Flatten</SelectItem>
              <SelectItem value="unflatten">Unflatten</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:w-48">
          <Label htmlFor="separator">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => setSettings(v)}>
            <SelectTrigger id="separator" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value=".">Dot</SelectItem>
              <SelectItem value="/">Slash</SelectItem>
              <SelectItem value="_">Underscore</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="input">{mode === 'flatten' ? 'Nested JSON' : 'Dotted-key rows'}</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'flatten' ? '{"a":{"b":1}}' : 'a.b\t1'}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          {mode === 'flatten' ? 'Flatten' : 'Unflatten'}
        </Button>
        <Button variant="outline" onClick={() => { setInput(''); setOutput('') }} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="output">Result</Label>
          <div className="flex items-start gap-2">
            <Textarea
              id="output"
              readOnly
              value={output}
              className="min-h-40 flex-1 font-mono text-sm"
            />
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}