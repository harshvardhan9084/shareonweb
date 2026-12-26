'use client'

// Line Stats — analyzes pasted text to show line count, length distribution, and
// longest/shortest lines. All computation happens locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Download, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LineStatsResult {
  totalLines: number
  nonEmptyLines: number
  totalChars: number
  totalWords: number
  avgLength: number
  minLength: number
  maxLength: number
  longestLine: string
  shortestLine: string
}

export function LineStatsTool() {
  const [text, setText] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [settings, setSettings] = useToolSettings('line-stats', {
    includeEmpty: true,
  })

  const stats = useMemo<LineStatsResult | null>(() => {
    if (!text.trim()) return null
    const lines = text.split(/\r?\n/)
    const filtered = settings.includeEmpty ? lines : lines.filter((l) => l.trim() !== '')
    if (filtered.length === 0) return null
    const lengths = filtered.map((l) => l.length)
    const totalChars = filtered.reduce((sum, l) => sum + l.length, 0)
    const totalWords = filtered.reduce((sum, l) => sum + (l.trim().match(/\S+/g)?.length ?? 0), 0)
    const maxLength = Math.max(...lengths)
    const minLength = Math.min(...lengths)
    const longestLine = filtered[lengths.indexOf(maxLength)]
    const shortestLine = filtered[lengths.indexOf(minLength)]
    return {
      totalLines: filtered.length,
      nonEmptyLines: filtered.filter((l) => l.trim() !== '').length,
      totalChars,
      totalWords,
      avgLength: Math.round((totalChars / filtered.length) * 10) / 10,
      minLength,
      maxLength,
      longestLine,
      shortestLine,
    }
  }, [text, settings.includeEmpty])

  const downloadReport = useCallback(() => {
    if (!stats) {
      toast.error('Add some text first to generate a report.')
      return
    }
    const report = [
      'Line Stats Report',
      '================',
      '',
      `Total lines: ${stats.totalLines}`,
      `Non-empty lines: ${stats.nonEmptyLines}`,
      `Total characters: ${stats.totalChars}`,
      `Total words: ${stats.totalWords}`,
      `Average line length: ${stats.avgLength} chars`,
      `Shortest line: ${stats.minLength} chars`,
      `Longest line: ${stats.maxLength} chars`,
      '',
      'Longest line:',
      stats.longestLine,
      '',
      'Shortest line:',
      stats.shortestLine,
    ].join('\n')
    downloadBlob(new Blob([report], { type: 'text/plain' }), safeFilename('line-stats-report.txt'))
  }, [stats])

  const copyStat = useCallback(async (key: string, value: string) => {
    const ok = await copyWithFeedback(value)
    if (ok) {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1500)
    }
  }, [])

  const statButton = (key: string, label: string, value: string) => (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1">
        <code className="max-w-[160px] truncate rounded bg-muted px-2 py-0.5 text-xs sm:max-w-[240px]">{value}</code>
        <Button
          variant="ghost"
          size="sm"
          className="min-h-9 h-9 w-9 p-0"
          onClick={() => copyStat(key, value)}
          aria-label={`Copy ${label}`}
        >
          {copiedKey === key ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <label htmlFor="line-input" className="text-sm font-medium">
          Your text
        </label>
        <Textarea
          id="line-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here…"
          className="min-h-32 min-h-11 w-full"
          aria-describedby="line-hint"
        />
        <p id="line-hint" className="text-xs text-muted-foreground">
          Stats update live as you type.
        </p>
      </div>

      {stats ? (
        <>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0 pb-3">
              <div className="flex flex-wrap gap-2 pb-2">
                <Badge variant="secondary">{stats.totalLines} lines</Badge>
                <Badge variant="secondary">{stats.totalChars} chars</Badge>
                <Badge variant="secondary">{stats.totalWords} words</Badge>
                <Badge variant="secondary">avg {stats.avgLength} chars/line</Badge>
              </div>
              <Separator />
              {statButton('shortest', 'Shortest line', `${stats.shortestLine} (${stats.minLength} chars)`)}
              <Separator />
              {statButton('longest', 'Longest line', `${stats.longestLine} (${stats.maxLength} chars)`)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Length distribution</CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="space-y-1">
                {statButton('min', 'Minimum length', `${stats.minLength} chars`)}
                <Separator />
                {statButton('max', 'Maximum length', `${stats.maxLength} chars`)}
                <Separator />
                {statButton('avg', 'Average length', `${stats.avgLength} chars`)}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={downloadReport} className="min-h-11 w-full sm:w-auto">
              <Download className="mr-2 h-4 w-4" />
              Download report
            </Button>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Paste text above to see line statistics.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
