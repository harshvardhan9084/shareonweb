'use client'

// Slugify — turn titles into clean URL slugs with stop-word trimming.
// Everything happens locally in this tab; nothing is sent to any server.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { separator: '-' }

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when',
  'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
  'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then',
  'once', 'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
  'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just', 'should',
  'now', 'also', 'very', 'really', 'many', 'much', 'one', 'two', 'three',
  'four', 'five', 'every', 'some', 'would', 'could', 'may', 'might', 'must',
  'shall', 'does', 'did', 'has', 'have', 'had', 'being', 'been', 'were',
  'was', 'is', 'are', 'am', 'be', 'get', 'got', 'gets', 'getting', 'make',
  'makes', 'made', 'making', 'use', 'uses', 'used', 'using', 'find', 'finds',
  'found', 'finding', 'see', 'sees', 'saw', 'seen', 'seeing', 'give',
  'gives', 'gave', 'given', 'giving', 'take', 'takes', 'took', 'taken',
  'taking', 'know', 'knows', 'knew', 'known', 'knowing', 'think', 'thinks',
  'thought', 'thinking', 'come', 'comes', 'came', 'come', 'coming', 'go',
  'goes', 'went', 'gone', 'going'
])

function slugify(input: string, separator: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()

  const words = cleaned.split(/[\s-]+/).filter((w) => w.length > 0)
  const filtered = words.filter((w) => !STOP_WORDS.has(w))
  const finalWords = filtered.length > 0 ? filtered : words

  return finalWords.join(separator)
}

export function SlugifyTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('slugify', DEFAULTS)

  const result = useMemo(() => slugify(value, settings.separator), [value, settings.separator])

  const handleCopy = async () => {
    if (!result) {
      toast.error('Type something first to create a slug.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Could not copy to clipboard.')
  }

  const handleDownload = () => {
    if (!result) {
      toast.error('Type something first to create a slug.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'slug.txt')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="slug-input">Title</Label>
        <Input
          id="slug-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. How to Bake the Perfect Sourdough Bread"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug-separator">Separator</Label>
        <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
          <SelectTrigger id="slug-separator" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Separator" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="-">Hyphen (-)</SelectItem>
            <SelectItem value="_">Underscore (_)</SelectItem>
            <SelectItem value="">None</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug-result">Slug</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <code
            id="slug-result"
            className="flex-1 break-all rounded-md border bg-background p-3 text-sm"
            aria-live="polite"
          >
            {result || 'Your slug will appear here…'}
          </code>
          <div className="flex gap-2">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={handleCopy}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
