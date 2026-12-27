'use client'

// PDF Metadata Editor — Edit the title, author, and subject fields of a PDF,
// entirely on-device using pdf-lib. No file ever leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {}

export function PdfMetadataEditTool() {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [subject, setSubject] = useState('')
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [outputName, setOutputName] = useState('')
  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setOutputBlob(null)
    f.arrayBuffer().then((buf) => {
      PDFDocument.load(buf, { ignoreEncryption: true }).then((doc) => {
        setTitle(doc.getTitle() ?? '')
        setAuthor(doc.getAuthor() ?? '')
        setSubject(doc.getSubject() ?? '')
      }).catch(() => {
        setTitle('')
        setAuthor('')
        setSubject('')
      })
    }).catch(() => {
      toast.error('Could not read the selected PDF.')
    })
  })
  const [settings, set] = useToolSettings('pdf-metadata-edit', DEFAULTS)

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Pick a PDF file first.')
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
      doc.setTitle(title)
      doc.setAuthor(author)
      doc.setSubject(subject)
      const pdfBytes = await doc.save()
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' })
      setOutputBlob(blob)
      const baseName = file.name.replace(/\.pdf$/i, '') || 'document'
      setOutputName(baseName + '-metadata.pdf')
      toast.success('Metadata updated.')
    } catch {
      toast.error('Could not process this PDF.')
    }
  }, [file, title, author, subject])

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        Edit the title, author, and subject of a PDF. Everything stays on this device.
      </div>
      {input}
      <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">
        {file ? 'Choose another PDF' : 'Select PDF'}
      </Button>
      {file && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-3 text-sm break-all">
            {file.name} · {formatBytes(file.size)}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-title">Title</Label>
            <Input id="pdf-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Document title" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-author">Author</Label>
            <Input id="pdf-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author name" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-subject">Subject</Label>
            <Input id="pdf-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject or description" className="min-h-11" />
          </div>
          <Button onClick={run} className="min-h-11 w-full sm:w-auto">
            Update metadata
          </Button>
          {outputBlob && (
            <DownloadAllButton
              files={[{ name: outputName, blob: outputBlob }]}
              archiveName="pdf-metadata.zip"
            />
          )}
        </div>
      )}
    </div>
  )
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
