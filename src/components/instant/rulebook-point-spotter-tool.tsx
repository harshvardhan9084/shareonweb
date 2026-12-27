'use client'

// Rulebook Point Spotter — scans pasted rulebook text for scoring keywords
// (points, victory, win, lose, tie, bonus), highlights matching sentences,
// and lists them in a side panel with filter and copy. All processing is
// local text scanning in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const KEYWORDS = ['points', 'victory', 'win', 'lose', 'tie', 'bonus'] as const

type Keyword = (typeof KEYWORDS)[number]

const DEFAULTS = { filter: 'all' as 'all' | Keyword }

export function RulebookPointSpotterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('rulebook-point-spotter', DEFAULTS)

  const sentences = useMemo(() => {
    if (!text.trim()) return []
    const raw = text
      .replace(/\s+/g, ' ')
      .split(/(?<=[\.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    return raw
  }, [text])

  const matches = useMemo(() => {
    const results = sentences.map((sentence, index) => {
      const found = KEYWORDS.filter((kw) =>
        sentence.toLowerCase().includes(kw.toLowerCase())
      )
      return { sentence, index, found }
    })
    return results.filter((r) => r.found.length > 0)
  }, [sentences])

  const filteredMatches = useMemo(() => {
    if (settings.filter === 'all') return matches
    return matches.filter((m) => m.found.includes(settings.filter as Keyword))
  }, [matches, settings.filter])

  const copyAll = useCallback(async () => {
    if (filteredMatches.length === 0) {
      toast.error('No matches to copy.')
      return
    }
    const list = filteredMatches
      .map((m) => `${m.index + 1}. ${m.sentence}`)
      .join('\n')
    const ok = await copyWithFeedback(list)
    if (!ok) toast.error('Could not copy.')
  }, [filteredMatches])

  const clear = useCallback(() => {
    setText('')
    set({ filter: 'all' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scanning happens in this tab — your rulebook text never leaves your device." />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="rulebook-text" className="text-sm font-medium">
              Rulebook text
            </Label>
            <TwoStepClear
              question="Clear rulebook text?"
              onErase={clear}
              confirmLabel="Clear"
              keepLabel="Keep"
              trigger={<span>Clear</span>}
            />
          </div>
          <Textarea
            id="rulebook-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your rulebook text here…"
            className="min-h-44 resize-y"
          />
          <div className="flex flex-wrap gap-2">
            {KEYWORDS.map((kw) => {
              const count = matches.filter((m) => m.found.includes(kw)).length
              return (
                <Badge key={kw} variant="secondary" className="text-xs">
                  {kw}: {count}
                </Badge>
              )
            })}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="keyword-filter" className="text-sm font-medium">
              Filter by keyword
            </Label>
            <Select value={settings.filter} onValueChange={(v) => set({ filter: v as 'all' | Keyword })}>
              <SelectTrigger id="keyword-filter" className="min-h-11 w-36">
                <span className="capitalize">{settings.filter}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {KEYWORDS.map((kw) => (
                  <SelectItem key={kw} value={kw} className="capitalize">
                    {kw}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {filteredMatches.length} sentence{filteredMatches.length === 1 ? '' : 's'} with scoring keywords
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={copyAll}
              disabled={filteredMatches.length === 0}
            >
              Copy list
            </Button>
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto rounded-md border p-3">
            {filteredMatches.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {text.trim() ? 'No sentences match this filter. Try “score” or “definition”.' : 'Paste a rulebook to find scoring sentences.'}
              </p>
            ) : (
              filteredMatches.map((m) => (
                <div key={m.index} className="rounded-md bg-background p-2 text-sm">
                  <p className="mb-1 text-xs text-muted-foreground">Sentence {m.index + 1}</p>
                  <p>{m.sentence}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {m.found.map((kw) => (
                      <Badge key={kw} variant="outline" className="text-[10px]">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
