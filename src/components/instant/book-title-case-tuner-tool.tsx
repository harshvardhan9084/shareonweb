'use client'

// Book Title Case Tuner — applies Chicago or AP title case rules to book
// titles and subtitles. Runs entirely in the browser; no text leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'chicago' }

const CHICAGO_LOWER = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'yet', 'so',
  'as', 'at', 'by', 'down', 'from', 'in', 'into', 'like', 'near', 'of',
  'off', 'on', 'onto', 'out', 'over', 'past', 'than', 'to', 'up', 'upon',
  'with', 'via', 'per', 'amid', 'among', 'around', 'before', 'behind',
  'below', 'beneath', 'between', 'beyond', 'despite', 'during', 'except',
  'inside', 'outside', 'since', 'through', 'throughout', 'toward', 'under',
  'until', 'when', 'where', 'while', 'within', 'without', 'after', 'along',
  'against', 'across', 'beside', 'besides', 'concerning', 'considering',
  'following', 'including', 'minus', 'opposite', 'plus', 'regarding',
  'round', 'save', 'till', 'towards', 'underneath', 'unlike', 'versus',
  'amidst', 'amongst', 'atop', 'circa', 'mid', 'qua', 'sans', 'unto'
])

const AP_LOWER = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'yet', 'so',
  'as', 'at', 'by', 'down', 'from', 'in', 'into', 'like', 'near', 'of',
  'off', 'on', 'onto', 'out', 'over', 'past', 'than', 'to', 'up', 'upon',
  'with', 'via', 'per', 'minus', 'plus', 'save', 'until', 'versus'
])

function titleCaseWord(word: string): string {
  if (word.length === 0) return word
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

function splitTitle(title: string): string[] {
  return title.split(/(\s+|:)/).filter(Boolean)
}

function isPunctuation(word: string): boolean {
  return /^[^a-zA-Z0-9]+$/.test(word)
}

export function BookTitleCaseTunerTool() {
  const [title, setTitle] = useState('')
  const [properNouns, setProperNouns] = useState<Set<string>>(new Set())
  const [settings, set] = useToolSettings('book-title-case-tuner', DEFAULTS)

  const isLower = useCallback((word: string) => {
    const lower = word.toLowerCase()
    if (settings.style === 'ap') return AP_LOWER.has(lower)
    return CHICAGO_LOWER.has(lower)
  }, [settings.style])

  const convertTitle = useCallback((input: string): { words: string[]; changed: boolean[] } => {
    const tokens = splitTitle(input)
    const words: string[] = []
    const changed: boolean[] = []
    let isFirst = true

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      if (token === ':') {
        words.push(':')
        changed.push(false)
        isFirst = true
        continue
      }
      if (isPunctuation(token)) {
        words.push(token)
        changed.push(false)
        continue
      }
      const lower = token.toLowerCase()
      const isProper = properNouns.has(lower)
      const isLast = i === tokens.length - 1 || tokens[i + 1] === ':'
      const shouldCap = isFirst || isLast || isProper || !isLower(token)
      const converted = shouldCap ? titleCaseWord(token) : token.toLowerCase()
      words.push(converted)
      changed.push(converted !== token)
      isFirst = false
    }

    return { words, changed }
  }, [properNouns, isLower])

  const { words, changed } = useMemo(() => convertTitle(title), [title, convertTitle])
  const result = words.join('')

  const toggleProper = useCallback((word: string) => {
    setProperNouns(prev => {
      const next = new Set(prev)
      const lower = word.toLowerCase()
      if (next.has(lower)) next.delete(lower)
      else next.add(lower)
      return next
    })
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a title first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleMarkAllProper = useCallback(() => {
    const tokens = splitTitle(title)
    const newSet = new Set(properNouns)
    tokens.forEach(t => {
      if (t !== ':' && !isPunctuation(t) && !isLower(t)) newSet.add(t.toLowerCase())
    })
    setProperNouns(newSet)
    toast.success('Marked all major words as proper nouns.')
  }, [title, properNouns, isLower])

  const handleClearProper = useCallback(() => {
    setProperNouns(new Set())
    toast.success('Cleared proper noun marks.')
  }, [])

  const uniqueWords = useMemo(() => {
    const tokens = splitTitle(title)
    return Array.from(new Set(tokens.filter(t => t !== ':' && !isPunctuation(t)))).slice(0, 8)
  }, [title])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your title is processed here in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="title-input">Book Title or Subtitle</Label>
        <Input
          id="title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. the great gatsby: a novel"
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="style-select">Style Guide</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="style-select" className="min-h-11 w-full">
              <span>{settings.style === 'chicago' ? 'Chicago' : 'AP'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="chicago">Chicago</SelectItem>
              <SelectItem value="ap">AP</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end space-x-2">
          <Button variant="outline" className="min-h-11 flex-1" onClick={handleMarkAllProper}>
            Mark Proper Nouns
          </Button>
          <Button variant="outline" className="min-h-11" onClick={handleClearProper}>
            Clear
          </Button>
        </div>
      </div>

      {uniqueWords.length > 0 && (
        <div className="space-y-2">
          <Label>Proper Noun Marks</Label>
          <div className="flex flex-wrap gap-2">
            {uniqueWords.map(word => {
              const lower = word.toLowerCase()
              const marked = properNouns.has(lower)
              return (
                <Button
                  key={lower}
                  variant={marked ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-11"
                  onClick={() => toggleProper(word)}
                >
                  {word} {marked ? '✓' : '*'}
                </Button>
              )
            })}
          </div>
        </div>
      )}

      {title && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Converted Title</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-lg font-medium leading-relaxed">
              {words.map((word, i) => (
                <span key={i}>
                  {changed[i] ? (
                    <span className="bg-yellow-100 text-yellow-900 dark:bg-yellow-900/30 dark:text-yellow-100 rounded px-0.5">
                      {word}
                    </span>
                  ) : (
                    <span>{word}</span>
                  )}
                </span>
              ))}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {changed.some(Boolean) && (
              <Badge variant="secondary">
                {changed.filter(Boolean).length} word{changed.filter(Boolean).length === 1 ? '' : 's'} changed
              </Badge>
            )}
            <Badge variant="outline">
              {settings.style === 'chicago' ? 'Chicago' : 'AP'} style
            </Badge>
          </div>
        </div>
      )}
    </div>
  )
}
