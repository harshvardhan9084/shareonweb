'use client'

// Feedback Theme Cluster — clusters pasted client feedback into themed groups
// using word-frequency and sentence-similarity scoring. Runs entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { minClusterSize: 2 }

const POSITIVE = ['great', 'love', 'excellent', 'good', 'happy', 'thanks', 'thank', 'awesome', 'nice', 'perfect', 'best', 'like', 'clear', 'easy', 'fast']
const NEGATIVE = ['bad', 'poor', 'hate', 'dislike', 'slow', 'confusing', 'wrong', 'issue', 'problem', 'bug', 'error', 'frustrating', 'unclear', 'difficult', 'expensive', 'late', 'missed', 'broken']

function sentimentFor(text: string): 'positive' | 'neutral' | 'negative' {
  const lower = text.toLowerCase()
  let score = 0
  for (const w of POSITIVE) if (lower.includes(w)) score++
  for (const w of NEGATIVE) if (lower.includes(w)) score--
  if (score > 0) return 'positive'
  if (score < 0) return 'negative'
  return 'neutral'
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 3)
}

function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean)
}

function similarity(a: string, b: string): number {
  const ta = new Set(tokenize(a))
  const tb = new Set(tokenize(b))
  if (ta.size === 0 || tb.size === 0) return 0
  let inter = 0
  for (const w of ta) if (tb.has(w)) inter++
  return inter / Math.sqrt(ta.size * tb.size)
}

interface Cluster {
  id: number
  name: string
  sentences: string[]
  sentiment: 'positive' | 'neutral' | 'negative'
}

interface ThemeExport {
  themes: { name: string; count: number; sentiment: string; quotes: string[] }[]
}

function clusterSentences(sentences: string[], minSize: number): Cluster[] {
  const clusters: Cluster[] = []
  const used = new Set<number>()

  for (let i = 0; i < sentences.length; i++) {
    if (used.has(i)) continue
    const group = [sentences[i]]
    used.add(i)
    for (let j = i + 1; j < sentences.length; j++) {
      if (used.has(j)) continue
      if (similarity(sentences[i], sentences[j]) > 0.18) {
        group.push(sentences[j])
        used.add(j)
      }
    }
    if (group.length >= minSize) {
      const joined = group.join(' ')
      const words = tokenize(joined)
      const freq = new Map<string, number>()
      for (const w of words) freq.set(w, (freq.get(w) || 0) + 1)
      let best = ''
      let bestCount = 0
      for (const [w, c] of freq) {
        if (w.length > 3 && c > bestCount) { best = w; bestCount = c }
      }
      const name = best ? best.charAt(0).toUpperCase() + best.slice(1) : 'Theme ' + (clusters.length + 1)
      const sentiments = group.map(sentimentFor)
      const pos = sentiments.filter(s => s === 'positive').length
      const neg = sentiments.filter(s => s === 'negative').length
      const sentiment = pos > neg ? 'positive' : neg > pos ? 'negative' : 'neutral'
      clusters.push({ id: clusters.length, name, sentences: group, sentiment })
    } else {
      for (const s of group) {
        clusters.push({ id: clusters.length, name: 'Misc', sentences: [s], sentiment: sentimentFor(s) })
      }
    }
  }
  return clusters
}

