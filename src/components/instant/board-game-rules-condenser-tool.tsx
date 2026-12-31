'use client'

// Rules Condenser — paste a rulebook and get key rules grouped by topic,
// with checkboxes and Markdown export. All text processing happens here in
// this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minLength: 8 }

const TOPIC_KEYWORDS: Record<string, string[]> = {
  setup: ['setup', 'set up', 'place', 'deal', 'draw', 'prepare', 'arrange', 'each player', 'shuffle'],
  turn: ['turn', 'on your turn', 'action', 'move', 'roll', 'play', 'choose', 'may', 'must'],
  scoring: ['score', 'points', 'earn', 'win', 'gain', 'count'],
  endgame: ['end', 'game ends', 'final', 'when the game', 'last', 'finish']
}

const TOPIC_LABELS: Record<string, string> = {
  setup: 'Setup',
  turn: 'Turn',
  scoring: 'Scoring',
  endgame: 'Endgame'
}

const IMPERATIVE_VERBS = [
  'place', 'take', 'draw', 'roll', 'move', 'play', 'choose', 'set', 'deal',
  'put', 'give', 'remove', 'add', 'pick', 'shuffle', 'discard', 'flip',
  'score', 'count', 'gain', 'lose', 'win', 'end', 'finish', 'start', 'begin',
  'assign', 'build', 'create', 'select', 'pass', 'press', 'tap', 'click',
  'read', 'write', 'say', 'show', 'place', 'stack', 'sort', 'separate',
  'turn', 'reveal', 'hide', 'keep', 'hold', 'drop', 'return', 'exchange',
  'trade', 'spend', 'pay', 'collect', 'earn', 'advance', 'skip', 'repeat',
  'follow', 'check', 'verify', 'confirm', 'close', 'open', 'fill', 'empty',
  'cover', 'uncover', 'mark', 'note', 'record', 'track', 'use', 'apply'
]

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function isImperative(sentence: string): boolean {
  const lower = sentence.toLowerCase()
  const firstWord = lower.split(/\s+/)[0]?.replace(/[^a-z]/g, '') ?? ''
  return IMPERATIVE_VERBS.includes(firstWord)
}

function classifyTopic(sentence: string): string {
  const lower = sentence.toLowerCase()
  let bestTopic = 'turn'
  let bestScore = 0
  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    const score = keywords.filter((k) => lower.includes(k)).length
    if (score > bestScore) {
      bestScore = score
      bestTopic = topic
    }
  }
  return bestTopic
}

export function BoardGameRulesCondenserTool() {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [settings] = useToolSettings('board-game-rules-condenser', DEFAULTS)

  const rules = useMemo(() => {
    if (!text.trim()) return []
    return splitSentences(text)
      .filter((s) => s.length >= settings.minLength && isImperative(s))
      .map((sentence, index) => ({
        id: `rule-${index}`,
        sentence,
        topic: classifyTopic(sentence)
      }))
  }, [text, settings.minLength])

  const grouped = useMemo(() => {
    const groups: Record<string, { id: string; sentence: string }[]> = {
      setup: [],
      turn: [],
      scoring: [],
      endgame: []
    }
    for (const rule of rules) {
      groups[rule.topic].push(rule)
    }
    return groups
  }, [rules])

  const toggle = useCallback((id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }))
  }, [])

  const buildMarkdown = useCallback(() => {
    const lines: string[] = ['# Board Game Rules Notes', '']
    for (const topic of Object.keys(TOPIC_LABELS)) {
      const items = grouped[topic]
      if (items.length === 0) continue
      lines.push(`## ${TOPIC_LABELS[topic]}`, '')
      for (const item of items) {
        const mark = checked[item.id] ? '[x]' : '[ ]'
        lines.push(`- ${mark} ${item.sentence}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }, [grouped, checked])

  const handleDownload = useCallback(() => {
    const md = buildMarkdown()
    const blob = new Blob([md], { type: 'text/markdown' })
    downloadBlob(blob, 'board-game-rules-notes.md')
  }, [buildMarkdown])

  const handleCopy = useCallback(() => {
    const md = buildMarkdown()
    if (!md.trim()) {
      toast.error('Nothing to copy yet — paste a rulebook first.')
      return
    }
    copyWithFeedback(md)
  }, [buildMarkdown])

  const totalRules = rules.length
  const coveredCount = rules.filter((r) => checked[r.id]).length

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is processed entirely in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="rulebook-text">Rulebook text</Label>
        <Textarea
          id="rulebook-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your rulebook text here…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{totalRules} rules found</Badge>
        {totalRules > 0 && (
          <Badge variant="outline">{coveredCount} / {totalRules} covered</Badge>
        )}
      </div>
      {totalRules > 0 && (
        <div className="space-y-4">
          {Object.entries(TOPIC_LABELS).map(([topic, label]) => {
            const items = grouped[topic]
            if (items.length === 0) return null
            return (
              <div key={topic} className="space-y-2">
                <h3 className="text-sm font-semibold">{label}</h3>
                <div className="space-y-1 rounded-md border bg-background p-3">
                  {items.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start gap-3 rounded-md p-2 hover:bg-muted"
                    >
                      <Checkbox
                        checked={!!checked[item.id]}
                        onCheckedChange={() => toggle(item.id)}
                        className="mt-0.5 min-h-11 min-w-11"
                      />
                      <span className={`text-sm leading-relaxed ${checked[item.id] ? 'text-muted-foreground line-through' : ''}`}>
                        {item.sentence}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">Copy Markdown</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1 sm:flex-none">Download .md</Button>
          </div>
        </div>
      )}
      {totalRules === 0 && text.trim() && (
        <p className="text-sm text-muted-foreground">No imperative rules found — try pasting more text.</p>
      )}
    </div>
  )
}
