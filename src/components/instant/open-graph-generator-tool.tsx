'use client'

// Open Graph Preview — builds a full set of Open Graph and Twitter meta tags
// from page fields, with a live social-share preview. All processing happens
// in this browser tab via plain string building; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function OpenGraphGeneratorTool() {
  const settings = useToolSettings('sow-og-settings-v1', {
    siteName: 'My Site',
    twitterHandle: '',
    defaultImage: '',
  })

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [url, setUrl] = useState('')
  const [image, setImage] = useState('')
  const [type, setType] = useState('website')

  const escapeAttr = useCallback((s: string) => {
    return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }, [])

  const ogTags = useMemo(() => {
    const tags = [
      `<meta property="og:title" content="${escapeAttr(title)}" />`,
      `<meta property="og:description" content="${escapeAttr(description)}" />`,
      `<meta property="og:url" content="${escapeAttr(url)}" />`,
      `<meta property="og:type" content="${escapeAttr(type)}" />`,
      `<meta property="og:site_name" content="${escapeAttr(settings.siteName)}" />`,
    ]
    if (image.trim()) tags.push(`<meta property="og:image" content="${escapeAttr(image)}" />`)
    tags.push(`<meta name="twitter:card" content="summary_large_image" />`)
    tags.push(`<meta name="twitter:title" content="${escapeAttr(title)}" />`)
    tags.push(`<meta name="twitter:description" content="${escapeAttr(description)}" />`)
    if (image.trim()) tags.push(`<meta name="twitter:image" content="${escapeAttr(image)}" />`)
    if (settings.twitterHandle.trim()) tags.push(`<meta name="twitter:site" content="@${escapeAttr(settings.twitterHandle.replace(/^@/, ''))}" />`)
    return tags.join('\n')
  }, [title, description, url, image, type, settings.siteName, settings.twitterHandle, escapeAttr])

  const copyAll = useCallback(() => {
    if (!title.trim() || !description.trim() || !url.trim()) {
      toast.error('Fill in at least title, description, and URL.')
      return
    }
    copyWithFeedback(ogTags)
  }, [ogTags, title, description, url])

  const download = useCallback(() => {
    if (!title.trim() || !description.trim() || !url.trim()) {
      toast.error('Fill in at least title, description, and URL.')
      return
    }
    const filename = safeFilename(`${title.slice(0, 30)}-og-tags.html`)
    downloadBlob(new Blob([ogTags], { type: 'text/html' }), filename)
  }, [ogTags, title, description, url])

  const previewTitle = title.trim() || 'Your Page Title'
  const previewDesc = description.trim() || 'Your page description appears here when you type it.'
  const previewImage = image.trim() || settings.defaultImage

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="og-title">Title</Label>
        <Input
          id="og-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="How to build a great landing page"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="og-desc">Description</Label>
        <Textarea
          id="og-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A concise, compelling summary of your page…"
          rows={3}
          className="min-h-11 resize-y"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="og-url">Page URL</Label>
          <Input
            id="og-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/post"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="og-image">Image URL</Label>
          <Input
            id="og-image"
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://example.com/cover.png"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <p className="mb-2 text-sm font-medium">Live preview</p>
        <div className="flex gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-muted">
            {previewImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewImage} alt="" className="h-full w-full rounded-md object-cover" />
            ) : (
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{previewTitle}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{previewDesc}</p>
            <p className="truncate text-xs text-muted-foreground">{url || 'example.com'}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={copyAll} className="min-h-11 w-full sm:w-auto">
          <Copy className="mr-2 h-4 w-4" /> Copy tags
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11 w-full sm:w-auto">
          <Download className="mr-2 h-4 w-4" /> Download .html
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="og-output">Generated HTML</Label>
        <Textarea
          id="og-output"
          readOnly
          value={ogTags}
          rows={8}
          className="min-h-11 resize-y font-mono text-xs"
        />
      </div>
    </div>
  )
}
