'use client'

// HTML Preview — renders user HTML inside a sandboxed iframe that blocks
// scripts, forms, and popups. Everything runs on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  copyWithFeedback,
  downloadBlob,
  DropZone,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { darkBg: false }

export function HtmlPreviewTool() {
  const [source, setSource] = useState('')
  const [previewKey, setPreviewKey] = useState(0)
  const [settings, set] = useToolSettings('html-preview', DEFAULTS)

  const renderPreview = useCallback(() => {
    if (!source.trim()) {
      toast.error('Paste some HTML or pick a file first.')
      return
    }
    setPreviewKey((k) => k + 1)
  }, [source])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setSource(text)
      setPreviewKey((k) => k + 1)
      toast.success('File loaded into preview.')
    }
    reader.readAsText(file)
  }, [])

  const handleDownload = useCallback(() => {
    if (!source.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([source], { type: 'text/html' })
    downloadBlob(blob, 'preview.html')
  }, [source])

  const sandboxSrc = useCallback(() => {
    if (!source.trim()) return 'about:blank'
    return `data:text/html;charset=utf-8,${encodeURIComponent(source)}`
  }, [source])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your HTML is rendered in a sandboxed iframe on this device. Nothing leaves your browser." />

      <div className="space-y-2">
        <Label htmlFor="html-source">HTML source</Label>
        <textarea
          id="html-source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="<h1>Hello</h1>"
          className="min-h-40 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          spellCheck={false}
        />
      </div>

      <DropZone
        onFiles={handleFiles}
        title="Drop an HTML file here"
        hint="or click to browse local files"
        accept=".html,.htm,text/html"
        multiple={false}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={renderPreview} className="min-h-11">
          Render preview
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download HTML
        </Button>
        <Button
          variant="outline"
          onClick={() => copyWithFeedback(source)}
          className="min-h-11"
        >
          Copy source
        </Button>
        <TwoStepClear
          question="Clear the HTML source?"
          onErase={() => { setSource(''); setPreviewKey((k) => k + 1) }}
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="dark-bg"
          checked={settings.darkBg}
          onCheckedChange={(v) => set({ darkBg: v })}
        />
        <Label htmlFor="dark-bg" className="cursor-pointer">Dark preview background</Label>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex items-center justify-between border-b border-border bg-muted px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">Sandboxed preview</span>
          <span className="text-xs text-muted-foreground">scripts blocked</span>
        </div>
        <div className={settings.darkBg ? 'bg-zinc-900 p-2' : 'bg-background p-2'}>
          <iframe
            key={previewKey}
            title="Sandboxed HTML preview"
            src={sandboxSrc()}
            sandbox=""
            className="h-80 w-full rounded border border-border bg-white"
          />
        </div>
      </div>
    </div>
  )
}