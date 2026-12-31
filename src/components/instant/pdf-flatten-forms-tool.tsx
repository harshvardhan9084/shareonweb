'use client'

// Flatten PDF Forms — removes interactive AcroForm fields from a PDF by
// drawing filled values as static graphics. Works fully in the browser
// using pdf-lib, so the file never leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DownloadAllButton, DropZone, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {}

export function PdfFlattenFormsTool() {
  const [file, setFile] = useState<File | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings] = useToolSettings('pdf-flatten-forms', DEFAULTS)

  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    setFile(files[0] ?? null)
    setBlob(null)
  })

  const flatten = useCallback(async () => {
    if (!file) {
      toast.error('Please choose a PDF file first.')
      return
    }
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { updateMetadata: false })
      const form = pdf.getForm()
      const fields = form.getFields()
      if (fields.length === 0) {
        toast('No form fields found in this PDF. Nothing to flatten.')
        setBlob(null)
        return
      }
      form.flatten()
      const outBytes = await pdf.save()
      setBlob(new Blob([outBytes as BlobPart], { type: 'application/pdf' }))
      toast.success(`Flattened ${fields.length} field${fields.length > 1 ? 's' : ''}.`)
    } catch {
      toast.error('Could not read this PDF. It may be corrupted or protected.')
    } finally {
      setBusy(false)
    }
  }, [file])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using pdf-lib. Your PDF never leaves your device." />
      <DropZone
        onFiles={(files) => {
          setFile(files[0] ?? null)
          setBlob(null)
        }}
        title="Drop a PDF with form fields"
        hint="AcroForm text, checkboxes, and radio buttons will become static."
        accept="application/pdf"
        multiple={false}
      />
      {file && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="truncate">{file.name}</span>
          <span>({formatBytes(file.size)})</span>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} variant="outline" className="min-h-11">Choose PDF</Button>
        <Button onClick={flatten} disabled={busy || !file} className="min-h-11">
          {busy ? 'Flattening…' : 'Flatten'}
        </Button>
      </div>
      {blob && (
        <DownloadAllButton
          files={[{ name: file ? file.name.replace(/\.pdf$/i, '') + '-flattened.pdf' : 'flattened.pdf', blob }]}
          archiveName="flattened-pdf.zip"
        />
      )}
      {input}
    </div>
  )
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
