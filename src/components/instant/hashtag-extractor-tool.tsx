'use client'

// Hashtag Extractor — extracts hashtags and mentions from pasted social text.
// Runs entirely in the browser; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { includeWordBoundaries: true }

export function HashtagExtractorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('hashtag-extractor', DEFAULTS)

  const hashtags = useMemo(() => {
    const pattern = /#[A-Za-z0-9_]+/g
    return [...new Set((text.match(pattern) || []).map((t) => t.slice(1)))]
  }, [text])

  const mentions = useMemo(() => {
    const pattern = /@[A-Za-z0-9_]+/g
    return [...new Set((text.match(pattern) || []).map((m) => m.slice(1)))]
  }, [text])

  const handleClear = useCallback(() => {
    setText('')
    toast.success('Cleared')
  }, [])

  const copyList = useCallback(async (list: string[], label: string) => {
    if (list.length === 0) {
      toast.error(`No ${label} found yet.`)
      return
    }
    const ok = await copyWithFeedback(list.join('\n'))
    if (!ok) toast.error('Copy failed — try again.')
  }, [])

  const files = useMemo(() => {
    const f: { name: string; blob: Blob }[] = []
    if (hashtags.length > 0) {
      f.push({ name: 'hashtags.txt', blob: new Blob([hashtags.join('\n')], { type: 'text/plain' }) })
    }
    if (mentions.length > 0) {
      f.push({ name: 'mentions.txt', blob: new Blob([mentions.join('\n')], { type: 'text/plain' }) })
    }
    return f
  }, [hashtags, mentions])

  const handleDownload = useCallback(() => {
    if (files.length === 0) {
      toast.error('No hashtags or mentions to download yet.')
      return null
    }
    return files
  }, [files])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="social-text">Social text</Label>
        <Textarea
          id="social-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your post, caption, or bio here…"
          className="min-h-32"
          rows={6}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
        />
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => copyList(hashtags, 'hashtags')}
        >
          Copy hashtags ({hashtags.length})
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => copyList(mentions, 'mentions')}
        >
          Copy mentions ({mentions.length})
        </Button>
        {files.length > 0 && (
          <DownloadAllButton files={files} archiveName="social-tags.zip" />
        )}
      </div>
      {(hashtags.length > 0 || mentions.length > 0) && (
        <div className="space-y-3">
          {hashtags.length > 0 && (
            <div className="space-y-2">
              <Label>Hashtags</Label>
              <div className="max-h-40 overflow-y-auto rounded-md border bg-background p-3">
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((tag) => (
                    <code key={tag} className="rounded bg-muted px-2 py-1 text-sm">#{tag}</code>
                  ))}
                </div>
              </div>
            </div>
          )}
          {mentions.length > 0 && (
            <div className="space-y-2">
              <Label>Mentions</Label>
              <div className="max-h-40 overflow-y-auto rounded-md border bg-background p-3">
                <div className="flex flex-wrap gap-2">
                  {mentions.map((mention) => (
                    <code key={mention} className="rounded bg-muted px-2 py-1 text-sm">@{mention}</code>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
