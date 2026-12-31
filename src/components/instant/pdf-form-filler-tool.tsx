'use client'

// PDF Form Filler — reads AcroForm fields from a PDF, lets the user fill
// them, and writes the values back into the PDF. All processing happens
// locally with pdf-lib in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { flatten: false }

interface FormField {
  name: string
  type: 'text' | 'dropdown' | 'checkbox' | 'radio'
  options?: string[]
}

export function PdfFormFillerTool() {
  const [fields, setFields] = useState<FormField[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready'>('idle')
  const [settings, set] = useToolSettings('pdf-form-filler', DEFAULTS)

  const loadPdf = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      setStatus('loading')
      const bytes = new Uint8Array(await file.arrayBuffer())
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const form = doc.getForm()
      const allFields = form.getFields()
      const parsed: FormField[] = allFields.map((f) => {
        const name = f.getName()
        const type = f.constructor.name.toLowerCase()
        let fieldType: FormField['type'] = 'text'
        let options: string[] | undefined
        if (type.includes('dropdown')) {
          fieldType = 'dropdown'
          options = (f as any).getOptions().map((o: { toString(): string }) => o.toString())
        } else if (type.includes('checkbox')) {
          fieldType = 'checkbox'
        } else if (type.includes('radio')) {
          fieldType = 'radio'
          options = (f as any).getOptions().map((o: { toString(): string }) => o.toString())
        }
        return { name, type: fieldType, options }
      })
      setFields(parsed)
      setValues({})
      setPdfBytes(bytes)
      setFileName(file.name)
      setFileSize(file.size)
      setStatus('ready')
      if (parsed.length === 0) {
        toast.info('No interactive form fields found in this PDF.')
      }
    } catch {
      setStatus('idle')
      toast.error('Could not read this PDF. It may be corrupted or password-protected.')
    }
  }, [])

  const setValue = useCallback((name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }))
  }, [])

  const download = useCallback(async () => {
    if (!pdfBytes || fields.length === 0) return
    try {
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true })
      const form = doc.getForm()
      for (const field of fields) {
        const value = values[field.name]
        if (value === undefined || value === '') continue
        const f = form.getField(field.name)
        try {
          if (field.type === 'text') {
            (f as any).setText(value)
          } else if (field.type === 'dropdown') {
            (f as any).select(value)
          } else if (field.type === 'checkbox') {
            if (value === 'true') {
              (f as any).check()
            } else {
              (f as any).uncheck()
            }
          } else if (field.type === 'radio') {
            (f as any).select(value)
          }
        } catch {
          if (field.type === 'radio') {
            toast.error(`Invalid option for radio group "${field.name}".`)
          }
        }
      }
      if (settings.flatten) {
        form.flatten()
      }
      const out = await doc.save()
      const base = fileName.replace(/\.pdf$/i, '') || 'filled-form'
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-filled.pdf`)
    } catch {
      toast.error('Failed to fill the PDF. Check that all radio groups have valid selections.')
    }
  }, [pdfBytes, fields, values, settings.flatten, fileName])

  const filledCount = useMemo(
    () => fields.filter((f) => values[f.name] !== undefined && values[f.name] !== '').length,
    [fields, values]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab using pdf-lib. Nothing is uploaded." />
      {status === 'idle' && (
        <DropZone
          onFiles={loadPdf}
          title="Drop a PDF with form fields"
          hint="AcroForm fields will be detected automatically"
          accept="application/pdf"
          multiple={false}
        />
      )}
      {status === 'loading' && (
        <div className="py-8 text-center text-sm text-muted-foreground">Reading form fields…</div>
      )}
      {status === 'ready' && (
        <>
          <div className="flex items-center justify-between rounded-md border p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(fileSize)} · {fields.length} fields</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => {
                setStatus('idle')
                setFields([])
                setPdfBytes(null)
              }}
            >
              New PDF
            </Button>
          </div>
          {fields.length === 0 ? (
            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              This PDF has no interactive form fields. Try a different file.
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field) => (
                <div key={field.name} className="space-y-1.5">
                  <Label htmlFor={`field-${field.name}`} className="text-sm">
                    {field.name}
                  </Label>
                  {field.type === 'text' && (
                    <Input
                      id={`field-${field.name}`}
                      value={values[field.name] ?? ''}
                      onChange={(e) => setValue(field.name, e.target.value)}
                      className="min-h-11"
                    />
                  )}
                  {field.type === 'dropdown' && (
                    <Select
                      value={values[field.name] ?? ''}
                      onValueChange={(v) => setValue(field.name, v)}
                    >
                      <SelectTrigger id={`field-${field.name}`} className="min-h-11">
                        <SelectValue placeholder="Choose an option" />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options?.map((opt) => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {field.type === 'checkbox' && (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`field-${field.name}`}
                        checked={values[field.name] === 'true'}
                        onCheckedChange={(checked) => setValue(field.name, checked ? 'true' : 'false')}
                      />
                      <Label htmlFor={`field-${field.name}`} className="text-sm font-normal">Checked</Label>
                    </div>
                  )}
                  {field.type === 'radio' && (
                    <Select
                      value={values[field.name] ?? ''}
                      onValueChange={(v) => setValue(field.name, v)}
                    >
                      <SelectTrigger id={`field-${field.name}`} className="min-h-11">
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options?.map((opt) => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              ))}
            </div>
          )}
          {fields.length > 0 && (
            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  id="flatten"
                  checked={settings.flatten}
                  onCheckedChange={(v) => set({ flatten: v })}
                />
                <Label htmlFor="flatten" className="text-sm">Flatten form fields</Label>
              </div>
              <Button onClick={download} disabled={filledCount === 0} className="min-h-11 w-full sm:w-auto">
                Download Filled PDF ({filledCount}/{fields.length})
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}