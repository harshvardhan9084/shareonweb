'use client'

// Genre Shelf Organizer — group books by genre and priority into a visual shelf
// arrangement. All logic runs in the browser; the list never leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Trash2, Download } from 'lucide-react'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { safeFilename } from '@/lib/download'

const GENRES = ['Fiction', 'Non-fiction', 'Sci-Fi', 'Mystery', 'Fantasy', 'Romance', 'Biography', 'History', 'Poetry', 'Other']

const DEFAULTS = { sortBy: 'genre' as 'genre' | 'author' }

interface BookRow {
  id: number
  title: string
  genre: string
  priority: number
}

let nextId = 1

export function GenreShelfOrganizerTool() {
  const [books, setBooks] = useState<BookRow[]>([])
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState(GENRES[0])
  const [priority, setPriority] = useState('3')
  const [settings, set] = useToolSettings('genre-shelf-organizer', DEFAULTS)

  const addBook = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Enter a book title first.')
      return
    }
    const p = Math.min(5, Math.max(1, parseInt(priority, 10) || 3))
    setBooks((prev) => [...prev, { id: nextId++, title: trimmed, genre, priority: p }])
    setTitle('')
  }, [title, genre, priority])

  const removeBook = useCallback((id: number) => {
    setBooks((prev) => prev.filter((b) => b.id !== id))
  }, [])

  const sortedBooks = useMemo(() => {
    const arr = [...books]
    if (settings.sortBy === 'author') {
      arr.sort((a, b) => a.title.localeCompare(b.title))
    } else {
      arr.sort((a, b) => {
        const g = a.genre.localeCompare(b.genre)
        if (g !== 0) return g
        if (a.priority !== b.priority) return a.priority - b.priority
        return a.title.localeCompare(b.title)
      })
    }
    return arr
  }, [books, settings.sortBy])

  const grouped = useMemo(() => {
    const map = new Map<string, BookRow[]>()
    for (const b of sortedBooks) {
      const list = map.get(b.genre) || []
      list.push(b)
      map.set(b.genre, list)
    }
    return [...map.entries()]
  }, [sortedBooks])

  const exportCSV = useCallback(() => {
    if (books.length === 0) {
      toast.error('Add at least one book first.')
      return
    }
    const escape = (s: string) => `"${s.replace(/"/g, '""')}"`
    const header = 'Title,Genre,Priority,Shelf Position\n'
    const rows = sortedBooks.map((b, i) => `${escape(b.title)},${escape(b.genre)},${b.priority},${i + 1}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('genre-shelf-organizer.csv', 'shelf.csv'))
  }, [books, sortedBooks])

  const clearAll = useCallback(() => {
    setBooks([])
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your book list is processed right here in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="book-title">Book title</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <Input
            id="book-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addBook() }}
            placeholder="e.g. Dune"
            className="min-h-11 flex-1"
          />
          <div className="flex gap-2">
            <div className="flex-1 space-y-2">
              <Label htmlFor="book-genre">Genre</Label>
              <Select value={genre} onValueChange={setGenre}>
                <SelectTrigger id="book-genre" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENRES.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="book-priority">Priority (1–5)</Label>
              <Input
                id="book-priority"
                type="number"
                min={1}
                max={5}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="min-h-11 w-full"
              />
            </div>
          </div>
          <Button onClick={addBook} className="min-h-11 sm:min-w-28">Add book</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="space-y-2">
          <Label htmlFor="sort-by">Sort by</Label>
          <Select value={settings.sortBy} onValueChange={(v) => set({ sortBy: v as 'genre' | 'author' })}>
            <SelectTrigger id="sort-by" className="min-h-11 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="genre">Genre</SelectItem>
              <SelectItem value="author">Author (title)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={exportCSV} className="min-h-11">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <TwoStepClear
            question="Clear all books?"
            onErase={clearAll}
            trigger={<Button variant="ghost" className="min-h-11">Clear all</Button>}
          />
        </div>
      </div>

      {books.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Add your first book above to see your optimized shelf arrangement.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([g, list]) => (
            <div key={g} className="space-y-2">
              <h3 className="text-sm font-semibold">{g}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {list.map((b, idx) => (
                  <div key={b.id} className="group relative rounded-md border p-3">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs text-muted-foreground">#{idx + 1}</span>
                      <button
                        onClick={() => removeBook(b.id)}
                        className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus:opacity-100 group-hover:opacity-100"
                        aria-label={`Remove ${b.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="truncate text-sm font-medium">{b.title}</p>
                    <p className="text-xs text-muted-foreground">Priority {b.priority}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}