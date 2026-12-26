'use client'

// PDF Metadata Editor — edit the title, author, and subject of a PDF file
// entirely in this tab using pdf-lib. No uploads, no servers.

import { useCallback, useState } from 'react'
import { Download, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, downloadBlob, safeFilename, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfMetadataEditTool() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [subject, setSubject] = useState('')
  const settings = useToolSettings('sow-pdf-metadata-edit-settings-v1', {
    keepOriginalName: true,
  })

  const handleFile = useCallback((f: File) => {
    setFile(f)
    setTitle('')
    setAuthor('')
    setSubject('')
  }, [])

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Choose a PDF file first.')
      return
    }
    if (!title && !author && !subject) {
      toast.error('Fill in at least one field to change.')
      return
    }
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      if (title) pdf.setTitle(title)
      if (author) pdf.setAuthor(author)
      if (subject) pdf.setSubject(subject)
      const out = await pdf.save()
      const base = settings.keepOriginalName
        ? safeFilename(file.name.replace(/\.pdf$/i, ''))
        : 'edited'
      const name = `${base}-metadata-edited.pdf`
      downloadBlob(new Blob([out], { type: 'application/pdf' }), name)
      toast.success('Metadata updated — new PDF downloaded.')
    } catch {
      toast.error('Could not read that PDF. Is it a valid PDF?')
    } finally {
      setBusy(false)
    }
  }, [file, title, author, subject, settings.keepOriginalName])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves this device." />
      <DropZone
        accept="application/pdf"
        onFile={handleFile}
        label={file ? file.name : 'Drop a PDF here or click to browse'}
        hint="Only PDF files are supported"
      />
      {file && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="h-4 w-4" />
            <span className="truncate">{file.name}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="meta-title">Title</Label>
              <Input
                id="meta-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="New title"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-author">Author</Label>
              <Input
                id="meta-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="New author"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="meta-subject">Subject</Label>
              <Input
                id="meta-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="New subject"
                className="min-h-11"
              />
            </div>
          </div>
          <Button
            onClick={run}
            disabled={busy}
            className="min-h-11 w-full sm:w-auto"
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {busy ? 'Editing…' : 'Download updated PDF'}
          </Button>
        </div>
      )}
    </div>
  )
}
