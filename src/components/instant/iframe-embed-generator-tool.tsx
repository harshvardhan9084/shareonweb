'use client'

// iFrame Embed Generator — builds a complete <iframe> snippet from user input,
// shows a live preview when the target allows framing, and offers copy/download.
// Everything runs on this device; the only network call is the preview iframe itself.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  width: '800',
  height: '450',
  title: 'Embedded content',
  lazy: false,
  fullscreen: false,
  sandbox: 'none',
}

const SANDBOX_OPTIONS = [
  { id: 'allow-forms', label: 'Forms' },
  { id: 'allow-scripts', label: 'Scripts' },
  { id: 'allow-same-origin', label: 'Same origin' },
  { id: 'allow-popups', label: 'Popups' },
  { id: 'allow-modals', label: 'Modals' },
  { id: 'allow-top-navigation', label: 'Top navigation' },
]

export function IframeEmbedGeneratorTool() {
  const [url, setUrl] = useState('')
  const [settings, set] = useToolSettings('iframe-embed-generator', DEFAULTS)
  const [sandboxPerms, setSandboxPerms] = useState<string[]>([])

  const isValidUrl = useCallback((value: string) => {
    try {
      const parsed = new URL(value)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      return false
    }
  }, [])

  const sandboxAttr = useMemo(() => {
    if (settings.sandbox === 'none') return ''
    if (settings.sandbox === 'custom') return sandboxPerms.join(' ')
    return settings.sandbox
  }, [settings.sandbox, sandboxPerms])

  const snippet = useMemo(() => {
    if (!isValidUrl(url)) return ''
    const attrs = [
      `src="${url}"`,
      `width="${settings.width}"`,
      `height="${settings.height}"`,
      `title="${settings.title.replace(/"/g, '&quot;')}"`,
    ]
    if (settings.lazy) attrs.push('loading="lazy"')
    if (settings.fullscreen) attrs.push('allowfullscreen')
    if (sandboxAttr) attrs.push(`sandbox="${sandboxAttr}"`)
    return `<iframe ${attrs.join(' ')}></iframe>`
  }, [url, settings, sandboxAttr, isValidUrl])

  const handleCopy = useCallback(async () => {
    if (!snippet) {
      toast.error('Enter a valid URL first.')
      return
    }
    const ok = await copyWithFeedback(snippet)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [snippet])

  const handleDownload = useCallback(() => {
    if (!snippet) {
      toast.error('Enter a valid URL first.')
      return
    }
    const blob = new Blob([snippet], { type: 'text/html' })
    downloadBlob(blob, 'iframe-embed.html')
  }, [snippet])

  const toggleSandboxPerm = useCallback((id: string, checked: boolean) => {
    setSandboxPerms((prev) =>
      checked ? [...prev, id] : prev.filter((p) => p !== id)
    )
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your URL is only used to build the snippet and load the preview." />

      <div className="space-y-2">
        <Label htmlFor="iframe-url">Page URL</Label>
        <Input
          id="iframe-url"
          type="url"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="iframe-width">Width (px)</Label>
          <Input
            id="iframe-width"
            type="number"
            min={0}
            value={settings.width}
            onChange={(e) => set({ width: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="iframe-height">Height (px)</Label>
          <Input
            id="iframe-height"
            type="number"
            min={0}
            value={settings.height}
            onChange={(e) => set({ height: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="iframe-title">Title</Label>
        <Input
          id="iframe-title"
          value={settings.title}
          onChange={(e) => set({ title: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <Label>Options</Label>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-sm font-medium">Lazy loading</span>
            <p className="text-xs text-muted-foreground">Load the iframe only when near the viewport.</p>
          </div>
          <Switch
            checked={settings.lazy}
            onCheckedChange={(v) => set({ lazy: v })}
            aria-label="Toggle lazy loading"
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-sm font-medium">Allow fullscreen</span>
            <p className="text-xs text-muted-foreground">Add the allowfullscreen attribute.</p>
          </div>
          <Switch
            checked={settings.fullscreen}
            onCheckedChange={(v) => set({ fullscreen: v })}
            aria-label="Toggle allowfullscreen"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="iframe-sandbox">Sandbox</Label>
        <Select value={settings.sandbox} onValueChange={(v) => set({ sandbox: v })}>
          <SelectTrigger id="iframe-sandbox" className="min-h-11 w-full">
            <SelectValue placeholder="Choose sandbox mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No sandbox</SelectItem>
            <SelectItem value="">Empty sandbox (all restrictions)</SelectItem>
            <SelectItem value="allow-scripts">Allow scripts</SelectItem>
            <SelectItem value="allow-scripts allow-same-origin">Scripts + same origin</SelectItem>
            <SelectItem value="allow-scripts allow-forms allow-same-origin">Scripts + forms + same origin</SelectItem>
            <SelectItem value="custom">Custom permissions…</SelectItem>
          </SelectContent>
        </Select>
        {settings.sandbox === 'custom' && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {SANDBOX_OPTIONS.map((opt) => (
              <label key={opt.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={sandboxPerms.includes(opt.id)}
                  onCheckedChange={(v) => toggleSandboxPerm(opt.id, v === true)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        )}
      </div>

      {snippet && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="overflow-hidden rounded-md border bg-muted/40">
              <iframe
                src={url}
                title="Live preview"
                className="h-56 w-full sm:h-72"
                sandbox={settings.sandbox === 'custom' ? sandboxAttr : settings.sandbox}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              If the site blocks framing, the preview stays blank — the snippet still works.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Generated HTML</Label>
            <div className="rounded-md border bg-background p-3">
              <code className="block whitespace-pre-wrap break-all text-sm">{snippet}</code>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleCopy} className="min-h-11 flex-1">Copy HTML</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">Download .html</Button>
          </div>
        </div>
      )}
    </div>
  )
}
