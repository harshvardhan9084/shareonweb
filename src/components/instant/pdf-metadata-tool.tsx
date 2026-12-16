'use client'

// PDF Metadata — open a PDF's document-info dictionary the honest way: the
// eight standard fields are read with pdf-lib straight from the /Info dict
// (dates decoded from their raw PDF strings, keywords read whether the file
// stores a string or an array) and every field is editable. Save rewrites the
// dictionary in this tab: values go through pdf-lib's setters, BLANK fields
// are REMOVED from the dictionary (never written as empty strings), dates are
// stored as real PDF dates, and the saved bytes are re-read back in front of
// the user to prove what landed. Nothing is persisted anywhere — no
// localStorage key, no draft; reload resets the panel.

import { useState } from 'react'
import { Download, Eraser, Fingerprint, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { fileToPdfData, pdfToBlob } from '@/lib/pdf-loader'
import { cn } from '@/lib/utils'

interface MetadataFields {
  title: string
  author: string
  subject: string
  keywords: string
  creator: string
  producer: string
  created: string
  modified: string
}

type MetadataFieldKey = keyof MetadataFields

const EMPTY_FIELDS: MetadataFields = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
  created: '',
  modified: '',
}

/** Where each editable field sits in the /Info dictionary, by PDF name. */
const FIELD_KEYS: Record<MetadataFieldKey, string> = {
  title: 'Title',
  author: 'Author',
  subject: 'Subject',
  keywords: 'Keywords',
  creator: 'Creator',
  producer: 'Producer',
  created: 'CreationDate',
  modified: 'ModDate',
}

const TEXT_FIELDS: Array<{ key: 'title' | 'author' | 'subject' | 'creator' | 'producer'; label: string }> = [
  { key: 'title', label: 'Title' },
  { key: 'author', label: 'Author' },
  { key: 'subject', label: 'Subject' },
  { key: 'creator', label: 'Creator' },
  { key: 'producer', label: 'Producer' },
]

const DATE_FIELDS: Array<{ key: 'created' | 'modified'; label: string }> = [
  { key: 'created', label: 'Created' },
  { key: 'modified', label: 'Modified' },
]

// pdf-lib parses the whole document into this tab — the same 100 MB family
// cap the other PDF tools state, for the same reason.
const PDF_CAP_BYTES = 100 * 1024 ** 2

/** Local YYYY-MM-DD HH:mm — never toISOString(), which is UTC (the same
 *  doctrine instant-kit's localYMD teaches; this adds the clock). */
function localDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Parse a date the way the panel promises: a plain local date (YYYY-MM-DD),
 *  a local timestamp (YYYY-MM-DD HH:mm[:ss]), the file's own stored form
 *  (D:YYYYMMDDHHmmSS), or anything the browser's Date can read. Returns null
 *  when nothing parses — the caller names the failure and blocks the save. */
function parseLenientDate(raw: string): Date | null {
  const s = raw.trim()
  if (!s) return null
  // The form PDF files themselves store, accepted back as typed.
  const pdf = /^D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(s)
  if (pdf) {
    const [, y, mo, d, hh, mi, ss] = pdf
    const date = new Date(Number(y), mo ? Number(mo) - 1 : 0, d ? Number(d) : 1, hh ? Number(hh) : 0, mi ? Number(mi) : 0, ss ? Number(ss) : 0)
    return Number.isNaN(date.getTime()) ? null : date
  }
  // Plain local date, optionally with a local time.
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s)
  if (iso) {
    const [, y, mo, d, hh, mi] = iso
    const month = Number(mo)
    const day = Number(d)
    if (month < 1 || month > 12 || day < 1 || day > 31) return null
    if (hh && Number(hh) > 23) return null
    if (mi && Number(mi) > 59) return null
    const date = new Date(Number(y), month - 1, day, hh ? Number(hh) : 0, mi ? Number(mi) : 0)
    // new Date(2024, 1, 31) rolls into March — reject anything that moved.
    return date.getMonth() === month - 1 && date.getDate() === day ? date : null
  }
  // Lenient fallback: whatever the browser's own parser reads (ISO with a
  // timezone, "Jan 5, 2024", …). Garbage stays garbage (NaN → null).
  const fallback = new Date(s)
  return Number.isNaN(fallback.getTime()) ? null : fallback
}

