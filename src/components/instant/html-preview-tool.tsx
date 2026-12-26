'use client'

// HTML Preview — sandbox-preview HTML files and snippets safely in an iframe.
// All rendering happens locally in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Download, Trash2, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HtmlPreviewTool() {
  const [html, setHtml] = useState('')
  const [live, setLive] = useState(true)
  const [settings, setSettings] = useToolSettings('html-preview', { live: true })

  const run = useCallback(() => {
    if (!html.trim()) {
      toast.error('Paste some HTML first.')
      return
    }
    setLive(true)
    settings.live = true
  }, [html, settings])

  const download = useCallback(() => {
    if (!html.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, safeFilename('preview.html'))
    toast.success('Downloaded as preview.html')
  }, [html])

  const clear = useCallback(() => {
    setHtml('')
    toast.success('Cleared')
  }, [])

  const toggleLive = useCallback((checked: boolean) => {
    setLive(checked)
    settings.live = checked
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your HTML never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML source</Label>
        <Textarea
          id="html-input"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder="<!-- Paste or type HTML here -->"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Render</Button>
        <div className="flex items-center gap-2">
          <Switch id="live-toggle" checked={live} onCheckedChange={toggleLive} />
          <Label htmlFor="live-toggle" className="text-sm">Live</Label>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(html)} disabled={!html.trim()}>
          <Check className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={download} disabled={!html.trim()}>
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <TwoStepClear onClear={clear}>
          <Button variant="ghost" size="sm" className="min-h-11" disabled={!html.trim()}>
            <Trash2 className="mr-2 h-4 w-4" /> Clear
          </Button>
        </TwoStepClear>
      </div>
      <div className="space-y-2">
        <Label>Preview</Label>
        {html.trim() ? (
          <iframe
            title="HTML preview"
            sandbox="allow-scripts allow-same-origin"
            srcDoc={html}
            className="h-80 w-full rounded-md border border-border bg-background"
          />
        ) : (
          <div className="flex h-80 w-full items-center justify-center rounded-md border border-dashed border-border bg-muted/40">
            <p className="text-sm text-muted-foreground">Your preview will appear here.</p>
          </div>
        )}
      </div>
    </div>
  )
}
