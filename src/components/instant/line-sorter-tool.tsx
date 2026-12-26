'use client'

// Line Sorter — sorts lines alphabetically, by length, numerically, or shuffled.
// Everything runs in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type SortMode = 'alpha' | 'length' | 'numeric' | 'shuffle'

export function LineSorterTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<SortMode>('alpha')
  const [reverse, setReverse] = useState(false)
  const [shuffleSeed, setShuffleSeed] = useState(0)
  const settings = useToolSettings('sow-line-sorter-settings-v1', {
    mode: 'alpha' as SortMode,
    reverse: false,
  })

  const lines = useMemo(() => {
    return input
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l, i, arr) => l.length > 0 || i === arr.length - 1)
  }, [input])

  const sorted = useMemo(() => {
    if (lines.length === 0) return []
    const arr = [...lines]
    switch (mode) {
      case 'alpha':
        arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
        break
      case 'length':
        arr.sort((a, b) => a.length - b.length || a.localeCompare(b))
        break
      case 'numeric': {
        const num = (s: string) => {
          const m = s.match(/^-?\d+(\.\d+)?/)
          return m ? parseFloat(m[0]) : Infinity
        }
        arr.sort((a, b) => num(a) - num(b) || a.localeCompare(b))
        break
      }
      case 'shuffle': {
        let seed = shuffleSeed
        const rnd = () => {
          seed = (seed * 1664525 + 1013904223) % 4294967296
          return seed / 4294967296
        }
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1))
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
        }
        break
      }
    }
    if (reverse && mode !== 'shuffle') arr.reverse()
    return arr
  }, [lines, mode, reverse, shuffleSeed])

  const result = useMemo(() => sorted.join('\n'), [sorted])

  const handleModeChange = useCallback(
    (value: string) => {
      const m = value as SortMode
      setMode(m)
      settings.mode = m
    },
    [settings],
  )

  const handleReverseToggle = useCallback(
    (checked: boolean) => {
      setReverse(checked)
      settings.reverse = checked
    },
    [settings],
  )

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy — add some lines first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — add some lines first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), safeFilename('sorted-lines.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="line-sorter-input">Your lines</Label>
        <Textarea
          id="line-sorter-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="One line per row…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="space-y-2">
          <Label htmlFor="line-sorter-mode">Sort mode</Label>
          <Select id="line-sorter-mode" value={mode} onValueChange={handleModeChange} className="min-h-11 w-full sm:w-44">
            <option value="alpha">Alphabetical</option>
            <option value="length">By length</option>
            <option value="numeric">Numeric</option>
            <option value="shuffle">Shuffle</option>
          </Select>
        </div>

        <div className="flex items-center gap-2 pb-1">
          <Switch id="line-sorter-reverse" checked={reverse} onCheckedChange={handleReverseToggle} disabled={mode === 'shuffle'} />
          <Label htmlFor="line-sorter-reverse" className="cursor-pointer">Reverse</Label>
        </div>

        {mode === 'shuffle' && (
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => setShuffleSeed((s) => s + 1)}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Reroll
          </Button>
        )}
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Sorted output</Label>
            <span className="text-xs text-muted-foreground">{sorted.length} lines</span>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap break-words">
            {result}
          </pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
