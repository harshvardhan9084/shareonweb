'use client'

// Vocabulary List — track words, meanings, and example sentences for study.
// All data stays in this browser tab via local storage; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  entries: [] as Array<{ word: string; meaning: string; example: string }>,
}

interface Entry {
  word: string
  meaning: string
  example: string
}

export function VocabListTool() {
  const [settings, set] = useToolSettings('vocab-list', DEFAULTS)
  const [word, setWord] = useState('')
  const [meaning, setMeaning] = useState('')
  const [example, setExample] = useState('')

  const addEntry = useCallback(() => {
    const trimmedWord = word.trim()
    const trimmedMeaning = meaning.trim()
    if (!trimmedWord || !trimmedMeaning) {
      toast.error('Word and meaning are required.')
      return
    }
    const newEntry = { word: trimmedWord, meaning: trimmedMeaning, example: example.trim() }
    set({ entries: [newEntry, ...settings.entries] })
    setWord('')
    setMeaning('')
    setExample('')
    toast.success('Word added.')
  }, [word, meaning, example, settings.entries, set])

  const removeEntry = useCallback(
    (index: number) => {
      const next = settings.entries.filter((_, i) => i !== index)
      set({ entries: next })
      toast.success('Entry removed.')
    },
    [settings.entries, set]
  )

  const downloadList = useCallback(() => {
    if (settings.entries.length === 0) {
      toast.error('Your list is empty — add a word first.')
      return
    }
    const text = settings.entries
      .map((e, i) => `${i + 1}. ${e.word} — ${e.meaning}${e.example ? ` (e.g. ${e.example})` : ''}`)
      .join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'vocabulary-list.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [settings.entries])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your vocabulary list is stored only in this browser tab. Nothing is sent anywhere." />

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="word">Word</Label>
              <Input
                id="word"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder="e.g. serendipity"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meaning">Meaning</Label>
              <Input
                id="meaning"
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                placeholder="e.g. a happy accident"
                className="min-h-11"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="example">Example sentence (optional)</Label>
            <Textarea
              id="example"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="e.g. Finding that café was pure serendipity."
              rows={2}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={addEntry} className="min-h-11 flex-1">
              <Plus className="mr-2 h-4 w-4" /> Add Word
            </Button>
            <Button variant="outline" onClick={downloadList} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download List
            </Button>
          </div>
        </CardContent>
      </Card>

      {settings.entries.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">Your words ({settings.entries.length})</h2>
          </div>
          {settings.entries.map((entry, index) => (
            <Card key={index}>
              <CardContent className="flex items-start gap-3 pt-4">
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{entry.word}</span>
                    <Badge variant="secondary" className="text-xs">{entry.meaning}</Badge>
                  </div>
                  {entry.example && <p className="text-sm text-muted-foreground">"{entry.example}"</p>}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeEntry(index)}
                  aria-label={`Remove ${entry.word}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {settings.entries.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">No words yet. Add your first one above.</p>
      )}
    </div>
  )
}
