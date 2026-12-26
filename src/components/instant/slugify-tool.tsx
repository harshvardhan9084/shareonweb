'use client'

// Slugify — converts titles into clean URL slugs with optional stop-word
// trimming. All processing happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'for',
  'from', 'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'or',
  'that', 'the', 'to', 'was', 'were', 'will', 'with',
])

export function SlugifyTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('slugify', { trimStopWords: false })

  const slugify = useCallback((input: string, trimStopWords: boolean) => {
    const normalized = input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()

    const words = normalized.split(/[\s-]+/).filter(Boolean)
    const filtered = trimStopWords ? words.filter((w) => !STOP_WORDS.has(w)) : words

    return filtered.join('-').replace(/-+/g, '-').replace(/^-|-$/g, '')
  }, [])

  const result = useMemo(() => slugify(value, settings.trimStopWords), [value, settings.trimStopWords, slugify])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Enter some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${safeFilename(result || 'slug')}.txt`)
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter some text first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="slug-input">Title or phrase</Label>
        <Input
          id="slug-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. How to Build a Great Website"
          className="min-h-11"
        />
      </div>
      <div className="flex items-center justify-between gap-4 rounded-md border p-4">
        <div className="space-y-1">
          <Label htmlFor="stop-words">Trim stop words</Label>
          <p className="text-sm text-muted-foreground">Remove words like the, and, of.</p>
        </div>
        <Switch
          id="stop-words"
          checked={settings.trimStopWords}
          onCheckedChange={(checked) => setSettings({ trimStopWords: checked })}
        />
      </div>
      <div className="space-y-2">
        <Label>Slug preview</Label>
        <div className="flex items-center gap-2">
          <code className="min-h-11 flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {result || 'Your slug appears here…'}
          </code>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={handleCopy}
          disabled={!result}
          className="min-h-11"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          disabled={!result}
          className="min-h-11"
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}