'use client'

// Reading List — track books to read with priority and finished marks.
// Everything stays in the browser: the list is saved to local storage.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Book {
  id: string
  title: string
  author: string
  priority: 'High' | 'Medium' | 'Low'
  finished: boolean
}

const DEFAULTS = { books: [] as Book[], filter: 'All' as 'All' | 'Finished' | 'Unfinished', priorityFilter: 'All' as 'All' | 'High' | 'Medium' | 'Low' }

const priorityColors: Record<Book['priority'], string> = {
  High: 'bg-red-100 text-red-700',
  Medium: 'bg-amber-100 text-amber-700',
  Low: 'bg-green-100 text-green-700',
}

export function ReadingListTool() {
  const [settings, set] = useToolSettings('reading-list', DEFAULTS)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [priority, setPriority] = useState<Book['priority']>('Medium')

  const addBook = useCallback(() => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error('Enter a book title first.')
      return
    }
    const book: Book = {
      id: crypto.randomUUID(),
      title: trimmedTitle,
      author: author.trim(),
      priority,
      finished: false,
    }
    set({ books: [...settings.books, book] })
    setTitle('')
    setAuthor('')
    setPriority('Medium')
    toast.success('Book added to your list.')
  }, [title, author, priority, settings.books, set])

  const toggleFinished = useCallback((id: string) => {
    set({ books: settings.books.map((b) => (b.id === id ? { ...b, finished: !b.finished } : b)) })
  }, [settings.books, set])

  const removeBook = useCallback((id: string) => {
    set({ books: settings.books.filter((b) => b.id !== id) })
    toast.success('Book removed.')
  }, [settings.books, set])

  const visibleBooks = useMemo(() => {
    return settings.books.filter((b) => {
      const statusMatch = settings.filter === 'All' || (settings.filter === 'Finished' ? b.finished : !b.finished)
      const priorityMatch = settings.priorityFilter === 'All' || b.priority === settings.priorityFilter
      return statusMatch && priorityMatch
    })
  }, [settings.books, settings.filter, settings.priorityFilter])

  const downloadList = useCallback(() => {
    const lines = visibleBooks.map((b, i) => `${i + 1}. ${b.title}${b.author ? ' — ' + b.author : ''} [${b.priority}] ${b.finished ? '✓ Finished' : '—'}`)
    const text = lines.join('\n') || 'Your reading list is empty.'
    const blob = new Blob([text], { type: 'text/plain' })
    return [{ name: 'reading-list.txt', blob }]
  }, [visibleBooks])

  const copyList = useCallback(() => {
    const lines = visibleBooks.map((b, i) => `${i + 1}. ${b.title}${b.author ? ' — ' + b.author : ''} [${b.priority}] ${b.finished ? '✓ Finished' : '—'}`)
    const text = lines.join('\n') || 'Your reading list is empty.'
    copyWithFeedback(text)
  }, [visibleBooks])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your list is saved in this browser's local storage. Nothing is sent to any server." />

      <div className="rounded-lg border bg-card p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="book-title">Book title</Label>
            <Input id="book-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The Name of the Wind" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="book-author">Author (optional)</Label>
            <Input id="book-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="e.g. Patrick Rothfuss" className="min-h-11" />
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2 sm:w-40">
            <Label htmlFor="book-priority">Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as Book['priority'])}>
              <SelectTrigger id="book-priority" className="min-h-11">
                <span>{priority}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={addBook} className="min-h-11 w-full sm:w-auto">Add Book</Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Select value={settings.filter} onValueChange={(v) => set({ filter: v as typeof DEFAULTS.filter })}>
            <SelectTrigger className="min-h-11 w-36" aria-label="Filter by status">
              <span>{settings.filter}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All</SelectItem>
              <SelectItem value="Finished">Finished</SelectItem>
              <SelectItem value="Unfinished">Unfinished</SelectItem>
            </SelectContent>
          </Select>
          <Select value={settings.priorityFilter} onValueChange={(v) => set({ priorityFilter: v as typeof DEFAULTS.priorityFilter })}>
            <SelectTrigger className="min-h-11 w-36" aria-label="Filter by priority">
              <span>{settings.priorityFilter}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All</SelectItem>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={copyList}>Copy List</Button>
          <DownloadAllButton files={downloadList()} archiveName="reading-list.txt" />
          <TwoStepClear onErase={() => set({ books: [] })} question="Clear all books from your list?" />
        </div>
      </div>

      <Separator />

      {visibleBooks.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground py-8">No books match your current filters. Add a book to get started.</p>
      ) : (
        <ul className="space-y-2">
          {visibleBooks.map((book) => (
            <li key={book.id} className="flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Checkbox checked={book.finished} onCheckedChange={() => toggleFinished(book.id)} aria-label={`Mark ${book.title} as ${book.finished ? 'unfinished' : 'finished'}`} className="mt-1 h-5 w-5" />
                <div>
                  <p className={`text-sm font-medium ${book.finished ? 'line-through text-muted-foreground' : ''}`}>{book.title}</p>
                  {book.author && <p className="text-xs text-muted-foreground">{book.author}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 pl-8 sm:pl-0">
                <Badge className={priorityColors[book.priority]}>{book.priority}</Badge>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeBook(book.id)}>Remove</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}