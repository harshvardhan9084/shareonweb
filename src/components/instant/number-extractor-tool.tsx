'use client'

// Number Extractor — pulls every number (with optional unit) out of messy text.
// Uses a regex over the input, runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function NumberExtractorTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('number-extractor', { captureUnits: false })

  const results = useMemo(() => {
    if (!text.trim()) return []
    const pattern = /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g
    const nums = text.match(pattern) || []
    if (!settings.captureUnits) return nums
    const unitPattern = /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?\s*([a-zA-Z%°]+)/g
    const matches = [...text.matchAll(unitPattern)]
    return matches.map((m) => m[1] ? `${m[0].trim()} ${m[1]}` : m[0].trim())
  }, [text, settings.captureUnits])

  const output = results.join('\n')

  const clear = useCallback(() => {
    setText('')
    toast.success('Cleared input.')
  }, [])

  const download = useCallback(() => {
    if (!output) {
      toast.error('No numbers to download yet.')
      return
    }
    downloadBlob(new Blob([output], { type: 'text/plain' }), safeFilename('numbers.txt'))
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="src">Paste text</Label>
        <Textarea
          id="src"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. The order #1234 cost $1,234.56 and shipped 12/05/2024."
          className="min-h-32"
        />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="units"
            checked={settings.captureUnits}
            onCheckedChange={(v) => setSettings({ captureUnits: v })}
          />
          <Label htmlFor="units">Capture units</Label>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={clear}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label>Extracted numbers ({results.length})</Label>
          <div className="rounded-md border border-border bg-background p-3">
            <code className="block max-h-64 overflow-auto whitespace-pre-wrap text-sm">{output}</code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={() => copyWithFeedback(output)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
