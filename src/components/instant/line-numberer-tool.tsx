'use client'

// Line Numberer — add or remove line numbers with custom formats and padding.
// Everything runs on this device; no text leaves your browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type FormatKey = 'dot' | 'paren' | 'hash' | 'bracket' | 'plain'

const FORMATS: Record<FormatKey, string> = {
  dot: '{n}.',
  paren: '{n})',
  hash: '#{n}',
  bracket: '[{n}]',
  plain: '{n}',
}

export function LineNumbererTool() {
  const [mode, setMode] = useState<'add' | 'remove'>('add')
  const [value, setValue] = useState('')
  const [format, setFormat] = useState<FormatKey>('dot')
  const [start, setStart] = useState(1)
  const [padding, setPadding] = useState(0)

  const settings = useToolSettings('sow-line-numberer-settings-v1', {
    mode: 'add' as 'add' | 'remove',
    format: 'dot' as FormatKey,
    start: 1,
    padding: 0,
  })

  const handleModeChange = useCallback((m: string) => {
    const next = m === 'remove' ? 'remove' : 'add'
    setMode(next)
    settings.update({ mode: next })
  }, [settings])

  const handleFormatChange = useCallback((f: string) => {
    const next = f as FormatKey
    setFormat(next)
    settings.update({ format: next })
  }, [settings])

  const handleStartChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const n = parseInt(e.target.value, 10)
    const next = isNaN(n) ? 1 : Math.max(1, Math.min(9999, n))
    setStart(next)
    settings.update({ start: next })
  }, [settings])

  const handlePaddingChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const n = parseInt(e.target.value, 10)
    const next = isNaN(n) ? 0 : Math.max(0, Math.min(4, n))
    setPadding(next)
    settings.update({ padding: next })
  }, [settings])

  const result = useMemo(() => {
    if (!value.trim()) return ''
    const lines = value.split('\n')
    if (mode === 'add') {
      const pattern = FORMATS[format]
      return lines
        .map((line, i) => {
          const num = String(start + i).padStart(padding, '0')
          return pattern.replace('{n}', num) + ' ' + line
        })
        .join('\n')
    }
    const stripPattern = new RegExp(`^\\s*${format === 'dot' ? '\\d+' : format === 'paren' ? '\\d+' : format === 'hash' ? '#\\d+' : format === 'bracket' ? '\\[\\d+\\]' : '\\d+'}\\s*`)
    return lines
      .map((line) => line.replace(stripPattern, ''))
      .join('\n')
  }, [value, mode, format, start, padding])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(result, safeFilename('line-numbered.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <Tabs value={mode} onValueChange={handleModeChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="add" className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add Numbers
          </TabsTrigger>
          <TabsTrigger value="remove" className="min-h-11">
            <Minus className="mr-2 h-4 w-4" /> Remove Numbers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="add" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <select
                id="format"
                value={format}
                onChange={(e) => handleFormatChange(e.target.value)}
                className="flex h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="dot">1.</option>
                <option value="paren">1)</option>
                <option value="hash">#1</option>
                <option value="bracket">[1]</option>
                <option value="plain">1</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="start">Start at</Label>
              <Input
                id="start"
                type="number"
                min={1}
                max={9999}
                value={start}
                onChange={handleStartChange}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="padding">Padding (0-4)</Label>
              <Input
                id="padding"
                type="number"
                min={0}
                max={4}
                value={padding}
                onChange={handlePaddingChange}
                className="min-h-11"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="remove" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format-remove">Format to strip</Label>
              <select
                id="format-remove"
                value={format}
                onChange={(e) => handleFormatChange(e.target.value)}
                className="flex h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="dot">1.</option>
                <option value="paren">1)</option>
                <option value="hash">#1</option>
                <option value="bracket">[1]</option>
                <option value="plain">1</option>
              </select>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="space-y-2">
        <Label htmlFor="input">Your text</Label>
        <Textarea
          id="input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your text here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleClear} variant="outline" className="min-h-11">
          Clear
        </Button>
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="output">Result</Label>
          <Textarea
            id="output"
            value={result}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
