'use client'

// Text Entropy — measures Shannon entropy, character frequency, and redundancy
// of pasted text. All math happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { maxChars: 50000 }

const MAX_DISPLAY_ROWS = 30

export function TextEntropyTool() {
  const [text, setText] = useState('')
  const [settings] = useToolSettings('text-entropy', DEFAULTS)

  const analysis = useMemo(() => {
    const trimmed = text.slice(0, settings.maxChars)
    if (!trimmed) return null

    const freq = new Map<string, number>()
    let total = 0
    for (const ch of trimmed) {
      freq.set(ch, (freq.get(ch) ?? 0) + 1)
      total++
    }

    const entries = Array.from(freq.entries()).sort((a, b) => b[1] - a[1])
    let entropy = 0
    for (const [, count] of entries) {
      const p = count / total
      entropy -= p * Math.log2(p)
    }

    const unique = entries.length
    const maxEntropy = unique > 1 ? Math.log2(unique) : 0
    const redundancy = maxEntropy > 0 ? Math.max(0, (1 - entropy / maxEntropy) * 100) : 0

    return { total, unique, entropy, redundancy, entries }
  }, [text, settings.maxChars])

  const copyCsv = useCallback(() => {
    if (!analysis) return
    const header = 'character,count,percent'
    const rows = analysis.entries.map(([ch, count]) => {
      const displayCh = ch === '\n' ? '\\n' : ch === '\t' ? '\\t' : ch === ' ' ? 'space' : ch
      const percent = ((count / analysis.total) * 100).toFixed(2)
      return `${displayCh},${count},${percent}%`
    })
    void copyWithFeedback([header, ...rows].join('\n'))
  }, [analysis])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    if (value.length > settings.maxChars) {
      toast.error(`Limited to ${settings.maxChars.toLocaleString()} characters.`)
      setText(value.slice(0, settings.maxChars))
    } else {
      setText(value)
    }
  }, [settings.maxChars])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Analysis happens entirely in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="entropy-input">Text to analyze</Label>
        <Textarea
          id="entropy-input"
          value={text}
          onChange={handleChange}
          placeholder="Paste or type text here…"
          rows={8}
          className="min-h-11 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {text.length.toLocaleString()} / {settings.maxChars.toLocaleString()} characters
        </p>
      </div>

      {analysis && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Entropy</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analysis.entropy.toFixed(3)}</div>
                <div className="text-xs text-muted-foreground">bits per character</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Characters</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analysis.total.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">total</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Unique</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analysis.unique.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">characters</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Redundancy</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analysis.redundancy.toFixed(1)}%</div>
                <div className="text-xs text-muted-foreground">estimated</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Character frequency</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={copyCsv}
                >
                  Copy CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64 rounded-md border">
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Character</th>
                      <th className="px-3 py-2 text-right font-medium">Count</th>
                      <th className="px-3 py-2 text-right font-medium">%</th>
                      <th className="px-3 py-2 text-left font-medium">Distribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.entries.slice(0, MAX_DISPLAY_ROWS).map(([ch, count]) => {
                      const displayCh =
                        ch === '\n'
                          ? '\\n'
                          : ch === '\t'
                            ? '\\t'
                            : ch === ' '
                              ? 'space'
                              : ch
                      const percent = (count / analysis.total) * 100
                      return (
                        <tr key={ch} className="border-t">
                          <td className="px-3 py-1.5 font-mono">{displayCh}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{count}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{percent.toFixed(2)}%</td>
                          <td className="px-3 py-1.5">
                            <Progress value={percent} className="h-2" />
                          </td>
                        </tr>
                      )
                    })}
                    {analysis.entries.length > MAX_DISPLAY_ROWS && (
                      <tr className="border-t">
                        <td colSpan={4} className="px-3 py-2 text-center text-xs text-muted-foreground">
                          Showing first {MAX_DISPLAY_ROWS} of {analysis.entries.length} unique characters
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <Separator />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">Shannon</Badge>
            <span>H = −Σ pᵢ log₂(pᵢ)</span>
          </div>
        </>
      )}
    </div>
  )
}
