'use client'

// PDF Metadata View — reads the metadata dictionary of a PDF file entirely on
// this device using pdf-lib's parsing. The file is opened as bytes in the
// browser and never leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { PDFDocument } from 'pdf-lib'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileSearch, Copy, Download, Check } from 'lucide-react'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function PdfMetadataViewTool() {
  const [settings, set] = useToolSettings('pdf-metadata-view', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [metadata, setMetadata] = useState<Record<string, string> | null>(null)
  const [copiedField, setCopiedField] = useState('')

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }

    try {
      const bytes = await file.arrayBuffer()
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const result: Record<string, string> = {}
      const title = doc.getTitle()
      const author = doc.getAuthor()
      const subject = doc.getSubject()
      const keywords = doc.getKeywords()
      const creator = doc.getCreator()
      const producer = doc.getProducer()
      const created = doc.getCreationDate()
      const modified = doc.getModificationDate()

      if (title) result.Title = title
      if (author) result.Author = author
      if (subject) result.Subject = subject
      if (keywords) result.Keywords = keywords
      if (creator) result.Creator = creator
      if (producer) result.Producer = producer
      if (created) result['Created'] = created.toISOString()
      if (modified) result['Modified'] = modified.toISOString()

      if (Object.keys(result).length === 0) {
        toast.error('No metadata found in this PDF.')
        setMetadata(null)
        return
      }

      result['Source'] = file.name
      result['Size'] = formatBytes(file.size)

      setMetadata(result)
      setFileName(file.name)
      setFileSize(file.size)
      toast.success('Metadata extracted.')
    } catch {
      toast.error('Could not read this PDF. It may be corrupted or encrypted.')
      setMetadata(null)
    }
  }, [])

  const copyAll = useCallback(async () => {
    if (!metadata) return
    const text = Object.entries(metadata)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n')
    await copyWithFeedback(text)
    setCopiedField('all')
    setTimeout(() => setCopiedField(''), 2000)
  }, [metadata])

  const downloadReport = useCallback(() => {
    if (!metadata) return
    const text = Object.entries(metadata)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const base = fileName.replace(/\.pdf$/i, '') || 'pdf'
    downloadBlob(blob, `${base}-metadata.txt`)
  }, [metadata, fileName])

  const copyField = useCallback(async (key: string, value: string) => {
    await copyWithFeedback(value)
    setCopiedField(key)
    setTimeout(() => setCopiedField(''), 2000)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read only in this tab — nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a PDF here or click to browse"
        hint="The metadata is parsed on this device."
        accept=".pdf"
        multiple={false}
      />
      {metadata && (
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <FileSearch className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{fileName}</span>
            <Badge variant="secondary" className="ml-auto">{formatBytes(fileSize)}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(metadata).map(([key, value]) => (
              <div key={key} className="space-y-1">
                <Label className="text-xs text-muted-foreground">{key}</Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 break-all rounded-md border bg-background p-2 text-sm">{value}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    onClick={() => copyField(key, value)}
                    aria-label={`Copy ${key}`}
                  >
                    {copiedField === key ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button onClick={copyAll} className="min-h-11 flex-1">
                <Copy className="mr-2 h-4 w-4" /> Copy All
              </Button>
              <Button onClick={downloadReport} variant="outline" className="min-h-11 flex-1">
                <Download className="mr-2 h-4 w-4" /> Download Report
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}