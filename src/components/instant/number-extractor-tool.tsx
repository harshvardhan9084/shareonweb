'use client'

// Number Extractor — pulls every number out of messy text with optional unit
// capture. Everything runs locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Download, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { withUnits: false }

const NUMBER_RE = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g
const UNIT_RE = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\s*([a-zA-Z%°]+)/g

export function NumberExtractorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('number-extractor', DEFAULTS)

  const matches = useMemo(() => {
    if (!text.trim()) return []
    const re = settings.withUnits ? UNIT_RE : NUMBER_RE
    const found: string[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      found.push(settings.withUnits ? m[0].trim() : m[0])
    }
    return found
  }, [text, settings.withUnits])

  const result = useMemo(() => matches.join('\n'), [matches])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('No numbers to copy yet.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('No numbers to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'numbers.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="number-input">Text to scan</Label>
        <Textarea
          id="number-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type messy text here…"
          className="min-h-32"
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="with-units"
          checked={settings.withUnits}
          onCheckedChange={(checked) => set({ withUnits: checked })}
        />
        <Label htmlFor="with-units" className="cursor-pointer">Include units (e.g. 12px, 3.5kg)</Label>
      </div>

      <div className="space-y-2">
        <Label>Extracted numbers ({matches.length})</Label>
        <div className="rounded-md border bg-background p-3">
          {matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">No numbers found yet.</p>
          ) : (
            <code className="block max-h-48 overflow-y-auto whitespace-pre-wrap text-sm">{result}</code>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button onClick={handleDownload} disabled={!result} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}
