'use client'

// Hashtag Extractor — pulls #hashtags and @mentions from pasted social text
// into two clean, deduplicated lists. Runs entirely on this device.

import { useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HashtagExtractorTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('hashtag-extractor', { includePrefix: true })

  const extract = useMemo(() => {
    const hashtags: string[] = []
    const mentions: string[] = []
    const seenHash = new Set<string>()
    const seenMention = new Set<string>()

    const hashRe = /#[A-Za-z0-9_]+/g
    const mentionRe = /@[A-Za-z0-9_]+/g

    let m: RegExpExecArray | null
    const hashRe2 = new RegExp(hashRe.source, 'g')
    while ((m = hashRe2.exec(text)) !== null) {
      const raw = m[0]
      const key = raw.toLowerCase()
      if (!seenHash.has(key)) {
        seenHash.add(key)
        hashtags.push(settings.includePrefix ? raw : raw.slice(1))
      }
    }

    const mentionRe2 = new RegExp(mentionRe.source, 'g')
    while ((m = mentionRe2.exec(text)) !== null) {
      const raw = m[0]
      const key = raw.toLowerCase()
      if (!seenMention.has(key)) {
        seenMention.add(key)
        mentions.push(settings.includePrefix ? raw : raw.slice(1))
      }
    }

    return { hashtags, mentions }
  }, [text, settings.includePrefix])

  const { hashtags, mentions } = extract

  const copyList = async (list: string[], label: string) => {
    if (list.length === 0) {
      toast.error(`No ${label} found yet.`)
      return
    }
    await copyWithFeedback(list.join('\n'))
  }

  const downloadList = (list: string[], label: string) => {
    if (list.length === 0) {
      toast.error(`No ${label} found yet.`)
      return
    }
    const content = list.join('\n')
    downloadBlob(content, safeFilename(`${label}.txt`), 'text/plain')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="hashtag-input">Social text</Label>
        <Textarea
          id="hashtag-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a post, caption, or comment here…"
          className="min-h-32"
        />
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="prefix-toggle"
          checked={settings.includePrefix}
          onCheckedChange={(v) => setSettings({ includePrefix: v })}
        />
        <Label htmlFor="prefix-toggle">Keep # / @ prefix</Label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-md border p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Hashtags ({hashtags.length})</h3>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => copyList(hashtags, 'hashtags')} aria-label="Copy hashtags">
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => downloadList(hashtags, 'hashtags')} aria-label="Download hashtags">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {hashtags.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hashtags found yet.</p>
          ) : (
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {hashtags.map((tag) => (
                <div key={tag} className="flex items-center gap-2 rounded bg-muted px-2 py-1 text-sm">
                  <span className="break-all">{tag}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Mentions ({mentions.length})</h3>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => copyList(mentions, 'mentions')} aria-label="Copy mentions">
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => downloadList(mentions, 'mentions')} aria-label="Download mentions">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {mentions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mentions found yet.</p>
          ) : (
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {mentions.map((mention) => (
                <div key={mention} className="flex items-center gap-2 rounded bg-muted px-2 py-1 text-sm">
                  <span className="break-all">{mention}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
