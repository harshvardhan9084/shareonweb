'use client'

// Reading List — track books to read with priority and finished marks.
// All data is stored locally in this browser via localStorage; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Book = {
  id: string
  title: string
  author: string
  priority: 'low' | 'medium' | 'high'
  finished: boolean
}

type Filter = 'all' | 'toread' | 'finished'

export function ReadingListTool() {
  const settings = useToolSettings('sow-reading-list-settings-v1', {
    books: [] as Book[],
  })

  const [books, setBooks] = useState<Book[]>(settings.books)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [priority, setPriority] = useState<Book['priority']>('medium')
  const [filter, setFilter] = useState<Filter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAuthor, setEditAuthor] = useState('')

  const persist = useCallback(
    (next: Book[]) => {
      setBooks(next)
      settings.set({ books: next })
    },
    [settings],
  )

  const addBook = useCallback(() => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error('Please enter a book title.')
      return
    }
    if (trimmedTitle.length > 100) {
      toast.error('Title must be under 100 characters.')
      return
    }
    const book: Book = {
      id: crypto.randomUUID(),
      title: trimmedTitle,
      author: author.trim().slice(0, 100),
      priority,
      finished: false,
    }
    persist([book, ...books])
    setTitle('')
    setAuthor('')
    setPriority('medium')
    toast.success(`Added "${trimmedTitle}" to your list.`)
  }, [title, author, priority, books, persist])

  const toggleFinished = useCallback(
    (id: string) => {
      persist(books.map((b) => (b.id === id ? { ...b, finished: !b.finished } : b)))
    },
    [books, persist],
  )

  const deleteBook = useCallback(
    (id: string) => {
      persist(books.filter((b) => b.id !== id))
      toast.success('Book removed from your list.')
    },
    [books, persist],
  )

  const startEdit = useCallback(
    (book: Book) => {
      setEditingId(book.id)
      setEditTitle(book.title)
      setEditAuthor(book.author)
    },
    [],
  )

  const saveEdit = useCallback(() => {
    const trimmedTitle = editTitle.trim()
    if (!trimmedTitle) {
      toast.error('Title cannot be empty.')
      return
    }
    if (trimmedTitle.length > 100) {
      toast.error('Title must be under 100 characters.')
      return
    }
    persist(
      books.map((b) =>
        b.id === editingId ? { ...b, title: trimmedTitle, author: editAuthor.trim().slice(0, 100) } : b,
      ),
    )
    setEditingId(null)
    toast.success('Book updated.')
  }, [books, editingId, editTitle, editAuthor, persist])

  const filteredBooks = books.filter((b) => {
    if (filter === 'toread') return !b.finished
    if (filter === 'finished') return b.finished
    return true
  })

  const priorityColor = (p: Book['priority']) => {
    if (p === 'high') return 'bg-red-100 text-red-800'
    if (p === 'medium') return 'bg-yellow-100 text-yellow-800'
    return 'bg-green-100 text-green-800'
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your list is saved only in this browser and never leaves your device." />

      <div className="grid gap-3">
        <div className="space-y-2">
          <Label htmlFor="book-title">Title</Label>
          <Input
            id="book-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. The Great Gatsby"
            className="min-h-11"
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-author">Author (optional)</Label>
          <Input
            id="book-author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="e.g. F. Scott Fitzgerald"
            className="min-h-11"
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-priority">Priority</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as Book['priority'])}>
            <SelectTrigger id="book-priority" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={addBook} className="min-h-11 w-full">
          <Plus className="mr-2 h-4 w-4" /> Add Book
        </Button>
      </div>

      <div className="flex gap-2">
        {(['all', 'toread', 'finished'] as Filter[]).map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            size="sm"
            className="min-h-11 flex-1"
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : f === 'toread' ? 'To Read' : 'Finished'}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        {filteredBooks.length === 0 && (
          <p className="text-sm text-muted-foreground">No books here yet. Add one above.</p>
        )}
        {filteredBooks.map((book) => (
          <Card key={book.id} className="p-3">
            {editingId === book.id ? (
              <div className="space-y-2">
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="min-h-11"
                  aria-label="Edit title"
                  maxLength={100}
                />
                <Input
                  value={editAuthor}
                  onChange={(e) => setEditAuthor(e.target.value)}
                  className="min-h-11"
                  aria-label="Edit author"
                  maxLength={100}
                />
                <div className="flex gap-2">
                  <Button onClick={saveEdit} className="min-h-11 flex-1">
                    Save
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setEditingId(null)}
                    className="min-h-11 flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => toggleFinished(book.id)}
                  aria-label={book.finished ? 'Mark as unread' : 'Mark as finished'}
                >
                  <Check className={`h-4 w-4 ${book.finished ? 'opacity-100' : 'opacity-30'}`} />
                </Button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${book.finished ? 'text-muted-foreground line-through' : ''}`}>
                    {book.title}
                  </p>
                  {book.author && <p className="truncate text-sm text-muted-foreground">{book.author}</p>}
                </div>
                <Badge className={`shrink-0 ${priorityColor(book.priority)}`}>
                  {book.priority}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => startEdit(book)}
                  aria-label="Edit book"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => deleteBook(book.id)}
                  aria-label="Delete book"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
