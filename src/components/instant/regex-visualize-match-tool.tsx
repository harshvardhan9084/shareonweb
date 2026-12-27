'use client'

// Regex Match Visualizer — highlights every match of a regex in a text preview,
// coloring each capture group differently. Runs fully on-device with the native
// RegExp engine; nothing leaves the browser.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { caseSensitive: true, global: true }

const GROUP_COLORS = [
  'bg-yellow-200',
  'bg-green-200',
  'bg-blue-200',
  'bg-pink-200',
  'bg-purple-200',
  'bg-orange-200',
  'bg-teal-200',
  'bg-red-200',
]

export function RegexVisualizeMatchTool() {
  const [pattern, setPattern] = useState('')
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('regex-visualize-match', DEFAULTS)

  const { matches, error, segments } = useMemo(() => {
    if (!pattern) return { matches: [], error: '', segments: [{ text, color: '' }] }

    let flags = ''
    if (settings.global) flags += 'g'
    if (!settings.caseSensitive) flags += 'i'

    let re: RegExp
    try {
      re = new RegExp(pattern, flags)
    } catch (e) {
      return { matches: [], error: (e as Error).message, segments: [{ text, color: '' }] }
    }

    const found: { groups: string[]; index: number; length: number }[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      found.push({ groups: m.slice(0), index: m.index, length: m[0].length })
      if (!settings.global) break
      if (m.index === re.lastIndex) re.lastIndex++
    }

    interface Seg { text: string; color: string; group?: number }
    const segs: Seg[] = []
    let cursor = 0
    for (const match of found) {
      if (match.index > cursor) segs.push({ text: text.slice(cursor, match.index), color: '' })
      const groupSegs: Seg[] = []
      let gc = match.index
      for (let g = 0; g < match.groups.length; g++) {
        const val = match.groups[g]
        if (val === undefined) continue
        const start = text.indexOf(val, gc)
        if (start === -1 || start >= match.index + match.length) continue
        if (start > gc) groupSegs.push({ text: text.slice(gc, start), color: '' })
        groupSegs.push({ text: val, color: GROUP_COLORS[g % GROUP_COLORS.length], group: g })
        gc = start + val.length
      }
      if (gc < match.index + match.length) groupSegs.push({ text: text.slice(gc, match.index + match.length), color: '' })
      segs.push(...groupSegs)
      cursor = match.index + match.length
    }
    if (cursor < text.length) segs.push({ text: text.slice(cursor), color: '' })

    return { matches: found, error: '', segments: segs }
  }, [pattern, text, settings.global, settings.caseSensitive])

  const handleCopy = async () => {
    const list = matches.map((m) => m.groups[0]).filter(Boolean).join('\n')
    if (!list) {
      toast.error('No matches to copy.')
      return
    }
    await copyWithFeedback(list)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your regex and text are processed entirely in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="regex-pattern">Regex pattern</Label>
        <Textarea
          id="regex-pattern"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="e.g. (\\d{3})-(\\d{4})"
          className="min-h-11 font-mono text-sm"
        />
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.caseSensitive}
            onChange={(e) => set({ caseSensitive: e.target.checked })}
            className="h-4 w-4"
          />
          Case sensitive
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.global}
            onChange={(e) => set({ global: e.target.checked })}
            className="h-4 w-4"
          />
          Global (all matches)
        </label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="regex-text">Text to search</Label>
        <Textarea
          id="regex-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your text here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="rounded-md border border-border p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Preview</span>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
            Copy matches
          </Button>
        </div>
        <div className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-sm">
          {segments.map((seg, i) => (
            <span key={i} className={seg.color}>
              {seg.text}
            </span>
          ))}
        </div>
      </div>

      {matches.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Matches ({matches.length})</h3>
          <div className="flex flex-wrap gap-2">
            {matches.slice(0, 20).map((match, i) => (
              <span
                key={i}
                className="rounded-md border border-border bg-background px-2 py-1 text-xs font-mono"
              >
                <span className={GROUP_COLORS[0]}>{match.groups[0]}</span>
                <span className="text-muted-foreground"> @ {match.index}</span>
              </span>
            ))}
            {matches.length > 20 && (
              <span className="text-xs text-muted-foreground">+{matches.length - 20} more</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