export function ClientFeedbackThemeClusterTool() {
  const [text, setText] = useState('')
  const [clusters, setClusters] = useState<Cluster[]>([])
  const [settings, set] = useToolSettings('client-feedback-theme-cluster', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Paste some client feedback first.')
      return
    }
    const sentences = splitSentences(trimmed)
    if (sentences.length < 2) {
      toast.error('Need at least two sentences to cluster.')
      return
    }
    const result = clusterSentences(sentences, settings.minClusterSize)
    setClusters(result)
    if (result.length === 0) toast.error('No themes found — try more text.')
  }, [text, settings.minClusterSize])

  const rename = useCallback((id: number, name: string) => {
    setClusters(prev => prev.map(c => c.id === id ? { ...c, name } : c))
  }, [])

  const merge = useCallback((fromId: number, toId: number) => {
    if (fromId === toId) return
    setClusters(prev => {
      const from = prev.find(c => c.id === fromId)
      const to = prev.find(c => c.id === toId)
      if (!from || !to) return prev
      const merged: Cluster = {
        id: toId,
        name: to.name,
        sentences: [...to.sentences, ...from.sentences],
        sentiment: (() => {
          const s = [...to.sentences, ...from.sentences].map(sentimentFor)
          const pos = s.filter(x => x === 'positive').length
          const neg = s.filter(x => x === 'negative').length
          return pos > neg ? 'positive' : neg > pos ? 'negative' : 'neutral'
        })(),
      }
      return prev.filter(c => c.id !== fromId).map(c => c.id === toId ? merged : c)
    })
  }, [])

  const split = useCallback((id: number) => {
    setClusters(prev => {
      const cluster = prev.find(c => c.id === id)
      if (!cluster || cluster.sentences.length < 2) return prev
      const half = Math.ceil(cluster.sentences.length / 2)
      const a = cluster.sentences.slice(0, half)
      const b = cluster.sentences.slice(half)
      const newClusters = prev.filter(c => c.id !== id)
      newClusters.push({ id, name: cluster.name + ' A', sentences: a, sentiment: sentimentFor(a.join(' ')) })
      newClusters.push({ id: Math.max(...prev.map(c => c.id)) + 1, name: cluster.name + ' B', sentences: b, sentiment: sentimentFor(b.join(' ')) })
      return newClusters
    })
  }, [])

  const exportMarkdown = useCallback(() => {
    if (clusters.length === 0) {
      toast.error('Cluster some feedback first.')
      return
    }
    let md = '# Feedback Theme Analysis\n\n'
    clusters.forEach(c => {
      md += `## ${c.name} (${c.sentences.length}) — ${c.sentiment}\n\n`
      c.sentences.forEach(s => { md += `- ${s}\n` })
      md += '\n'
    })
    downloadBlob(new Blob([md], { type: 'text/markdown' }), 'feedback-themes.md')
  }, [clusters])

  const exportJSON = useCallback(() => {
    if (clusters.length === 0) {
      toast.error('Cluster some feedback first.')
      return
    }
    const data: ThemeExport = {
      themes: clusters.map(c => ({ name: c.name, count: c.sentences.length, sentiment: c.sentiment, quotes: c.sentences })),
    }
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'feedback-themes.json')
  }, [clusters])

  const sentimentColor = useMemo(() => ({
    positive: 'bg-green-100 text-green-800',
    neutral: 'bg-gray-100 text-gray-700',
    negative: 'bg-red-100 text-red-800',
  }), [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your feedback never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="feedback-input">Client feedback</Label>
        <Textarea
          id="feedback-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste email threads, review notes, or meeting minutes…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <Label htmlFor="min-size">Min cluster size</Label>
          <Select
            value={String(settings.minClusterSize)}
            onValueChange={(v) => set({ minClusterSize: parseInt(v) })}
          >
            <SelectTrigger id="min-size" className="min-h-11 w-24">
              <span>{settings.minClusterSize}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11">Cluster</Button>
        <TwoStepClear
          question="Clear all feedback and clusters?"
          onErase={() => { setText(''); setClusters([]) }}
        />
      </div>
      {clusters.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportMarkdown}>Export MD</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportJSON}>Export JSON</Button>
          </div>
          {clusters.map(cluster => (
            <div key={cluster.id} className="rounded-lg border bg-background p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={cluster.name}
                  onChange={(e) => rename(cluster.id, e.target.value)}
                  className="min-h-11 w-48 font-medium"
                  aria-label={`Theme name for cluster ${cluster.id + 1}`}
                />
                <Badge className={sentimentColor[cluster.sentiment]}>{cluster.sentiment}</Badge>
                <Badge variant="outline">{cluster.sentences.length} {cluster.sentences.length === 1 ? 'quote' : 'quotes'}</Badge>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => split(cluster.id)} disabled={cluster.sentences.length < 2}>Split</Button>
                <Select
                  value=""
                  onValueChange={(v) => merge(cluster.id, parseInt(v))}
                >
                  <SelectTrigger className="min-h-11 w-28" aria-label={`Merge cluster ${cluster.id + 1} into another`}>
                    <span>Merge…</span>
                  </SelectTrigger>
                  <SelectContent>
                    {clusters.filter(c => c.id !== cluster.id).map(c => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {cluster.sentences.map((s, i) => (
                  <li key={i} className="border-l-2 border-border pl-2">{s}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}