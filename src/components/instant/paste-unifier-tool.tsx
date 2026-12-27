'use client'

// Paste Unifier — merges several pasted chunks into one clean normalized block.
// All processing uses plain browser APIs in this tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { separator: 'newline' }

function normalizeChunk(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function PasteUnifierTool() {
  const [chunks, setChunks] = useState<string[]>(['', ''])
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('paste-unifier', DEFAULTS)

  const run = useCallback(() => {
    const cleaned = chunks.map(normalizeChunk).filter(Boolean)
    if (cleaned.length === 0) {
      setResult('')
      toast.error('Paste at least one chunk to unify.')
      return
    }
    const sep =
      settings.separator === 'newline' ? '\n' :
      settings.separator === 'space' ? ' ' :
      settings.separator === 'comma' ? ', ' : ''
    setResult(cleaned.join(sep))
  }, [chunks, settings.separator])

  const updateChunk = useCallback((i: number, value: string) => {
    setChunks(prev => prev.map((c, idx) => (idx === i ? value : c)))
  }, [])

  const addChunk = useCallback(() => {
    setChunks(prev => [...prev, ''])
  }, [])

  const removeChunk = useCallback((i: number) => {
    setChunks(prev => {
      if (prev.length <= 1) return prev
      return prev.filter((_, idx) => idx !== i)
    })
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate a result before downloading.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'paste-unifier.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your pasted text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="separator-select">Separator</Label>
        <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
          <SelectTrigger id="separator-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose separator" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newline">Newline</SelectItem>
            <SelectItem value="space">Space</SelectItem>
            <SelectItem value="comma">Comma</SelectItem>
            <SelectItem value="none">None</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {chunks.map((chunk, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor={`chunk-${i}`}>Chunk {i + 1}</Label>
              <Input
                id={`chunk-${i}`}
                value={chunk}
                onChange={(e) => updateChunk(i, e.target.value)}
                placeholder={`Paste text chunk ${i + 1} here…`}
                className="min-h-11"
              />
            </div>
            {chunks.length > 1 && (
              <Button
                variant="outline"
                size="icon"
                className="mt-6 min-h-11 min-w-11"
                onClick={() => removeChunk(i)}
                aria-label={`Remove chunk ${i + 1}`}
              >
                ✕
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={addChunk} variant="outline" className="min-h-11">
          Add chunk
        </Button>
        <Button onClick={run} className="min-h-11">
          Unify
        </Button>
        <TwoStepClear
          question="Clear all chunks and result?"
          onErase={() => { setChunks(['', '']); setResult('') }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="result">Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <Input
              id="result"
              readOnly
              value={result}
              className="min-h-11 flex-1 font-mono text-sm"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={handleDownload}
              >
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
