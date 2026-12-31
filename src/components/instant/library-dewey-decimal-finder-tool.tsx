'use client'

// Dewey Decimal Finder — matches a topic to a Dewey Decimal classification using
// a built-in keyword table, shows the hierarchy and neighbors, and lets you
// add notes and export as plain text. All runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { notes: '' }

interface DeweyEntry {
  num: string
  label: string
  keywords: string[]
}

const MAIN_CLASSES = [
  { num: '000', label: 'Computer science, information & general works' },
  { num: '100', label: 'Philosophy & psychology' },
  { num: '200', label: 'Religion' },
  { num: '300', label: 'Social sciences' },
  { num: '400', label: 'Language' },
  { num: '500', label: 'Science' },
  { num: '600', label: 'Technology' },
  { num: '700', label: 'Arts & recreation' },
  { num: '800', label: 'Literature' },
  { num: '900', label: 'History & geography' },
]

const ENTRIES: DeweyEntry[] = [
  { num: '004', label: 'Data processing & computer science', keywords: ['computer', 'computing', 'software', 'programming', 'algorithm', 'data', 'digital'] },
  { num: '020', label: 'Library & information sciences', keywords: ['library', 'librarian', 'catalog', 'archive'] },
  { num: '030', label: 'Encyclopedias & books of facts', keywords: ['encyclopedia', 'facts', 'almanac'] },
  { num: '100', label: 'Philosophy', keywords: ['philosophy', 'ethics', 'logic', 'thought', 'mind'] },
  { num: '150', label: 'Psychology', keywords: ['psychology', 'mind', 'behavior', 'emotion', 'cognition'] },
  { num: '200', label: 'Religion', keywords: ['religion', 'god', 'faith', 'spirituality', 'bible', 'islam', 'hinduism', 'buddhism'] },
  { num: '300', label: 'Social sciences', keywords: ['society', 'sociology', 'anthropology', 'culture', 'community'] },
  { num: '320', label: 'Political science', keywords: ['politics', 'government', 'policy', 'election', 'democracy'] },
  { num: '330', label: 'Economics', keywords: ['economics', 'economy', 'finance', 'money', 'market', 'trade'] },
  { num: '340', label: 'Law', keywords: ['law', 'legal', 'court', 'justice', 'constitution'] },
  { num: '370', label: 'Education', keywords: ['education', 'school', 'teaching', 'learning', 'student'] },
  { num: '400', label: 'Language', keywords: ['language', 'linguistics', 'grammar', 'words', 'vocabulary'] },
  { num: '500', label: 'Science', keywords: ['science', 'scientific', 'natural'] },
  { num: '510', label: 'Mathematics', keywords: ['math', 'mathematics', 'algebra', 'geometry', 'calculus', 'statistics'] },
  { num: '520', label: 'Astronomy', keywords: ['astronomy', 'space', 'stars', 'planets', 'cosmos'] },
  { num: '530', label: 'Physics', keywords: ['physics', 'energy', 'matter', 'quantum', 'relativity'] },
  { num: '540', label: 'Chemistry', keywords: ['chemistry', 'chemical', 'molecules', 'elements'] },
  { num: '550', label: 'Earth sciences & geology', keywords: ['geology', 'earth', 'minerals', 'rocks', 'volcano'] },
  { num: '570', label: 'Biology', keywords: ['biology', 'life', 'cells', 'genetics', 'evolution'] },
  { num: '580', label: 'Plants (Botany)', keywords: ['plants', 'botany', 'flowers', 'trees', 'vegetation'] },
  { num: '590', label: 'Animals (Zoology)', keywords: ['animals', 'zoology', 'birds', 'mammals', 'reptiles', 'insects'] },
  { num: '600', label: 'Technology', keywords: ['technology', 'engineering', 'applied'] },
  { num: '610', label: 'Medicine & health', keywords: ['medicine', 'health', 'doctor', 'disease', 'medical', 'nursing'] },
  { num: '620', label: 'Engineering', keywords: ['engineering', 'mechanical', 'electrical', 'civil', 'construction'] },
  { num: '630', label: 'Agriculture', keywords: ['agriculture', 'farming', 'crops', 'livestock', 'gardening'] },
  { num: '640', label: 'Home & family management', keywords: ['cooking', 'recipes', 'home', 'family', 'sewing', 'cleaning'] },
  { num: '650', label: 'Management & public relations', keywords: ['business', 'management', 'marketing', 'accounting', 'entrepreneurship'] },
  { num: '700', label: 'Arts & recreation', keywords: ['art', 'arts', 'recreation', 'leisure'] },
  { num: '710', label: 'Landscaping & area planning', keywords: ['landscaping', 'gardens', 'parks', 'urban planning'] },
  { num: '720', label: 'Architecture', keywords: ['architecture', 'buildings', 'design', 'structures'] },
  { num: '730', label: 'Sculpture', keywords: ['sculpture', 'statues', 'carving', 'ceramics'] },
  { num: '740', label: 'Drawing & decorative arts', keywords: ['drawing', 'decorative', 'crafts', 'design'] },
  { num: '750', label: 'Painting', keywords: ['painting', 'paint', 'canvas', 'artist'] },
  { num: '770', label: 'Photography & computer art', keywords: ['photography', 'photo', 'camera', 'images', 'pictures'] },
  { num: '780', label: 'Music', keywords: ['music', 'song', 'composition', 'instrument', 'orchestra'] },
  { num: '790', label: 'Recreational & performing arts', keywords: ['sports', 'games', 'theater', 'dance', 'film', 'movies', 'hobbies'] },
  { num: '800', label: 'Literature', keywords: ['literature', 'poetry', 'fiction', 'novels', 'plays', 'stories'] },
  { num: '810', label: 'American literature', keywords: ['american literature', 'mark twain', 'hemingway'] },
  { num: '820', label: 'English & Old English literatures', keywords: ['english literature', 'shakespeare', 'dickens', 'austen'] },
  { num: '900', label: 'History & geography', keywords: ['history', 'geography', 'travel'] },
  { num: '910', label: 'Geography & travel', keywords: ['geography', 'travel', 'maps', 'countries', 'cities'] },
  { num: '920', label: 'Biography & genealogy', keywords: ['biography', 'biographies', 'life stories', 'genealogy'] },
  { num: '930', label: 'History of ancient world', keywords: ['ancient', 'rome', 'greece', 'egypt', 'mesopotamia'] },
  { num: '940', label: 'History of Europe', keywords: ['europe', 'european history', 'france', 'germany', 'england'] },
  { num: '970', label: 'History of North America', keywords: ['north america', 'united states', 'canada', 'mexico'] },
  { num: '980', label: 'History of South America', keywords: ['south america', 'brazil', 'argentina', 'peru'] },
]

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
}

