'use client'

// Keyword Density Checker — measures how often a keyword appears as a % of total words.
// Everything runs on-device: no network, no uploads.

import { useMemo, useState } from 'react'
import { Check, Copy, Download, Percent, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function KeywordDensityTool() {
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const settings = useToolSettings('sow-keyword-density-settings-v1', { autoTop: true })

  const words = useMemo(() => {
    const matches = text.toLowerCase().match(/[a-z0-9']+/g)
    return matches || []
  }, [text])

  const totalWords = words.length

  const keywordCount = useMemo(() => {
    if (!keyword.trim() || totalWords === 0) return 0
    const target = keyword.trim().toLowerCase()
    const targetWords = target.split(/\s+/)
    if (targetWords.length === 1) {
      return words.filter(w => w === target).length
    }
    let count = 0
    for (let i = 0; i <= words.length - targetWords.length; i++) {
      const slice = words.slice(i, i + targetWords.length).join(' ')
      if (slice === target) count++
    }
    return count
  }, [words, keyword, totalWords])

  const density = totalWords === 0 ? 0 : (keywordCount / totalWords) * 100

  const topWords = useMemo(() => {
    if (!settings.autoTop || totalWords === 0) return []
    const freq: Record<string, number> = {}
    for (const w of words) {
      if (w.length < 3) continue
      freq[w] = (freq[w] || 0) + 1
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [words, settings.autoTop, totalWords])

  const resultText = useMemo(() => {
    if (totalWords === 0) return ''
    if (settings.autoTop && !keyword.trim()) {
      const lines = topWords.map(([w, c]) => `${w}: ${c} (${((c / totalWords) * 100).toFixed(1)}%)`)
      return `Total words: ${totalWords}\nTop words:\n${lines.join('\n')}`
    }
    if (!keyword.trim()) return `Total words: ${totalWords}`
    return `Keyword: "${keyword.trim()}"\nTotal words: ${totalWords}\nMentions: ${keywordCount}\nDensity: ${density.toFixed(2)}%`
  }, [totalWords, keyword, keywordCount, density, settings.autoTop, topWords])

  const handleDownload = () => {
    if (!resultText) {
      toast.error('Nothing to download yet — add some text.')
      return
    }
    const blob = new Blob([resultText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('keyword-density-report.txt'))
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Text is analyzed in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="kd-text">Your text</Label>
        <Textarea
          id="kd-text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Paste your article, page copy, or any text here…"
          className="min-h-40 min-h-11"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 space-y-2">
          <Label htmlFor="kd-keyword">Keyword (optional)</Label>
          <Input
            id="kd-keyword"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            placeholder="e.g. seo tips"
            className="min-h-11"
          />
        </div>
        <div className="flex items-end gap-2">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="kd-auto"
              checked={settings.autoTop}
              onCheckedChange={v => settings.set('autoTop', v)}
            />
            <Label htmlFor="kd-auto" className="text-sm">Top words</Label>
          </div>
        </div>
      </div>

      {totalWords > 0 && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Result</span>
            </div>
            <Badge variant="secondary">{totalWords} words</Badge>
          </div>

          {settings.autoTop && !keyword.trim() ? (
            <div className="space-y-1.5">
              {topWords.map(([w, c]) => (
                <div key={w} className="flex items-center justify-between text-sm">
                  <span>{w}</span>
                  <span className="text-muted-foreground">{c} · {((c / totalWords) * 100).toFixed(1)}%</span>
                </div>
              ))}
              {topWords.length === 0 && <p className="text-sm text-muted-foreground">No significant words found.</p>}
            </div>
          ) : (
            <div className="space-y-1.5">
              {keyword.trim() ? (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span>Mentions</span>
                    <span className="font-medium">{keywordCount}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Density</span>
                    <span className="text-lg font-bold text-primary">{density.toFixed(2)}%</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Enter a keyword or enable top words to see density.</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              className="min-h-11"
              onClick={() => resultText && copyWithFeedback(resultText)}
              disabled={!resultText}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!resultText}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}

      {totalWords === 0 && (
        <div className="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4" />
          Paste text above to see keyword density.
        </div>
      )}
    </div>
  )
}
