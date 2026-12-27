'use client'

// Overlay Widget Builder — builds a self-contained HTML stream overlay widget
// with live preview and download. All generation happens client-side via
// plain string templating; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  type: 'follower',
  font: 'system',
  bg: '#1e1e2e',
  text: '#ffffff',
  accent: '#f9a8d4',
  radius: 12,
  shadow: 8,
  position: 'bottom-left',
  title: 'Recent Follower',
}

const TYPES: Record<string, { label: string; body: string }> = {
  follower: {
    label: 'Follower Ticker',
    body: '<div class="item"><span class="avatar">🎉</span><span class="name">NewFollower123</span><span class="action">followed you!</span></div>',
  },
  now: {
    label: 'Now Playing',
    body: '<div class="item"><span class="avatar">🎵</span><span class="name">Song Title</span><span class="action">by Artist Name</span></div>',
  },
  goal: {
    label: 'Subscriber Goal',
    body: '<div class="item"><span class="avatar">🎯</span><span class="name">Goal: 100 subs</span><span class="action">85 / 100</span></div>',
  },
  chat: {
    label: 'Chat Box',
    body: '<div class="item"><span class="avatar">💬</span><span class="name">Viewer123</span><span class="action">hello everyone!</span></div>',
  },
  alert: {
    label: 'Alert Box',
    body: '<div class="item"><span class="avatar">⭐</span><span class="name">New Subscriber</span><span class="action">Thanks for subscribing!</span></div>',
  },
}

const FONTS = [
  { value: 'system', label: 'System Font (safe)' },
  { value: 'inter', label: 'Inter (web)' },
  { value: 'poppins', label: 'Poppins (web)' },
  { value: 'roboto-mono', label: 'Roboto Mono (web)' },
  { value: 'bebas', label: 'Bebas Neue (web)' },
]

const POSITIONS = [
  { value: 'top-left', label: 'Top Left' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-right', label: 'Bottom Right' },
  { value: 'center', label: 'Center' },
]

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function buildHtml(s: typeof DEFAULTS): string {
  const t = TYPES[s.type] ?? TYPES.follower
  const safeTitle = escapeHtml(s.title.trim() || t.label)
  const fontCss = s.font === 'system'
    ? 'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;'
    : `font-family: '${s.font}', sans-serif;`
  const fontLink = s.font === 'system' ? '' : `<link href="https://fonts.googleapis.com/css2?family=${s.font.replace('-', '+')}&display=swap" rel="stylesheet">`
  const posMap: Record<string, string> = {
    'top-left': 'top: 20px; left: 20px;',
    'top-right': 'top: 20px; right: 20px;',
    'bottom-left': 'bottom: 20px; left: 20px;',
    'bottom-right': 'bottom: 20px; right: 20px;',
    center: 'top: 50%; left: 50%; transform: translate(-50%, -50%);',
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Stream Overlay Widget</title>
${fontLink}
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: transparent; overflow: hidden; }
  .widget {
    position: fixed;
    ${posMap[s.position] ?? posMap['bottom-left']}
    background: ${s.bg};
    color: ${s.text};
    border-radius: ${s.radius}px;
    box-shadow: 0 ${Math.min(s.shadow, 4)}px ${s.shadow * 2}px rgba(0,0,0,0.5);
    ${fontCss}
    padding: 16px 20px;
    min-width: 240px;
    max-width: 360px;
  }
  .title {
    font-size: 14px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.8;
    margin-bottom: 8px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
  }
  .avatar { font-size: 22px; }
  .name { font-weight: 600; color: ${s.accent}; }
  .action { opacity: 0.85; }
</style>
</head>
<body>
<div class="widget">
  <div class="title">${safeTitle}</div>
  ${t.body}
</div>
<!-- Placeholder JS hook: replace the content above with your live data. -->
<script>
  // Connect your stream data here (e.g., via WebSocket or polling).
  // Example: setInterval(() => { ... }, 5000);
</script>
</body>
</html>`
}

export function StreamOverlayWidgetBuilderTool() {
  const [settings, set] = useToolSettings('stream-overlay-widget-builder', DEFAULTS)
  const [previewSrc, setPreviewSrc] = useState('')

  const html = useMemo(() => buildHtml(settings), [settings])

  const updatePreview = useCallback(() => {
    setPreviewSrc(html)
  }, [html])

  const download = useCallback(() => {
    if (!settings.title.trim()) {
      toast.error('Give the widget a title first.')
      return
    }
    downloadBlob(new Blob([html], { type: 'text/html' }), 'stream-overlay-widget.html')
    toast.success('Widget downloaded as HTML.')
  }, [html, settings.title])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your widget is generated in this tab and never sent anywhere." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="widget-type">Widget Type</Label>
            <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
              <SelectTrigger id="widget-type" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TYPES).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="widget-title">Title</Label>
            <Input id="widget-title" value={settings.title} onChange={(e) => set({ title: e.target.value })} className="min-h-11" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="widget-font">Font</Label>
            <Select value={settings.font} onValueChange={(v) => set({ font: v })}>
              <SelectTrigger id="widget-font" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONTS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {settings.font !== 'system' && (
              <p className="text-xs text-muted-foreground">Note: web fonts need internet to load. If you go offline, the widget falls back to the system font.</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="bg-color">Background</Label>
              <Input id="bg-color" type="color" value={settings.bg} onChange={(e) => set({ bg: e.target.value })} className="h-11 p-1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="text-color">Text</Label>
              <Input id="text-color" type="color" value={settings.text} onChange={(e) => set({ text: e.target.value })} className="h-11 p-1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="accent-color">Accent</Label>
              <Input id="accent-color" type="color" value={settings.accent} onChange={(e) => set({ accent: e.target.value })} className="h-11 p-1" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Border Radius — {settings.radius}px</Label>
            <Slider value={[settings.radius]} min={0} max={32} step={1} onValueChange={([v]) => set({ radius: v })} />
          </div>

          <div className="space-y-2">
            <Label>Shadow — {settings.shadow}px</Label>
            <Slider value={[settings.shadow]} min={0} max={24} step={1} onValueChange={([v]) => set({ shadow: v })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="widget-position">Position</Label>
            <Select value={settings.position} onValueChange={(v) => set({ position: v })}>
              <SelectTrigger id="widget-position" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {POSITIONS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={updatePreview} className="min-h-11 flex-1">Preview</Button>
            <Button onClick={download} variant="outline" className="min-h-11 flex-1">Download HTML</Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Live Preview</Label>
          <div className="rounded-lg border bg-muted p-4 min-h-[280px] flex items-center justify-center overflow-hidden">
            {previewSrc ? (
              <iframe srcDoc={previewSrc} className="w-full h-[280px] rounded-md border bg-background" title="Widget preview" />
            ) : (
              <p className="text-sm text-muted-foreground">Click Preview to see your widget here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
