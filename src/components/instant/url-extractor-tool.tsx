'use client'

// URL Extractor — pulls every link out of text, HTML, or markdown and
// deduplicates them. All matching happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UrlExtractorTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('sow-url-extractor-settings-v1', { lowercase: false })

  const extractUrls = useCallback((input: string): string[] => {
    const pattern = /(?:https?:\/\/|www\.)[^\s<>"'(){}|\\^`\[\]]+/gi
    const matches = input.match(pattern) ?? []
    const urls = matches.map((m) => {
      let url = m.replace(/[.,;:!?]+$/, '')
      if (url.endsWith(')') && !url.includes('(')) url = url.slice(0, -1)
      if (settings.lowercase) url = url.toLowerCase()
      return url
    })
    return [...new Set(urls)]
  }, [settings.lowercase])

  const urls = useMemo(() => extractUrls(value), [value, extractUrls])

  const clear = useCallback(() => {
    setValue('')
    toast.success('Cleared')
  }, [])

  const copyAll = useCallback(() => {
    if (!urls.length) {
      toast.error('No URLs found yet.')
      return
    }
    copyWithFeedback(urls.join('\n'))
  }, [urls])

  const download = useCallback(() => {
    if (!urls.length) {
      toast.error('No URLs to download.')
      return
    }
    const blob = new Blob([urls.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('extracted-urls.txt'))
  }, [urls])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="url-input">Paste text, HTML, or markdown</Label>
        <Textarea
          id="url-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your content here…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="min-h-11" onClick={clear}>
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copyAll}>
          <Copy className="mr-2 size-4" />
          Copy all
        </Button>
        <Button variant="outline" className="min-h-11" onClick={download}>
          <Download className="mr-2 size-4" />
          Download
        </Button>
      </div>
      <div className="rounded-md border p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">
            {urls.length} unique URL{urls.length === 1 ? '' : 's'}
          </span>
          {urls.length > 0 && (
            <Button variant="ghost" size="sm" className="min-h-11" onClick={copyAll}>
              <Check className="mr-2 size-4" />
              Copy
            </Button>
          )}
        </div>
        {urls.length > 0 ? (
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {urls.map((url) => (
              <li key={url} className="break-all rounded px-2 py-1 text-sm hover:bg-muted">
                {url}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            URLs will appear here as you type.
          </p>
        )}
      </div>
    </div>
  )
}
