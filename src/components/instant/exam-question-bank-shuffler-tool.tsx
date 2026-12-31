'use client'

// Question Bank Shuffler — reorders a pasted question list by shuffling all,
// shuffling within fixed-size groups, or reversing. Runs 100% on-device via
// plain browser APIs — no text ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'shuffle' as 'shuffle' | 'groups' | 'reverse', groupSize: 5 }

export function ExamQuestionBankShufflerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('exam-question-bank-shuffler', DEFAULTS)

  const questions = useMemo(() => {
    return input
      .split(/\n+/)
      .map(q => q.trim())
      .filter(Boolean)
  }, [input])

  const run = useCallback(() => {
    if (questions.length === 0) {
      toast.error('Paste some questions first.')
      setResult('')
      return
    }

    let order: number[] = []

    if (settings.mode === 'reverse') {
      order = questions.map((_, i) => i).reverse()
    } else if (settings.mode === 'shuffle') {
      order = questions.map((_, i) => i)
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[order[i], order[j]] = [order[j], order[i]]
      }
    } else {
      // shuffle within groups of groupSize
      const size = Math.max(1, settings.groupSize)
      order = questions.map((_, i) => i)
      for (let start = 0; start < order.length; start += size) {
        const end = Math.min(start + size, order.length)
        for (let i = end - 1; i > start; i--) {
          const j = start + Math.floor(Math.random() * (i - start + 1))
          ;[order[i], order[j]] = [order[j], order[i]]
        }
      }
    }

    const out = order
      .map((origIndex, newIndex) => `${newIndex + 1}. (orig ${origIndex + 1}) ${questions[origIndex]}`)
      .join('\n')
    setResult(out)
  }, [questions, settings.mode, settings.groupSize])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'shuffled-questions.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your questions never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="questions-input">Questions (one per line)</Label>
        <Textarea
          id="questions-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Paste your questions here…"
          rows={8}
          className="min-h-11"
        />
        <TwoStepClear
          question="Clear all questions?"
          onErase={() => { setInput(''); setResult('') }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={v => set({ mode: v as 'shuffle' | 'groups' | 'reverse' })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full">
              <span>{settings.mode === 'shuffle' ? 'Shuffle all' : settings.mode === 'groups' ? 'Shuffle in groups' : 'Reverse order'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="shuffle">Shuffle all</SelectItem>
              <SelectItem value="groups">Shuffle in groups</SelectItem>
              <SelectItem value="reverse">Reverse order</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.mode === 'groups' && (
          <div className="space-y-2">
            <Label htmlFor="group-size">Group size</Label>
            <input
              id="group-size"
              type="number"
              min={1}
              value={settings.groupSize}
              onChange={e => set({ groupSize: Math.max(1, parseInt(e.target.value) || 1) })}
              className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
        )}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Shuffle
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="result-output" className="text-sm font-medium">Shuffled questions</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
          <Textarea id="result-output" value={result} readOnly rows={8} className="min-h-11" />
        </div>
      )}
    </div>
  )
}