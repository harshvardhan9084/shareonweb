'use client'

// Text Mind Map — converts a nested outline into an indented mind-map text.
// Runs fully client-side using plain string parsing; no data leaves the tab.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MindMapTextTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('mind-map-text', {
    indentType: 'spaces',
    indentWidth: 2,
  })

  const buildMap = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste an outline first.')
      return ''
    }
    const lines = value.split('\n')
    const indentChar = settings.indentType === 'tabs' ? '\t' : ' '
    const indentUnit = indentChar.repeat(settings.indentWidth)
    return lines
      .map((line) => {
        const trimmed = line.trim()
        if (!trimmed) return ''
        const depth = line.match(/^[ \t]*/)?.[0].length ?? 0
        const level = Math.max(0, Math.min(depth, 8))
        return indentUnit.repeat(level) + trimmed
      })
      .join('\n')
  }, [value, settings.indentType, settings.indentWidth])

  const result = value.trim() ? buildMap() : ''

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename('mind-map.txt'))
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="outline-input">Your outline</Label>
        <textarea
          id="outline-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={"Topic\n  Subtopic\n    Detail\n  Another subtopic"}
          rows={8}
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          <div className="space-y-2">
            <Label htmlFor="indent-type">Indent with</Label>
            <Select
              id="indent-type"
              value={settings.indentType}
              onValueChange={(v) => setSettings({ indentType: v })}
              className="min-h-11 w-32"
            >
              <option value="spaces">Spaces</option>
              <option value="tabs">Tabs</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="indent-width">Indent width: {settings.indentWidth}</Label>
            <Slider
              id="indent-width"
              min={1}
              max={8}
              step={1}
              value={[settings.indentWidth]}
              onValueChange={([v]) => setSettings({ indentWidth: v })}
              className="w-40"
            />
          </div>
        </div>
        <TwoStepClear
          onConfirm={() => {
            setValue('')
            toast.success('Cleared.')
          }}
          className="min-h-11 self-start sm:self-auto"
        />
      </div>

      {result ? (
        <div className="space-y-2">
          <Label>Mind map</Label>
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <pre className="whitespace-pre-wrap text-sm leading-relaxed">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => copyWithFeedback(result)}
              className="min-h-11"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              onClick={handleDownload}
              className="min-h-11"
            >
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">
            The mind map will appear here as you type.
          </p>
        </div>
      )}
    </div>
  )
}