function findEntry(query: string): DeweyEntry | null {
  const q = normalize(query)
  if (!q) return null
  const words = q.split(' ')
  let best: DeweyEntry | null = null
  let bestScore = 0
  for (const entry of ENTRIES) {
    let score = 0
    for (const kw of entry.keywords) {
      const nkw = normalize(kw)
      if (q.includes(nkw)) score += nkw.split(' ').length
      else if (nkw.includes(q)) score += 1
      else {
        const kwWords = nkw.split(' ')
        for (const w of words) {
          if (kwWords.includes(w)) score += 0.5
        }
      }
    }
    if (score > bestScore) {
      bestScore = score
      best = entry
    }
  }
  if (bestScore === 0) return null
  return best
}

function getMainClass(num: string) {
  const prefix = num.slice(0, 1) + '00'
  return MAIN_CLASSES.find((m) => m.num === prefix) ?? null
}

function getNeighbors(num: string) {
  const idx = ENTRIES.findIndex((e) => e.num === num)
  if (idx === -1) return []
  const start = Math.max(0, idx - 1)
  const end = Math.min(ENTRIES.length - 1, idx + 1)
  return ENTRIES.slice(start, end + 1)
}

function buildHierarchy(entry: DeweyEntry) {
  const main = getMainClass(entry.num)
  const lines: string[] = []
  if (main) {
    lines.push(`${main.num} — ${main.label}`)
  }
  lines.push(`${entry.num} — ${entry.label}`)
  return lines
}

export function LibraryDeweyDecimalFinderTool() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<DeweyEntry | null>(null)
  const [settings, set] = useToolSettings('library-dewey-decimal-finder', DEFAULTS)

  const matched = useMemo(() => findEntry(query), [query])

  const run = useCallback(() => {
    if (!query.trim()) {
      toast.error('Type a topic first.')
      setResult(null)
      return
    }
    if (!matched) {
      toast.error('I could not find a Dewey Decimal match for that topic.')
      setResult(null)
      return
    }
    setResult(matched)
  }, [matched, query])

  const exportText = useCallback(() => {
    if (!result) return
    const lines: string[] = []
    lines.push('Dewey Decimal Finder')
    lines.push(`Topic: ${query.trim()}`)
    lines.push(`Dewey Decimal: ${result.num}`)
    lines.push('')
    lines.push('Hierarchy:')
    lines.push(...buildHierarchy(result))
    const neighbors = getNeighbors(result.num)
    if (neighbors.length > 0) {
      lines.push('')
      lines.push('Neighboring ranges:')
      for (const n of neighbors) {
        lines.push(`${n.num} — ${n.label}`)
      }
    }
    if (settings.notes.trim()) {
      lines.push('')
      lines.push('Local notes:')
      lines.push(settings.notes.trim())
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `dewey-${result.num}.txt`)
  }, [result, query, settings.notes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using a built-in keyword table. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="dewey-query">Topic or keyword</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="dewey-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') run() }}
            placeholder="e.g. cats, photography, history"
            className="min-h-11 flex-1"
          />
          <Button onClick={run} className="min-h-11">Find Dewey number</Button>
        </div>
      </div>

      {matched && !result && (
        <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
          I would match <span className="font-medium text-foreground">{matched.label}</span> ({matched.num}). Press &ldquo;Find Dewey number&rdquo; to confirm.
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm text-muted-foreground">Dewey Decimal</div>
                <div className="text-2xl font-bold">{result.num}</div>
              </div>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.num)}>
                Copy number
              </Button>
            </div>
            <div className="mt-3 text-sm">{result.label}</div>
          </div>

          <div className="rounded-md border bg-background p-4">
            <div className="text-sm font-medium">Hierarchy</div>
            <div className="mt-2 space-y-1">
              {buildHierarchy(result).map((line) => (
                <div key={line} className="text-sm">{line}</div>
              ))}
            </div>
          </div>

          <div className="rounded-md border bg-background p-4">
            <div className="text-sm font-medium">Neighboring ranges</div>
            <div className="mt-2 grid gap-1 sm:grid-cols-3">
              {getNeighbors(result.num).map((n) => (
                <div key={n.num} className="rounded border p-2 text-sm">
                  <span className="font-medium">{n.num}</span> — {n.label}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dewey-notes">Local notes</Label>
            <Textarea
              id="dewey-notes"
              value={settings.notes}
              onChange={(e) => set({ notes: e.target.value })}
              placeholder="Add your own notes about this classification..."
              className="min-h-24"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={exportText}>
              Download as .txt
            </Button>
            <TwoStepClear
              question="Clear all results and notes?"
              onErase={() => { setQuery(''); setResult(null); set({ notes: '' }) }}
            />
          </div>
        </div>
      )}
    </div>
  )
}