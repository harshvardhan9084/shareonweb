'use client'

// Favicon Snippet — generates a complete favicon <link> block for all devices.
// Everything is built locally with plain string concatenation; no network calls.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  baseUrl: 'https://example.com',
  faviconIco: 'favicon.ico',
  faviconSvg: 'favicon.svg',
  appleTouch: 'apple-touch-icon.png',
  icon192: 'icon-192.png',
  icon512: 'icon-512.png',
  themeColor: '#ffffff',
  includeTheme: true,
}

export function FaviconSnippetTool() {
  const [settings, set] = useToolSettings('favicon-snippet', DEFAULTS)

  const snippet = useMemo(() => {
    const base = settings.baseUrl.trim().replace(/\/$/, '')
    const ico = `${base}/${settings.faviconIco.trim()}`
    const svg = `${base}/${settings.faviconSvg.trim()}`
    const apple = `${base}/${settings.appleTouch.trim()}`
    const icon192 = `${base}/${settings.icon192.trim()}`
    const icon512 = `${base}/${settings.icon512.trim()}`

    const lines = [
      '    <link rel="icon" href="' + ico + '" sizes="32x32" />',
      '    <link rel="icon" type="image/svg+xml" href="' + svg + '" />',
      '    <link rel="apple-touch-icon" href="' + apple + '" />',
      '    <link rel="icon" type="image/png" sizes="192x192" href="' + icon192 + '" />',
      '    <link rel="icon" type="image/png" sizes="512x512" href="' + icon512 + '" />',
    ]
    if (settings.includeTheme) {
      lines.push('    <meta name="theme-color" content="' + settings.themeColor + '" />')
    }
    return '<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🚀</text></svg>" />\n' + lines.join('\n')
  }, [settings])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(snippet)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [snippet])

  const handleDownload = useCallback(() => {
    const blob = new Blob([snippet], { type: 'text/html' })
    downloadBlob(blob, 'favicon-links.html')
  }, [snippet])

  const handleClear = useCallback(() => {
    set({ baseUrl: DEFAULTS.baseUrl, faviconIco: DEFAULTS.faviconIco, faviconSvg: DEFAULTS.faviconSvg, appleTouch: DEFAULTS.appleTouch, icon192: DEFAULTS.icon192, icon512: DEFAULTS.icon512, themeColor: DEFAULTS.themeColor, includeTheme: DEFAULTS.includeTheme })
    toast.info('Reset to defaults.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="baseUrl">Base URL</Label>
          <Input id="baseUrl" type="url" placeholder="https://example.com" value={settings.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="faviconIco">favicon.ico</Label>
          <Input id="faviconIco" value={settings.faviconIco} onChange={(e) => set({ faviconIco: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="faviconSvg">favicon.svg</Label>
          <Input id="faviconSvg" value={settings.faviconSvg} onChange={(e) => set({ faviconSvg: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="appleTouch">apple-touch-icon.png</Label>
          <Input id="appleTouch" value={settings.appleTouch} onChange={(e) => set({ appleTouch: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="icon192">icon-192.png</Label>
          <Input id="icon192" value={settings.icon192} onChange={(e) => set({ icon192: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="icon512">icon-512.png</Label>
          <Input id="icon512" value={settings.icon512} onChange={(e) => set({ icon512: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="themeColor">Theme color</Label>
          <Input id="themeColor" type="color" value={settings.themeColor} onChange={(e) => set({ themeColor: e.target.value })} className="h-11 w-20" />
        </div>
        <div className="flex items-center gap-2 pt-6">
          <Switch id="includeTheme" checked={settings.includeTheme} onCheckedChange={(v) => set({ includeTheme: v })} />
          <Label htmlFor="includeTheme">Include theme-color meta</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy snippet</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .html</Button>
        <TwoStepClear onErase={handleClear} question="Reset to defaults?" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="output">Generated HTML</Label>
        <pre id="output" className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed">
          <code>{snippet}</code>
        </pre>
      </div>
    </div>
  )
}
