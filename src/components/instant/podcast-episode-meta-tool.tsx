'use client'

// Episode Metadata Pack — builds a ready-to-paste metadata block for podcast
// hosts and directories. All processing happens locally in this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  title: '',
  description: '',
  category: 'Technology',
  episodeNumber: '1',
  duration: '30:00',
  explicit: false,
  keywords: '',
}

const CATEGORIES = [
  'Arts', 'Business', 'Comedy', 'Education', 'Fiction', 'Government',
  'Health & Fitness', 'History', 'Kids & Family', 'Leisure', 'Music',
  'News', 'Religion & Spirituality', 'Science', 'Society & Culture',
  'Sports', 'Technology', 'True Crime', 'TV & Film', 'Weather',
]

const MAX_DESCRIPTION_LEN = 4000

function formatDuration(raw: string): string {
  const parts = raw.split(':').map((p) => p.trim())
  if (parts.length === 2) {
    const [m, s] = parts
    const mm = m.padStart(2, '0')
    const ss = s.padStart(2, '0')
    return `${mm}:${ss}`
  }
  if (parts.length === 3) {
    const [h, m, s] = parts
    const hh = h.padStart(2, '0')
    const mm = m.padStart(2, '0')
    const ss = s.padStart(2, '0')
    return `${hh}:${mm}:${ss}`
  }
  return raw
}

export function PodcastEpisodeMetaTool() {
  const [settings, set] = useToolSettings('podcast-episode-meta', DEFAULTS)

  const durationFormatted = useMemo(() => formatDuration(settings.duration), [settings.duration])

  const descLength = settings.description.length
  const descOver = descLength > MAX_DESCRIPTION_LEN

  const fields = useMemo(() => {
    const explicitLabel = settings.explicit ? 'yes' : 'no'
    const keywords = settings.keywords.trim()
    return {
      rssTitle: settings.title.trim(),
      summary: settings.description.trim(),
      episodeNumber: settings.episodeNumber.trim(),
      duration: durationFormatted,
      keywords: keywords || 'podcast',
      explicit: explicitLabel,
      category: settings.category,
    }
  }, [settings, durationFormatted])

  const block = useMemo(() => {
    const lines = [
      `Title: ${fields.rssTitle}`,
      `Summary: ${fields.summary}`,
      `Episode: ${fields.episodeNumber}`,
      `Duration: ${fields.duration}`,
      `Keywords: ${fields.keywords}`,
      `Explicit: ${fields.explicit}`,
      `Category: ${fields.category}`,
    ]
    return lines.join('\n')
  }, [fields])

  const run = useCallback(() => {
    if (!fields.rssTitle) {
      toast.error('Enter an episode title first.')
      return
    }
    if (!fields.summary) {
      toast.error('Enter a description first.')
      return
    }
    if (descOver) {
      toast.error('Description is over the 4,000 character limit.')
      return
    }
    copyWithFeedback(block)
  }, [fields, block, descOver])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your episode details never leave your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="episode-title">Episode title</Label>
          <Input
            id="episode-title"
            value={settings.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Episode 42: The Launch"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={settings.category} onValueChange={(v) => set({ category: v })}>
            <SelectTrigger id="episode-category" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="episode-description">Description</Label>
          <Badge variant={descOver ? 'destructive' : 'secondary'}>
            {descLength.toLocaleString()} / {MAX_DESCRIPTION_LEN.toLocaleString()}
          </Badge>
        </div>
        <Textarea
          id="episode-description"
          value={settings.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="What happens in this episode?"
          className="min-h-28"
        />
        {descOver && (
          <p className="text-sm text-destructive">Over the iTunes limit by {descLength - MAX_DESCRIPTION_LEN} characters.</p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="episode-number">Episode number</Label>
          <Input
            id="episode-number"
            value={settings.episodeNumber}
            onChange={(e) => set({ episodeNumber: e.target.value })}
            placeholder="42"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="episode-duration">Duration (MM:SS or HH:MM:SS)</Label>
          <Input
            id="episode-duration"
            value={settings.duration}
            onChange={(e) => set({ duration: e.target.value })}
            placeholder="30:00"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="episode-keywords">Keywords (comma separated)</Label>
          <Input
            id="episode-keywords"
            value={settings.keywords}
            onChange={(e) => set({ keywords: e.target.value })}
            placeholder="startup, launch, tech"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-4">
        <div className="space-y-1">
          <Label htmlFor="episode-explicit">Explicit content</Label>
          <p className="text-sm text-muted-foreground">Mark this episode as explicit.</p>
        </div>
        <Switch
          id="episode-explicit"
          checked={settings.explicit}
          onCheckedChange={(v) => set({ explicit: v })}
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Copy full block</Button>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-medium">Live metadata</h3>
        <div className="space-y-2 rounded-md border bg-background p-4 font-mono text-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Title: {fields.rssTitle || '—'}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.rssTitle)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Summary: {fields.summary || '—'}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.summary)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Episode: {fields.episodeNumber}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.episodeNumber)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Duration: {fields.duration}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.duration)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Keywords: {fields.keywords}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.keywords)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Explicit: {fields.explicit}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.explicit)}>Copy</Button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="break-all">Category: {fields.category}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(fields.category)}>Copy</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
