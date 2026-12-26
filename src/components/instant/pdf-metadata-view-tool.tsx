'use client'

// PDF Metadata View — reads title, author, producer, and creation details
// from a PDF using the browser's built-in PDF engine. All parsing happens
// locally in this tab; the file never leaves your device.

import { useCallback, useState } from 'react'
import { Copy, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { copyWithFeedback, DropZone, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface PdfMeta {
  title: string
  author: string
  producer: string
  creator: string
  createdAt: string
  modifiedAt: string
  version: string
  pages: string
}

const EMPTY_META: PdfMeta = {
  title: '—',
  author: '—',
  producer: '—',
  creator: '—',
  createdAt: '—',
  modifiedAt: '—',
  version: '—',
  pages: '—',
}

const META_FIELDS: { key: keyof PdfMeta; label: string }[] = [
  { key: 'title', label: 'Title' },
  { key: 'author', label: 'Author' },
  { key: 'producer', label: 'Producer' },
  { key: 'creator', label: 'Creator' },
  { key: 'createdAt', label: 'Created' },
  { key: 'modifiedAt', label: 'Modified' },
  { key: 'version', label: 'PDF version' },
  { key: 'pages', label: 'Pages' },
]

function formatDate(value: unknown): string {
  if (!value) return '—'
  const str = String(value).trim()
  if (!str) return '—'
  const m = str.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?/)
  if (!m) return str.replace(/^D:/, '')
  const [, y, mo, d, h = '00', mi = '00', s = '00'] = m
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s))
  return isNaN(date.getTime()) ? str : date.toLocaleString()
}

export function PdfMetadataViewTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState<PdfMeta>(EMPTY_META)
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useToolSettings('pdf-metadata-view', { autoRun: true })

  const parsePdf = useCallback(async (pdfFile: File) => {
    setLoading(true)
    setMeta(EMPTY_META)
    try {
      const buf = await pdfFile.arrayBuffer()
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise
      const info = pdf.getMetadata ? await pdf.getMetadata() : { info: {} }
      const raw = info.info || {}
      const next: PdfMeta = {
        title: String(raw.Title || '—'),
        author: String(raw.Author || '—'),
        producer: String(raw.Producer || '—'),
        creator: String(raw.Creator || '—'),
        createdAt: formatDate(raw.CreationDate),
        modifiedAt: formatDate(raw.ModDate),
        version: String(pdf.version || '—'),
        pages: String(pdf.numPages || '—'),
      }
      setMeta(next)
    } catch {
      toast.error('Could not read this PDF. Is it a valid file?')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleFile = useCallback(
    (f: File) => {
      setFile(f)
      if (settings.autoRun) void parsePdf(f)
    },
    [settings.autoRun, parsePdf],
  )

  const [pick] = useFilePick(handleFile)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="PDF parsing runs entirely in this tab — nothing is uploaded." />
      <DropZone onFile={handleFile} title="Drop a PDF here" subtitle="or click to browse" className="min-h-11" />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={pick} className="min-h-11">
          <FileText className="mr-2 h-4 w-4" /> Choose PDF
        </Button>
        {file && (
          <span className="text-sm text-muted-foreground">{file.name}</span>
        )}
      </div>
      {loading && <p className="text-sm text-muted-foreground">Reading metadata…</p>}
      {!loading && file && (
        <Card className="p-4">
          <div className="space-y-3">
            {META_FIELDS.map(({ key, label }) => (
              <div key={key} className="flex items-start justify-between gap-3">
                <span className="text-sm font-medium text-muted-foreground">{label}</span>
                <span className="flex items-center gap-2 text-sm break-all">
                  {meta[key]}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 h-auto px-2"
                    onClick={() => copyWithFeedback(meta[key])}
                    aria-label={`Copy ${label}`}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
