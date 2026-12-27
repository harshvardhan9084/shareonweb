'use client'

// Open Graph Preview — build Open Graph meta tags from page fields and preview
// the social card live. Everything runs locally in this tab; no data leaves
// your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  title: '',
  description: '',
  url: '',
  image: '',
  siteName: ''
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function OpenGraphGeneratorTool() {
  const [settings, set] = useToolSettings('open-graph-generator', DEFAULTS)
  const [previewFailed, setPreviewFailed] = useState(false)

  const hasRequired = settings.title.trim() !== '' && settings.url.trim() !== ''

  const generateTags = useCallback(() => {
    if (!hasRequired) {
      toast.error('Add at least a title and a URL.')
      return ''
    }
    const t = escapeHtml(settings.title.trim())
    const d = escapeHtml(settings.description.trim())
    const u = settings.url.trim()
    const img = settings.image.trim()
    const sn = escapeHtml(settings.siteName.trim())
    const tags = `<!-- Open Graph / Facebook -->\n<meta property="og:title" content="${t}" />\n<meta property="og:description" content="${d}" />\n<meta property="og:url" content="${u}" />\n<meta property="og:image" content="${img}" />\n<meta property="og:site_name" content="${sn}" />\n<meta property="og:type" content="website" />\n\n<!-- Twitter -->\n<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="${t}" />\n<meta name="twitter:description" content="${d}" />\n<meta name="twitter:image" content="${img}" />\n<meta name="twitter:url" content="${u}" />`
    return tags
  }, [settings, hasRequired])

  const copyTags = useCallback(() => {
    const tags = generateTags()
    if (tags) copyWithFeedback(tags)
  }, [generateTags])

  const downloadTags = useCallback(() => {
    const tags = generateTags()
    if (!tags) return
    const blob = new Blob([tags], { type: 'text/html' })
    downloadBlob(blob, 'open-graph-tags.html')
  }, [generateTags])

  const inputClass = 'min-h-11'

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your fields are never sent anywhere." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="og-title">Page Title</Label>
            <Input
              id="og-title"
              value={settings.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="My awesome page"
              className={inputClass}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="og-description">Description</Label>
            <Textarea
              id="og-description"
              value={settings.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="A short summary of the page content"
              className="min-h-24"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="og-url">Page URL</Label>
            <Input
              id="og-url"
              value={settings.url}
              onChange={(e) => set({ url: e.target.value })}
              placeholder="https://example.com/page"
              className={inputClass}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="og-image">Image URL</Label>
            <Input
              id="og-image"
              value={settings.image}
              onChange={(e) => set({ image: e.target.value })}
              placeholder="https://example.com/image.jpg"
              className={inputClass}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="og-site-name">Site Name (optional)</Label>
            <Input
              id="og-site-name"
              value={settings.siteName}
              onChange={(e) => set({ siteName: e.target.value })}
              placeholder="My Site"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={copyTags} className="min-h-11 flex-1">
              Copy Tags
            </Button>
            <Button variant="outline" onClick={downloadTags} className="min-h-11 flex-1">
              Download HTML
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Live Preview</Label>
          <div className="rounded-md border bg-background p-4">
            <div className="flex flex-col overflow-hidden rounded-lg border shadow-sm">
              {settings.image && !previewFailed ? (
                <div className="aspect-video w-full overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={settings.image}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setPreviewFailed(true)}
                  />
                </div>
              ) : (
                <div className="aspect-video w-full bg-muted" />
              )}
              <div className="space-y-1 p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {settings.siteName.trim() || 'example.com'}
                </p>
                <h3 className="line-clamp-2 font-semibold">
                  {settings.title.trim() || 'Your page title appears here'}
                </h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {settings.description.trim() || 'Your description appears here.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {hasRequired && (
        <div className="rounded-md border bg-muted/50 p-4">
          <Label className="mb-2 block">Generated Tags</Label>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-xs">
            {generateTags()}
          </pre>
        </div>
      )}
    </div>
  )
}
