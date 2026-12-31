'use client'

// Regex Pattern Harvester — collects sample strings and proposes regex candidates
// that match all positives while avoiding negatives. All inference happens locally
// with plain string ops — no server, no upload.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { escape: true }

interface Candidate {
  pattern: string
  score: number
  positive: number
  negative: number
}

function escapeLiteral(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function commonPrefix(a: string, b: string): string {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return a.slice(0, i)
}

function commonSuffix(a: string, b: string): string {
  let i = 0
  while (i < a.length && i < b.length && a[a.length - 1 - i] === b[b.length - 1 - i]) i++
  return a.slice(a.length - i)
}

function complexity(pattern: string): number {
  return pattern.length + (pattern.match(/\\./g) || []).length * 2
}

export function RegexGeneratorHarvesterTool() {
  const [positives, setPositives] = useState('')
  const [negatives, setNegatives] = useState('')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [testStr, setTestStr] = useState('')
  const [settings, set] = useToolSettings('regex-generator-harvester', DEFAULTS)

  const generate = useCallback(() => {
    const pos = positives.split(/\n+/).map(s => s.trim()).filter(Boolean)
    const neg = negatives.split(/\n+/).map(s => s.trim()).filter(Boolean)
    if (pos.length === 0) {
      toast.error('Add at least one positive sample.')
      return
    }
    if (pos.length > 50) {
      toast.error('Maximum 50 positive samples.')
      return
    }
    const escaped = pos.map(s => settings.escape ? escapeLiteral(s) : s)
    const prefix = pos.reduce(commonPrefix)
    const suffix = pos.reduce(commonSuffix)
    const alts = escaped.map(s => `(?:${s})`).join('|')
    const built: Candidate[] = []
    if (prefix) {
      const p = settings.escape ? escapeLiteral(prefix) : prefix
      built.push({ pattern: `^${p}`, score: complexity(`^${p}`), positive: pos.length, negative: neg.length })
    }
    if (suffix) {
      const s = settings.escape ? escapeLiteral(suffix) : suffix
      built.push({ pattern: `${s}$`, score: complexity(`${s}$`), positive: pos.length, negative: neg.length })
    }
    if (prefix && suffix) {
      const p = settings.escape ? escapeLiteral(prefix) : prefix
      const s = settings.escape ? escapeLiteral(suffix) : suffix
      built.push({ pattern: `^${p}.*${s}$`, score: complexity(`^${p}.*${s}$`), positive: pos.length, negative: neg.length })
    }
    built.push({ pattern: alts, score: complexity(alts), positive: pos.length, negative: neg.length })
    if (pos.length === 1) {
      built.push({ pattern: `^${escaped[0]}$`, score: complexity(`^${escaped[0]}$`), positive: 1, negative: neg.length })
    }
    const filtered = built.filter(c => {
      try {
        const re = new RegExp(c.pattern)
        return pos.every(s => re.test(s)) && neg.every(s => !re.test(s))
      } catch {
        return false
      }
    })
    if (filtered.length === 0) {
      toast.error('No pattern found that matches all samples while avoiding negatives.')
      setCandidates([])
      return
    }
    setCandidates(filtered.slice(0, 5))
    toast.success(`Generated ${filtered.length} candidate pattern${filtered.length > 1 ? 's' : ''}.`)
  }, [positives, negatives, settings.escape])

  const matches = useCallback((pattern: string) => {
    try {
      return new RegExp(pattern).test(testStr)
    } catch {
      return false
    }
  }, [testStr])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All regex inference runs in this tab. Your samples never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="pos">Positive samples (one per line, up to 50)</Label>
        <Textarea id="pos" value={positives} onChange={(e) => setPositives(e.target.value)} placeholder="hello\nworld\nhello world" className="min-h-28" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="neg">Negative samples (one per line, optional)</Label>
        <Textarea id="neg" value={negatives} onChange={(e) => setNegatives(e.target.value)} placeholder="goodbye\nfoo" className="min-h-20" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch id="escape" checked={settings.escape} onCheckedChange={(v) => set({ escape: v })} />
          <Label htmlFor="escape">Escape special characters in literals</Label>
        </div>
        <Button onClick={generate} className="min-h-11">Generate candidates</Button>
      </div>
      {candidates.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Candidate patterns</h3>
          {candidates.map((c, i) => (
            <div key={i} className="rounded-md border p-3 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <code className="flex-1 break-all text-sm bg-background rounded p-2">{c.pattern}</code>
                <Badge variant="secondary">complexity {c.score}</Badge>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(c.pattern)}>Copy pattern</Button>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor={`test-${i}`} className="text-xs">Test</Label>
                <input
                  id={`test-${i}`}
                  type="text"
                  className="flex-1 min-h-11 rounded-md border bg-background px-3 text-sm"
                  value={testStr}
                  onChange={(e) => setTestStr(e.target.value)}
                  placeholder="Type to test live"
                />
                <Badge variant={testStr && matches(c.pattern) ? 'default' : 'secondary'}>
                  {testStr ? (matches(c.pattern) ? 'match' : 'no match') : '—'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
