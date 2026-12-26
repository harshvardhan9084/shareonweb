'use client'

// JSON Escape — escapes or unescapes strings for safe embedding in JSON.
// Uses the browser's built-in JSON.stringify/parse, so everything stays on-device.

import { useCallback, useState } from 'react'
import { Copy, Download, ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonEscapeTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, setSettings] = useToolSettings('json-escape', { unescape: false })

  const run = useCallback(() => {
    if (!input) {
      setOutput('')
      toast.error('Enter some text first.')
      return
    }
    try {
      const result = settings.unescape
        ? JSON.parse(`"${input}"`)
        : JSON.stringify(input)
      setOutput(result)
    } catch {
      setOutput('')
      toast.error(settings.unescape ? 'Invalid escaped string.' : 'Could not escape input.')
    }
  }, [input, settings.unescape])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    run()
  }, [run])

  const toggleMode = useCallback(() => {
    setSettings({ unescape: !settings.unescape })
    setOutput('')
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('json-escaped.txt'))
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent to any server." />
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Label htmlFor="unescape-switch" className="text-sm">
            {settings.unescape ? 'Unescape mode' : 'Escape mode'}
          </Label>
          <Switch
            id="unescape-switch"
            checked={settings.unescape}
            onCheckedChange={toggleMode}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={toggleMode}
          aria-label="Toggle escape/unescape mode"
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span className="sr-only">Toggle mode</span>
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="json-input">
          {settings.unescape ? 'Escaped JSON string' : 'Raw text'}
        </Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={handleInputChange}
          placeholder={settings.unescape ? 'Paste escaped JSON here…' : 'Type text to escape…'}
          className="min-h-32"
        />
      </div>
      {output && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="json-output" className="text-sm">
              {settings.unescape ? 'Unescaped result' : 'Escaped result'}
            </Label>
            <span className="text-xs text-muted-foreground">
              {formatBytes(new Blob([output]).size)}
            </span>
          </div>
          <Textarea
            id="json-output"
            value={output}
            readOnly
            className="min-h-32 font-mono"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => copyWithFeedback(output)}
              className="min-h-11 flex-1 sm:flex-none"
            >
              <Copy className="h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              onClick={handleDownload}
              className="min-h-11 flex-1 sm:flex-none"
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
