'use client'

// Keyword Density Checker — counts keyword occurrences as a percentage of total
// words, with a live target gap and color feedback. All processing happens in
// this tab via the TextEncoder and string methods.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 2 }

export function KeywordDensityTool() {
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const [settings, set] = useToolSettings('keyword-density', DEFAULTS)

  const wordCount = useMemo(() => {
    const words = text.trim().split(/\s+/).filter(w => w.length > 0)
    return words.length
  }, [text])

  const density = useMemo(() => {
    if (!keyword.trim() || wordCount === 0) return 0
    const words = text.trim().split(/\s+/).filter(w => w.length > 0)
    const target = keyword.trim().toLowerCase()
    const matches = words.filter(w => w.toLowerCase().includes(target)).length
    return (matches / wordCount) * 100
  }, [text, keyword, wordCount])

  const targetGap = density - settings.target
  const overTarget = targetGap > 0

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Please paste or type some text first.')
      return
    }
    if (!keyword.trim()) {
      toast.error('Please enter a keyword to measure.')
      return
    }
    toast.success(`Density is ${density.toFixed(2)}%`)
  }, [text, keyword, density])

  const report = useMemo(() => {
    const lines = [
      'Keyword Density Report',
      '---------------------',
      `Words: ${wordCount}`,
      `Keyword: ${keyword || '—'}`,
      `Density: ${density.toFixed(2)}%`,
      `Target: ${settings.target}%`,
      `Gap: ${targetGap >= 0 ? '+' : ''}${targetGap.toFixed(2)}%`
    ]
    return lines.join('\n')
  }, [wordCount, keyword, density, settings.target, targetGap])

  const reportBlob = useMemo(() => new Blob([report], { type: 'text/plain' }), [report])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="kd-text">Your text</Label>
        <textarea
          id="kd-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your content here…"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="kd-keyword">Keyword</Label>
          <Input
            id="kd-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="e.g. on-device"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="kd-target">Target %</Label>
          <Input
            id="kd-target"
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={settings.target}
            onChange={(e) => set({ target: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Measure density</Button>
      {wordCount > 0 && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Density</span>
            <span className={`font-semibold ${overTarget ? 'text-destructive' : 'text-green-600'}`}>
              {density.toFixed(2)}%
            </span>
          </div>
          <Progress value={Math.min(density, 100)} className="h-2" />
          <div className="text-xs text-muted-foreground">
            {wordCount} words · {keyword ? `target ${settings.target}%` : 'no keyword yet'} · {overTarget ? `${targetGap.toFixed(2)}% over target` : `${Math.abs(targetGap).toFixed(2)}% under target`}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(report)}
            >
              Copy report
            </Button>
            <DownloadAllButton
              files={[{ name: 'keyword-density-report.txt', blob: reportBlob }]}
              archiveName="keyword-density-report.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
