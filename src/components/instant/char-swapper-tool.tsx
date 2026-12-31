'use client'

// Character Swapper — swap lookalike characters (O/0, l/1) to debug codes and keys.
// Everything runs in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'both' }

const SWAP_MAP: Record<string, Record<string, string>> = {
  both: { 'O': '0', '0': 'O', 'l': '1', '1': 'l' },
  oZero: { 'O': '0', '0': 'O' },
  lOne: { 'l': '1', '1': 'l' },
}

const MODE_LABELS: Record<string, string> = {
  both: 'O/0 and l/1',
  oZero: 'O ↔ 0 only',
  lOne: 'l ↔ 1 only',
}

export function CharSwapperTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('char-swapper', DEFAULTS)

  const result = useMemo(() => {
    const map = SWAP_MAP[settings.mode] || SWAP_MAP.both
    return input.split('').map((ch) => map[ch] || ch).join('')
  }, [input, settings.mode])

  const runSwap = useCallback(() => {
    if (!input.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    const swapped = input.split('').map((ch) => (SWAP_MAP[settings.mode] || SWAP_MAP.both)[ch] || ch).join('')
    if (swapped === input) {
      toast.info('No lookalike characters found.')
    } else {
      toast.success('Characters swapped.')
    }
  }, [input, settings.mode])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'char-swapped.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="input-text">Your text</Label>
        <Textarea
          id="input-text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a code or key with lookalike characters..."
          className="min-h-11"
          rows={5}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="swap-mode">Swap mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="swap-mode" className="min-h-11 w-full sm:w-64">
            <span>{MODE_LABELS[settings.mode]}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="both">O/0 and l/1</SelectItem>
            <SelectItem value="oZero">O ↔ 0 only</SelectItem>
            <SelectItem value="lOne">l ↔ 1 only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={runSwap} className="min-h-11">Swap characters</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)} disabled={!result}>
          Copy
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!result}>
          Download
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="result-text">Result</Label>
          <div className="rounded-md border bg-background p-3">
            <code id="result-text" className="break-all text-sm">{result}</code>
          </div>
        </div>
      )}
    </div>
  )
}
