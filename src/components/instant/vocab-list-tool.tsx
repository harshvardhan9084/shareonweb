'use client'

// Vocabulary List — a personal study tracker for words, meanings, and example
// sentences. All data lives in this browser's local storage; nothing is sent
// anywhere, so the tool is fully private and offline-friendly.

import { useCallback, useState } from 'react'
import { BookOpen, Copy, Download, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Entry = { id: number; word: string; meaning: string; example: string }

export function VocabListTool() {
  const [settings, setSettings] = useToolSettings('vocab-list', { entries: [] as Entry[] })
  const entries: Entry[] = settings.entries
  const [word, setWord] = useState('')
  const [meaning, setMeaning] = useState('')
  const [example, setExample] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editWord, setEditWord] = useState('')
  const [editMeaning, setEditMeaning] = useState('')
  const [editExample, setEditExample] = useState('')

  const persist = useCallback((next: Entry[]) => {
    setSettings({ entries: next })
  }, [settings])

  const addEntry = useCallback(() => {
    const trimmedWord = word.trim()
    const trimmedMeaning = meaning.trim()
    if (!trimmedWord || !trimmedMeaning) {
      toast.error('Enter at least a word and its meaning.')
      return
    }
    const next = [...entries, { id: Date.now(), word: trimmedWord, meaning: trimmedMeaning, example: example.trim() }]
    persist(next)
    setWord('')
    setMeaning('')
    setExample('')
    toast.success('Word added.')
  }, [word, meaning, example, entries, persist])

  const startEdit = useCallback((entry: Entry) => {
    setEditingId(entry.id)
    setEditWord(entry.word)
    setEditMeaning(entry.meaning)
    setEditExample(entry.example)
  }, [])

  const saveEdit = useCallback(() => {
    const trimmedWord = editWord.trim()
    const trimmedMeaning = editMeaning.trim()
    if (!trimmedWord || !trimmedMeaning) {
      toast.error('Word and meaning cannot be empty.')
      return
    }
    persist(entries.map((e) => e.id === editingId ? { ...e, word: trimmedWord, meaning: trimmedMeaning, example: editExample.trim() } : e))
    setEditingId(null)
    toast.success('Entry updated.')
  }, [editWord, editMeaning, editExample, editingId, entries, persist])

  const deleteEntry = useCallback((id: number) => {
    persist(entries.filter((e) => e.id !== id))
    if (editingId === id) setEditingId(null)
    toast.success('Entry removed.')
  }, [entries, editingId, persist])

  const exportJson = useCallback(() => {
    if (!entries.length) {
      toast.error('Your list is empty — add some words first.')
      return
    }
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('vocabulary-list.json'))
  }, [entries])

  const copyAll = useCallback(() => {
    if (!entries.length) {
      toast.error('Your list is empty — add some words first.')
      return
    }
    const text = entries.map((e) => `${e.word} — ${e.meaning}${e.example ? ` (e.g. ${e.example})` : ''}`).join('\n')
    copyWithFeedback(text)
  }, [entries])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your list is stored only in this browser. Nothing ever leaves your device." />

      <section aria-labelledby="add-heading" className="space-y-3">
        <h2 id="add-heading" className="text-sm font-semibold">Add a word</h2>
        <div className="space-y-2">
          <Label htmlFor="vocab-word">Word</Label>
          <Input id="vocab-word" value={word} onChange={(e) => setWord(e.target.value)} placeholder="e.g. serendipity" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vocab-meaning">Meaning</Label>
          <Input id="vocab-meaning" value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="e.g. finding something good by chance" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vocab-example">Example sentence (optional)</Label>
          <Textarea id="vocab-example" value={example} onChange={(e) => setExample(e.target.value)} placeholder="e.g. Meeting you was pure serendipity." className="min-h-11" />
        </div>
        <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add word
        </Button>
      </section>

      <section aria-labelledby="list-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="list-heading" className="text-sm font-semibold">Your list ({entries.length})</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>
              <Copy className="mr-2 h-4 w-4" /> Copy all
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportJson}>
              <Download className="mr-2 h-4 w-4" /> Download JSON
            </Button>
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-md border bg-muted/50 p-4 text-sm text-muted-foreground">
            No words yet. Add your first one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {entries.map((entry) => (
              <li key={entry.id} className="rounded-md border p-4 space-y-2">
                {editingId === entry.id ? (
                  <div className="space-y-2">
                    <Input value={editWord} onChange={(e) => setEditWord(e.target.value)} aria-label="Edit word" className="min-h-11" />
                    <Input value={editMeaning} onChange={(e) => setEditMeaning(e.target.value)} aria-label="Edit meaning" className="min-h-11" />
                    <Textarea value={editExample} onChange={(e) => setEditExample(e.target.value)} aria-label="Edit example sentence" className="min-h-11" />
                    <div className="flex gap-2">
                      <Button size="sm" className="min-h-11" onClick={saveEdit}>Save</Button>
                      <Button size="sm" variant="outline" className="min-h-11" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-medium">{entry.word}</h3>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => startEdit(entry)} aria-label={`Edit ${entry.word}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => deleteEntry(entry.id)} aria-label={`Delete ${entry.word}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{entry.meaning}</p>
                    {entry.example && <p className="text-sm italic">“{entry.example}”</p>}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="flex items-center gap-2 text-xs text-muted-foreground">
        <BookOpen className="h-4 w-4" /> Auto-saved in this browser.
      </footer>
    </div>
  )
}
