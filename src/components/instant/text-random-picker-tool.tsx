'use client'

// Random Line Picker — picks random lines from a pasted list using crypto-secure
// randomness. Everything runs in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, Shuffle, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextRandomPickerTool() {
  const [text, setText] = useState('')
  const [count, setCount] = useState(1)
  const [result, setResult] = useState<string[]>([])

  const [settings, setSettings] = useToolSettings('text-random-picker', {
    count: 1,
  })

  const pickRandom = useCallback(() => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      toast.error('Add at least one line first.')
      return
    }

    const n = Math.min(count, lines.length)
    const picked: string[] = []
    const pool = [...lines]

    for (let i = 0; i < n; i++) {
      const idx = crypto.getRandomValues(new Uint32Array(1))[0] % pool.length
      picked.push(pool[idx])
      pool.splice(idx, 1)
    }

    setResult(picked)
    if (picked.length > 0) {
      toast.success(`Picked ${picked.length} ${picked.length === 1 ? 'line' : 'lines'}.`)
    }
  }, [text, count])

  const clearAll = useCallback(() => {
    setText('')
    setResult([])
  }, [])

  const downloadResult = useCallback(() => {
    if (result.length === 0) return
    const blob = new Blob([result.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('random-lines.txt'))
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="line-input">Your list</Label>
        <Textarea
          id="line-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="One item per line..."
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {text.split(/\r?\n/).filter((l) => l.trim()).length} valid {text.split(/\r?\n/).filter((l) => l.trim()).length === 1 ? 'line' : 'lines'}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="pick-count">Lines to pick</Label>
          <Input
            id="pick-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10)
              setCount(Number.isNaN(v) ? 1 : Math.max(1, Math.min(100, v)))
              settings.count = Math.max(1, Math.min(100, v))
            }}
            className="min-h-11 w-24"
          />
        </div>
        <Button onClick={pickRandom} className="min-h-11">
          <Shuffle className="mr-2 h-4 w-4" />
          Pick random
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      <Separator />

      {result.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">{result.length} picked</Badge>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result.join('\n'))}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={downloadResult}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <div className="rounded-md border bg-background p-4">
            <ul className="space-y-2">
              {result.map((line, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-muted-foreground">{i + 1}.</span>
                  <span className="break-words">{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}