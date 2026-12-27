'use client'

// Text Diff Highlighter — compares two text versions character by character
// and shows a unified diff with additions in green and deletions in red.
// All computation happens locally with browser APIs; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ignoreWhitespace: false }

interface DiffPart {
  type: 'same' | 'add' | 'del'
  text: string
}

function computeDiff(a: string, b: string): DiffPart[] {
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array(m + 1).fill(0),
  )
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const parts: DiffPart[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      let len = 1
      while (i + len < n && j + len < m && a[i + len] === b[j + len]) len++
      parts.push({ type: 'same', text: a.slice(i, i + len) })
      i += len
      j += len
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      let len = 1
      while (i + len < n && dp[i + len + 1][j] >= dp[i + len][j + 1] && a[i + len] !== b[j]) len++
      parts.push({ type: 'del', text: a.slice(i, i + len) })
      i += len
    } else {
      let len = 1
      while (j + len < m && dp[i][j + len + 1] > dp[i + 1][j + len] && b[j + len] !== a[i]) len++
      parts.push({ type: 'add', text: b.slice(j, j + len) })
      j += len
    }
  }
  if (i < n) parts.push({ type: 'del', text: a.slice(i) })
  if (j < m) parts.push({ type: 'add', text: b.slice(j) })
  return parts
}

export function TextDiffHighlighterTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [settings, set] = useToolSettings('text-diff-highlighter', DEFAULTS)

  const normalizedLeft = useMemo(
    () => (settings.ignoreWhitespace ? left.replace(/\s+/g, '') : left),
    [left, settings.ignoreWhitespace],
  )
  const normalizedRight = useMemo(
    () => (settings.ignoreWhitespace ? right.replace(/\s+/g, '') : right),
    [right, settings.ignoreWhitespace],
  )

  const parts = useMemo(
    () => computeDiff(normalizedLeft, normalizedRight),
    [normalizedLeft, normalizedRight],
  )

  const stats = useMemo(() => {
    let added = 0
    let removed = 0
    let same = 0
    for (const p of parts) {
      if (p.type === 'add') added += p.text.length
      else if (p.type === 'del') removed += p.text.length
      else same += p.text.length
    }
    return { added, removed, same }
  }, [parts])

  const unified = useMemo(() => {
    let out = ''
    for (const p of parts) {
      if (p.type === 'add') out += '+' + p.text
      else if (p.type === 'del') out += '-' + p.text
      else out += ' ' + p.text
    }
    return out
  }, [parts])

  const handleCopy = useCallback(() => {
    if (!unified) {
      toast.error('Nothing to copy — paste text first.')
      return
    }
    copyWithFeedback(unified)
  }, [unified])

  const handleDownload = useCallback(() => {
    if (!unified) {
      toast.error('Nothing to download — paste text first.')
      return
    }
    const blob = new Blob([unified], { type: 'text/plain' })
    downloadBlob(blob, 'text-diff.diff')
  }, [unified])

  const handlePasteLeft = useCallback((text: string) => setLeft(text), [])
  const handlePasteRight = useCallback((text: string) => setRight(text), [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Both texts are compared in this tab. Nothing is sent anywhere." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="diff-left">Original text</Label>
            <div className="flex items-center gap-2">
              <PasteButton target="original text" onPaste={handlePasteLeft} />
              <TwoStepClear
                question="Clear original text?"
                onErase={() => setLeft('')}
              />
            </div>
          </div>
          <Textarea
            id="diff-left"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder="Paste the original version here…"
            className="min-h-44 font-mono text-sm"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="diff-right">Edited text</Label>
            <div className="flex items-center gap-2">
              <PasteButton target="edited text" onPaste={handlePasteRight} />
              <TwoStepClear
                question="Clear edited text?"
                onErase={() => setRight('')}
              />
            </div>
          </div>
          <Textarea
            id="diff-right"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder="Paste the edited version here…"
            className="min-h-44 font-mono text-sm"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="ignore-whitespace"
            checked={settings.ignoreWhitespace}
            onCheckedChange={(v) => set({ ignoreWhitespace: v })}
          />
          <Label htmlFor="ignore-whitespace">Ignore whitespace</Label>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-emerald-600">+{stats.added} added</Badge>
          <Badge variant="secondary" className="text-red-600">−{stats.removed} removed</Badge>
          <Badge variant="secondary">{stats.same} unchanged</Badge>
        </div>
      </div>
      <Separator />
      <div className="space-y-2">
        <Label htmlFor="diff-output">Unified diff</Label>
        <div
          id="diff-output"
          className="max-h-72 min-h-32 overflow-auto rounded-md border bg-background p-3 font-mono text-sm leading-relaxed"
          aria-live="polite"
        >
          {parts.length === 0 ? (
            <span className="text-muted-foreground">Paste both texts above to see the diff.</span>
          ) : (
            parts.map((part, idx) => (
              <span
                key={idx}
                className={
                  part.type === 'add'
                    ? 'bg-emerald-100 text-emerald-900'
                    : part.type === 'del'
                      ? 'bg-red-100 text-red-900 line-through'
                      : ''
                }
              >
                {part.text}
              </span>
            ))
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy diff</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .diff</Button>
      </div>
    </div>
  )
}