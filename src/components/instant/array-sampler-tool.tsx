'use client'

// List Sampler — pick random samples from a pasted list, with or without
// replacement. Uses Math.random entirely on-device; nothing leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Shuffle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ArraySamplerTool() {
  const [listText, setListText] = useState('')
  const [sampleSize, setSampleSize] = useState(5)
  const [replace, setReplace] = useState(false)
  const [result, setResult] = useState<string[]>([])

  const [settings, setSettings] = useToolSettings('array-sampler', {
    sampleSize: 5,
    replace: false,
  })

  const items = useMemo(
    () =>
      listText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    [listText]
  )

  const maxSize = useMemo(() => Math.max(items.length, 1), [items.length])

  const draw = useCallback(() => {
    if (items.length === 0) {
      toast.error('Paste a list first — one item per line.')
      return
    }
    const size = Math.min(sampleSize, items.length)
    if (size === 0) {
      toast.error('Sample size must be at least 1.')
      return
    }
    if (replace) {
      setResult(
        Array.from({ length: size }, () => items[Math.floor(Math.random() * items.length)])
      )
    } else {
      const pool = [...items]
      const picked: string[] = []
      for (let i = 0; i < size; i++) {
        const idx = Math.floor(Math.random() * pool.length)
        picked.push(pool[idx])
        pool.splice(idx, 1)
      }
      setResult(picked)
    }
  }, [items, sampleSize, replace])

  const download = useCallback(() => {
    if (result.length === 0) {
      toast.error('Generate a sample first.')
      return
    }
    const blob = new Blob([result.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('list-sample.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="list-input">Your list (one item per line)</Label>
        <Textarea
          id="list-input"
          value={listText}
          onChange={(e) => setListText(e.target.value)}
          placeholder={'apple\norange\nbanana\ngrape'}
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="size-slider">Sample size: {sampleSize}</Label>
          <span className="text-sm text-muted-foreground">
            max {maxSize}
          </span>
        </div>
        <Slider
          id="size-slider"
          value={[sampleSize]}
          min={1}
          max={Math.max(maxSize, 1)}
          step={1}
          onValueChange={(v) => {
            setSampleSize(v[0] ?? 1)
            settings.sampleSize = v[0] ?? 1
          }}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between rounded-md border border-border p-3">
        <div className="space-y-0.5">
          <Label htmlFor="replace-toggle">Allow repeats</Label>
          <p className="text-sm text-muted-foreground">
            Sample with replacement
          </p>
        </div>
        <Switch
          id="replace-toggle"
          checked={replace}
          onCheckedChange={(v) => {
            setReplace(v)
            settings.replace = v
          }}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={draw} className="min-h-11 flex-1">
          <Shuffle className="mr-2 h-4 w-4" />
          Pick sample
        </Button>
      </div>

      {result.length > 0 && (
        <div className="space-y-2">
          <Label>Sample</Label>
          <div className="rounded-md border border-border bg-background p-3">
            <ul className="space-y-1">
              {result.map((item, i) => (
                <li key={i} className="text-sm break-all">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(result.join('\n'))}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={download}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