export function PdfMetadataTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [fields, setFields] = useState<MetadataFields>(EMPTY_FIELDS)
  // The raw stored form of the two dates, shown beside their inputs.
  const [dateRaw, setDateRaw] = useState<{ created: string | null; modified: string | null }>({ created: null, modified: null })
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [proof, setProof] = useState('')

  const openPdf = async (f: File) => {
    setBusy(true)
    setLoadError('')
    setSaveError('')
    setProof('')
    try {
      const { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFString } = await import('pdf-lib')
      // updateMetadata:false matters twice over: pdf-lib's default load stamps
      // Producer/ModDate with its own values and fills missing Creator and
      // CreationDate — the panel must show what the FILE stores, not what the
      // loader just invented.
      const doc = await PDFDocument.load(await fileToPdfData(f), { updateMetadata: false })
      // doc.getTitle()/getKeywords() throw on files that store a field under
      // an unexpected type (keywords as a PDFArray is common), so the fields
      // are read straight from the /Info dict with explicit type checks.
      const infoRef = doc.context.trailerInfo.Info
      const rawInfo = infoRef ? doc.context.lookup(infoRef) : undefined
      const info = rawInfo instanceof PDFDict ? rawInfo : undefined
      const readText = (key: ReturnType<typeof PDFName.of>): string => {
        const v = info?.lookup(key)
        if (v instanceof PDFString || v instanceof PDFHexString) return v.decodeText()
        // Some producers store keywords as an array — join it readably.
        if (v instanceof PDFArray) {
          const parts: string[] = []
          for (let i = 0; i < v.size(); i++) {
            const e = v.lookup(i)
            if (e instanceof PDFString || e instanceof PDFHexString) parts.push(e.decodeText())
          }
          return parts.join(', ')
        }
        return ''
      }
      const readDate = (key: ReturnType<typeof PDFName.of>): { value: string; raw: string | null } => {
        const v = info?.lookup(key)
        if (v instanceof PDFString || v instanceof PDFHexString) {
          const raw = v.decodeText()
          try {
            return { value: localDateTime(v.decodeDate()), raw }
          } catch {
            // A malformed PDF date keeps its raw text — the panel shows what
            // is really stored and the user can fix it before saving.
            return { value: raw, raw }
          }
        }
        return { value: '', raw: null }
      }
      const created = readDate(PDFName.of('CreationDate'))
      const modified = readDate(PDFName.of('ModDate'))
      setFields({
        title: readText(PDFName.of('Title')),
        author: readText(PDFName.of('Author')),
        subject: readText(PDFName.of('Subject')),
        keywords: readText(PDFName.of('Keywords')),
        creator: readText(PDFName.of('Creator')),
        producer: readText(PDFName.of('Producer')),
        created: created.value,
        modified: modified.value,
      })
      setDateRaw({ created: created.raw, modified: modified.raw })
      setPageCount(doc.getPageCount())
      setFile(f)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (/encrypt/i.test(msg)) {
        setLoadError('This PDF is encrypted — this tool cannot rewrite encrypted files. Remove the password with your desktop PDF app, then drop it again.')
      } else {
        setLoadError(`This PDF could not be opened: ${msg}`)
      }
    } finally {
      setBusy(false)
    }
  }

  const onFiles = (files: File[]) => {
    const pdf = files.find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    if (!pdf) {
      setLoadError('That is not a PDF. Drop a .pdf file.')
      return
    }
    if (pdf.size > PDF_CAP_BYTES) {
      setLoadError(`That PDF is ${formatBytes(pdf.size)} — this page caps at 100 MB per PDF, because pdf-lib parses the whole document into this tab. Split the file first.`)
      return
    }
    void openPdf(pdf)
  }

  const reset = () => {
    setFile(null)
    setPageCount(0)
    setFields(EMPTY_FIELDS)
    setDateRaw({ created: null, modified: null })
    setLoadError('')
    setSaveError('')
    setProof('')
  }

  const setField = (key: MetadataFieldKey, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }))
  }

  const clearField = (key: MetadataFieldKey) => {
    setFields((prev) => ({ ...prev, [key]: '' }))
  }

  const blankAll = () => {
    setFields(EMPTY_FIELDS)
  }

  const saveAndDownload = async () => {
    if (!file || saving) return
    setSaving(true)
    setSaveError('')
    setProof('')
    try {
      // Dates parse first: one unparseable date blocks the save, named.
      const createdDate = fields.created.trim() ? parseLenientDate(fields.created) : null
      const modifiedDate = fields.modified.trim() ? parseLenientDate(fields.modified) : null
      if (fields.created.trim() && createdDate === null) {
        throw new Error('“Created” does not read as a date — type YYYY-MM-DD or a full timestamp like 2024-01-31 14:30.')
      }
      if (fields.modified.trim() && modifiedDate === null) {
        throw new Error('“Modified” does not read as a date — type YYYY-MM-DD or a full timestamp like 2024-01-31 14:30.')
      }

      const { PDFDict, PDFDocument, PDFName } = await import('pdf-lib')
      // updateMetadata:false — blanks must STAY blank in the saved file. The
      // default load would stamp Producer/ModDate back into the dictionary
      // before a single blank could be removed.
      const doc = await PDFDocument.load(await fileToPdfData(file), { updateMetadata: false })
      // Values first (the setters create the /Info dict when the file has none)…
      if (fields.title.trim()) doc.setTitle(fields.title.trim())
      if (fields.author.trim()) doc.setAuthor(fields.author.trim())
      if (fields.subject.trim()) doc.setSubject(fields.subject.trim())
      if (fields.creator.trim()) doc.setCreator(fields.creator.trim())
      if (fields.producer.trim()) doc.setProducer(fields.producer.trim())
      const keywords = fields.keywords.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
      if (keywords.length > 0) doc.setKeywords(keywords) // pdf-lib stores the array space-joined
      if (createdDate !== null) doc.setCreationDate(createdDate)
      if (modifiedDate !== null) doc.setModificationDate(modifiedDate)
      // …then blanks are REMOVED from the dictionary, never written as empty
      // strings. pdf-lib's setters require strings (they accept no undefined
      // in the installed 1.17 types), so removal goes through the info dict.
      const infoRef = doc.context.trailerInfo.Info
      const rawInfo = infoRef ? doc.context.lookup(infoRef) : undefined
      const info = rawInfo instanceof PDFDict ? rawInfo : undefined
      for (const key of Object.keys(FIELD_KEYS) as MetadataFieldKey[]) {
        if (!fields[key].trim()) info?.delete(PDFName.of(FIELD_KEYS[key]))
      }

      const out = await doc.save()

      // Prove it: reload the fresh bytes and read title/author back, in front
      // of the user, before the download starts. A failed re-read is named;
      // it never blocks the download.
      let proofLine: string
      try {
        const check = await PDFDocument.load(out, { updateMetadata: false })
        proofLine = `Re-read from the saved file: Title=“${check.getTitle() ?? '(blank)'}”, Author=“${check.getAuthor() ?? '(blank)'}”`
      } catch (pe) {
        proofLine = `Re-read from the saved file failed: ${pe instanceof Error ? pe.message : String(pe)}`
      }
      setProof(proofLine)

      const base = file.name.replace(/\.pdf$/i, '') || 'pdf'
      downloadBlob(pdfToBlob(out), `${base}-metadata.pdf`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (/encrypt/i.test(msg)) {
        setSaveError('This PDF is encrypted — this tool cannot rewrite encrypted files.')
      } else {
        setSaveError(`Could not save: ${msg}`)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!file && (
          <div data-testid="pdf-metadata-dropzone">
            <DropZone
              onFiles={onFiles}
              accept="application/pdf,.pdf"
              multiple={false}
              title="Drop a PDF to read and rewrite its info dictionary"
              hint="All eight fields read with pdf-lib in this tab; edit, blank, save"
              promise="I'll read the info dictionary the moment it lands and put every field in the editable panel below."
              chooseLabel="Choose a PDF"
            />
            <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground">
              {busy && (
                <span className="flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Opening the PDF…
                </span>
              )}
              {!busy && loadError && (
                <span className="block rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                  {loadError}
                </span>
              )}
            </p>
          </div>
        )}

        {file && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Fingerprint className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">{file.name}</span>
                {/* The page count beside the fields, so the file is known to
                    have opened whole. */}
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {pageCount} page{pageCount === 1 ? '' : 's'} · {formatBytes(file.size)}
                </span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                <X className="size-4" aria-hidden="true" /> Choose another PDF
              </Button>
            </div>

            {loadError && (
              <p role="status" aria-live="polite" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {loadError}
              </p>
            )}

            {/* The eight fields — editable, each with its own Clear. Scroll
                area keeps the Save buttons put when the panel grows. */}
            <div className="mt-3 max-h-96 space-y-3 overflow-y-auto rounded-xl border bg-muted/10 p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {TEXT_FIELDS.map(({ key, label }) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={`pmd-${key}`}>{label}</Label>
                      <button
                        type="button"
                        onClick={() => clearField(key)}
                        className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
                        aria-label={`Clear ${label}`}
                      >
                        <X className="size-3" aria-hidden="true" /> Clear
                      </button>
                    </div>
                    <Input
                      id={`pmd-${key}`}
                      data-testid={`pdf-metadata-${key}`}
                      value={fields[key]}
                      onChange={(e) => setField(key, e.target.value)}
                      placeholder="(blank)"
                    />
                  </div>
                ))}
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="pmd-keywords">Keywords</Label>
                    <button
                      type="button"
                      onClick={() => clearField('keywords')}
                      className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
                      aria-label="Clear keywords"
                    >
                      <X className="size-3" aria-hidden="true" /> Clear
                    </button>
                  </div>
                  <Textarea
                    id="pmd-keywords"
                    data-testid="pdf-metadata-keywords"
                    value={fields.keywords}
                    onChange={(e) => setField('keywords', e.target.value)}
                    placeholder="(blank)"
                    className="min-h-16"
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated — “invoice, 2024, draft” saves as three keywords.
                  </p>
                </div>
                {DATE_FIELDS.map(({ key, label }) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={`pmd-${key}`}>{label}</Label>
                      <button
                        type="button"
                        onClick={() => clearField(key)}
                        className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
                        aria-label={`Clear ${label}`}
                      >
                        <X className="size-3" aria-hidden="true" /> Clear
                      </button>
                    </div>
                    <Input
                      id={`pmd-${key}`}
                      data-testid={`pdf-metadata-${key}`}
                      value={fields[key]}
                      onChange={(e) => setField(key, e.target.value)}
                      placeholder="YYYY-MM-DD HH:mm"
                    />
                    {/* The raw stored value, in a mono sub-line and on hover. */}
                    <p className="truncate font-mono text-xs text-muted-foreground" title={dateRaw[key] ?? undefined}>
                      {dateRaw[key] ? `stored as ${dateRaw[key]}` : 'not set in this file'}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                data-testid="pdf-metadata-save"
                onClick={() => void saveAndDownload()}
                disabled={saving}
                className="min-h-11"
              >
                {saving
                  ? <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  : <Download className="size-4" aria-hidden="true" />}
                {saving ? 'Saving…' : 'Save & download'}
              </Button>
              <Button type="button" variant="outline" data-testid="pdf-metadata-blank-all" onClick={blankAll} className="min-h-11">
                <Eraser className="size-4" aria-hidden="true" /> Blank all
              </Button>
              <p className="text-xs text-muted-foreground">Blank fields are removed from the dictionary, not written as empty strings.</p>
            </div>

            {(saveError || proof) && (
              <p
                role="status"
                aria-live="polite"
                className={cn(
                  'mt-3 rounded-lg border p-3 text-sm',
                  saveError
                    ? 'border-destructive/30 bg-destructive/5 text-destructive'
                    : 'border-primary/30 bg-primary/5 text-primary',
                )}
              >
                {saveError || proof}
              </p>
            )}
          </>
        )}

        <PrivacyStrip detail="The dictionary is read and rewritten with pdf-lib inside this tab — there is no upload code on the page. Nothing is remembered: metadata values belong to one file at a time, so this tool keeps no localStorage key and reload resets the panel." />
      </div>
    </div>
  )
}
