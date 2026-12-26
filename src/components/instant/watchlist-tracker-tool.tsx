'use client'

// Watchlist — a private, on-device tracker for movies and shows.
// Everything stays in this tab: no servers, no accounts, just your list.

import { useCallback, useState } from 'react'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Item = { title: string; platform: string; status: string }

export function WatchlistTrackerTool() {
  const [title, setTitle] = useState('')
  const [platform, setPlatform] = useState('Streaming')
  const [status, setStatus] = useState('To Watch')
  const [list, setList] = useState<Item[]>([])
  const settings = useToolSettings('sow-watchlist-settings-v1', { statuses: ['To Watch', 'Watching', 'Finished'] })

  const addItem = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Enter a title first.')
      return
    }
    if (trimmed.length > 200) {
      toast.error('Title is too long (max 200 characters).')
      return
    }
    setList((prev) => [...prev, { title: trimmed, platform, status }])
    setTitle('')
    toast.success('Added to watchlist.')
  }, [title, platform, status])

  const removeItem = useCallback((index: number) => {
    setList((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const clearAll = useCallback(() => {
    setList([])
    toast.success('Watchlist cleared.')
  }, [])

  const downloadList = useCallback(() => {
    if (list.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const text = list.map((item) => `${item.status} — ${item.title} (${item.platform})`).join('\n')
    downloadBlob(text, safeFilename('watchlist.txt'), 'text/plain')
  }, [list])

  const copyList = useCallback(() => {
    if (list.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(list.map((item) => `${item.status} — ${item.title} (${item.platform})`).join('\n'))
  }, [list])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addItem()
  }, [addItem])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your list is stored on this device." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={handleKeyDown} placeholder="e.g. Dune" maxLength={200} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="platform">Platform</Label>
          <Select id="platform" value={platform} onValueChange={setPlatform} className="min-h-11">
            <option value="Streaming">Streaming</option>
            <option value="Netflix">Netflix</option>
            <option value="Hulu">Hulu</option>
            <option value="Prime">Prime</option>
            <option value="Disney+">Disney+</option>
            <option value="Other">Other</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select id="status" value={status} onValueChange={setStatus} className="min-h-11">
            {settings.statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={addItem} className="min-h-11 w-full">
            <Plus className="mr-2 h-4 w-4" /> Add
          </Button>
        </div>
      </div>
      <Separator />
      {list.length === 0 ? (
        <div className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
          Your watchlist is empty. Add your first title above.
        </div>
      ) : (
        <Card>
          <CardContent className="space-y-2 p-4">
            {list.map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">{item.platform}</p>
                </div>
                <Badge variant="outline">{item.status}</Badge>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeItem(i)} aria-label={`Remove ${item.title}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {list.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={copyList}>
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
          <Button variant="outline" className="min-h-11" onClick={downloadList}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          <Button variant="destructive" className="min-h-11" onClick={clearAll}>
            <Trash2 className="mr-2 h-4 w-4" /> Clear all
          </Button>
        </div>
      )}
    </div>
  )
}