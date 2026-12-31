'use client'

// List Sampler — pick random samples from a list with or without replacement.
// Everything happens in the browser: the list is parsed, sampled, and output
// locally. No server, no upload, no tracking.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Shuffle } from 'lucide-react'

const DEFAULTS = { count: 5, allowRepeats: false }

const SAMPLE_SIZES = [1, 2, 3, 5, 10, 15, 20, 25, 50]

export function ArraySamplerTool() {
  const [listText, setListText] = useState('')
  const [result, setResult] = useState<string[]>([])
  const [settings, set] = useToolSettings('array-sampler', DEFAULTS)

  const items = useMemo(() => {
    return listText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  }, [listText])

  const sample = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add some items to your list first.')
      return
    }
    if (!settings.allowRepeats && settings.count > items.length) {
      toast.error(`You asked for ${settings.count} samples but only have ${items.length} unique items.`)
      return
    }
    const pool = [...items]
    const drawn: string[] = []
    for (let i = 0; i < settings.count; i++) {
      if (pool.length === 0) break
      const idx = Math.floor(Math.random() * pool.length)
      drawn.push(pool[idx])
      if (!settings.allowRepeats) pool.splice(idx, 1)
    }
    setResult(drawn)
  }, [items, settings.count, settings.allowRepeats])

  const handleDownload = useCallback(() => {
    if (result.length === 0) return
    const blob = new Blob([result.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'sampled-list.txt')
  }, [result])

  const handleClear = useCallback(() => {
    setListText('')
    setResult([])
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your list and samples are processed entirely in this tab — nothing is ever uploaded." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="list-input">Your list (one item per line)</Label>
          <TwoStepClear
            question="Clear the list and results?"
            onErase={handleClear}
          />
        </div>
        <Textarea
          id="list-input"
          placeholder={"apple\nbanana\ncherry\ndate\nelderberry"}
          value={listText}
          onChange={(e) => setListText(e.target.value)}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sample-count">Number of samples</Label>
          <Select
            value={String(settings.count)}
            onValueChange={(v) => set({ count: Number(v) })}
          >
            <SelectTrigger id="sample-count" className="min-h-11 w-full">
              <SelectValue placeholder="Choose count" />
            </SelectTrigger>
            <SelectContent>
              {SAMPLE_SIZES.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="allow-repeats"
              checked={settings.allowRepeats}
              onCheckedChange={(v) => set({ allowRepeats: v })}
            />
            <Label htmlFor="allow-repeats" className="text-sm">
              Allow repeats
            </Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={sample} className="min-h-11">
          <Shuffle className="mr-2 h-4 w-4" />
          Sample
        </Button>
        {result.length > 0 && (
          <>
            <Button variant="outline" onClick={() => copyWithFeedback(result.join('\n'))} className="min-h-11">
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              Download
            </Button>
          </>
        )}
      </div>

      {result.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="result-output">Sampled items</Label>
          <div
            id="result-output"
            className="rounded-md border bg-background p-3 font-mono text-sm"
            role="region"
            aria-live="polite"
          >
            {result.map((item, i) => (
              <div key={i} className="break-all py-0.5">
                {i + 1}. {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
