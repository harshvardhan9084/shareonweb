'use client'

// Images → PDF — turn a set of photos or scans into one PDF on this device.
// Page size (fit-to-image, A4, Letter), orientation, margins and ordering
// are all under your control; pdf-lib does the assembly, the browser's own
// canvas normalizes anything that is not already a PNG or JPEG.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown, ArrowUp, FileDown, FileImage, FileText, Loader2, Trash2,
} from 'lucide-react'
import { pdfToBlob } from '@/lib/pdf-loader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropZone, downloadBlob, formatBytes, PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type PageSize = 'fit' | 'a4' | 'letter'
type Orientation = 'auto' | 'portrait' | 'landscape'
type Margin = 0 | 18 | 36

type OrderMode = 'upload' | 'name'

interface Item {
  file: File
  id: string
  /** Object URL for the row thumbnail — revoked on remove, clear and unmount. */
  url: string
  /** Insertion sequence — lets the upload-order mode be restored exactly. */
  seq: number
}

/** The assembled PDF stays alive for the inline preview and re-download. */
interface LastPdf {
  blob: Blob
  name: string
  url: string
  settingsKey: string
  listKey: string
}

const A4: [number, number] = [595.28, 841.89]
const LETTER: [number, number] = [612, 792]
const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif|bmp|avif)$/

// Decode-and-embed holds each image as a full bitmap plus its embedded JPEG
// bytes; 15 MB per image and 30 images per PDF are the honest ceilings for
// one tab.
const IMAGE_CAP_BYTES = 15 * 1024 ** 2
const IMAGE_COUNT_CAP = 30

// Bounding box the page-shape preview renders inside (px) — the box itself is
// sized purely from the page aspect ratio, so the shape stays true.
const PREVIEW_MAX_H = 224
const PREVIEW_MAX_W = 288

function isImage(f: File): boolean {
  return IMAGE_TYPES.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name)
}

interface ImagesToPdfSettings {
  outName: string
  pageSize: PageSize
  orientation: Orientation
  margin: Margin
  quality: number
  /** How the list orders: as uploaded, or by file name (A to Z). */
  order: OrderMode
}

const DEFAULTS: ImagesToPdfSettings = {
  outName: 'images.pdf',
  pageSize: 'a4',
  orientation: 'auto',
  margin: 18,
  quality: 0.92,
  order: 'upload',
}

/** Natural name sort — "scan2" lands before "scan10". */
function sortByName(list: Item[]): Item[] {
  return [...list].sort((a, b) =>
    a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }),
  )
}

/** Decode an image and normalize it to JPEG bytes (EXIF orientation applied). */
async function toJpeg(file: File, quality: number): Promise<Uint8Array> {
  const bitmap = await (async () => {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      return await createImageBitmap(file)
    }
  })()
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff' // flatten transparency for JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', quality),
  )
  return new Uint8Array(await blob.arrayBuffer())
}

export function ImagesToPdfTool() {
  const [items, setItems] = useState<Item[]>([])
  const [building, setBuilding] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [resultSize, setResultSize] = useState<number | null>(null)
  const [lastPdf, setLastPdf] = useState<LastPdf | null>(null)
  // Settings memory (sow-imagestopdf-settings-v1): the page shape, margin,
  // quality, order and output name persist, so another build never re-enters
  // them. The images themselves never persist.
  const [settings, set] = useToolSettings<ImagesToPdfSettings>('imagestopdf', DEFAULTS)
  const { outName, pageSize, orientation, margin, quality, order } = settings
  // w/h ratio of the first image, read off the preview img once it loads — lets
  // the page-shape preview mirror "fit to image" and auto orientation live.
  const [firstImageAspect, setFirstImageAspect] = useState<number | null>(null)
  const nextSeqRef = useRef(0)

  // Mirror for the unmount cleanup: a []-deps effect cannot read fresh state,
  // so every minted thumbnail URL stays reachable through this ref.
  const itemsRef = useRef<Item[]>([])
  const lastPdfUrlRef = useRef<string | null>(null)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    return () => {
      for (const it of itemsRef.current) URL.revokeObjectURL(it.url)
      if (lastPdfUrlRef.current) URL.revokeObjectURL(lastPdfUrlRef.current)
    }
  }, [])

  const totalSize = useMemo(() => items.reduce((s, i) => s + i.file.size, 0), [items])

  const currentSettingsKey = `${pageSize}|${orientation}|${margin}|${quality}`
  const currentListKey = items.map((i) => i.id).join('|')
  const settingsStale = lastPdf !== null && lastPdf.settingsKey !== currentSettingsKey
  const listStale = lastPdf !== null && lastPdf.listKey !== currentListKey

  // Page-shape preview: the same numbers the build uses, expressed as a CSS box
  // (aspect ratio + inset percentages). No canvas — the first image renders
  // object-contain inside the page-minus-margin area, like the build places it.
  const pageBox = useMemo(() => {
    if (pageSize === 'fit') {
      const aspect = firstImageAspect ?? 0.75
      return {
        w: aspect,
        h: 1,
        marginX: 0,
        marginY: 0,
        label: 'Fit to image — each page takes its image’s own size',
      }
    }
    const [short, long] = pageSize === 'a4' ? A4 : LETTER
    const landscape =
      orientation === 'landscape' || (orientation === 'auto' && (firstImageAspect ?? 0) > 1)
    const pw = landscape ? long : short
    const ph = landscape ? short : long
    return {
      w: pw,
      h: ph,
      marginX: (margin / pw) * 100,
      marginY: (margin / ph) * 100,
      label: `${Math.round(pw)} × ${Math.round(ph)} pt · margin ${margin} pt`,
    }
  }, [pageSize, orientation, margin, firstImageAspect])

  const previewRatio = pageBox.w / pageBox.h
  const previewHeight = Math.min(PREVIEW_MAX_H, Math.round(PREVIEW_MAX_W / previewRatio))

  function addFiles(files: File[]) {
    setError(null)
    setResultSize(null)
    const imgs = files.filter(isImage)
    if (imgs.length === 0) {
      setError('Drop image files — JPEG, PNG, WebP, GIF, BMP or AVIF.')
      return
    }
    const accepted = imgs.filter((f) => f.size <= IMAGE_CAP_BYTES)
    const oversized = imgs.length - accepted.length
    const notes: string[] = []
    const skipped = files.length - imgs.length
    if (skipped > 0) notes.push(`${skipped} non-image file${skipped === 1 ? ' was' : 's were'} skipped.`)
    if (oversized > 0) {
      notes.push(
        `${oversized} image${oversized === 1 ? ' was' : 's were'} skipped — this page caps at 15 MB per image, because each one is decoded to a full bitmap in this tab. Downscale it first.`,
      )
    }
    const room = Math.max(0, IMAGE_COUNT_CAP - items.length)
    if (accepted.length > room) {
      notes.push(
        room === 0
          ? 'The list already holds 30 images — the cap is 30 per PDF. Build this PDF first, then start a new one.'
          : `Only the next ${room} image${room === 1 ? ' was' : 's were'} added — the list caps at 30 images per PDF. Build this PDF first, then start a new one.`,
      )
    }
    if (notes.length > 0) setError(notes.join(' '))
    if (room === 0) return
    const added = accepted.slice(0, room).map((f, i) => ({
      file: f,
      id: `${Date.now()}-${items.length}-${i}-${f.name}`,
      url: URL.createObjectURL(f),
      seq: nextSeqRef.current++,
    }))
    const merged = [...items, ...added]
    setItems(order === 'name' ? sortByName(merged) : merged)
  }

  /** Switch the list's order mode: name sorts naturally, upload restores the
   *  exact insertion sequence. Either way the built result goes stale. */
  function applyOrder(next: OrderMode) {
    set({ order: next })
    setItems((prev) => (next === 'name' ? sortByName(prev) : [...prev].sort((a, b) => a.seq - b.seq)))
    setResultSize(null)
  }

  function move(idx: number, dir: -1 | 1) {
    setItems((prev) => {
      const to = idx + dir
      if (to < 0 || to >= prev.length) return prev
      const next = [...prev]
      const [m] = next.splice(idx, 1)
      next.splice(to, 0, m)
      return next
    })
  }

  function removeAt(idx: number) {
    const victim = items[idx]
    if (victim) URL.revokeObjectURL(victim.url)
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  function clearAll() {
    for (const it of items) URL.revokeObjectURL(it.url)
    setItems([])
    setResultSize(null)
    setFirstImageAspect(null)
    if (lastPdf) {
      URL.revokeObjectURL(lastPdf.url)
      lastPdfUrlRef.current = null
      setLastPdf(null)
    }
  }

  async function build() {
    if (items.length === 0) return
    setBuilding(true)
    setError(null)
    setResultSize(null)
    try {
      // pdf-lib rides in its own chunk, loaded when the build actually runs.
      const { PDFDocument } = await import('pdf-lib')
      const out = await PDFDocument.create()
      for (let i = 0; i < items.length; i++) {
        setProgress(`Embedding image ${i + 1} of ${items.length}…`)
        const { file } = items[i]
        const bytes = new Uint8Array(await file.arrayBuffer())
        let embed: Awaited<ReturnType<typeof out.embedJpg>>
        let iw: number
        let ih: number
        if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
          try {
            embed = await out.embedPng(bytes)
            iw = embed.width
            ih = embed.height
          } catch {
            // Some "PNGs" are actually re-labeled JPEGs — fall through to decode.
            const jpg = await toJpeg(file, quality)
            embed = await out.embedJpg(jpg)
            iw = embed.width
            ih = embed.height
          }
        } else if (file.type === 'image/jpeg' || /\.(jpe?g)$/i.test(file.name)) {
          // Canvas-normalize so EXIF rotation is baked in honestly.
          const jpg = await toJpeg(file, quality)
          embed = await out.embedJpg(jpg)
          iw = embed.width
          ih = embed.height
        } else {
          const jpg = await toJpeg(file, quality)
          embed = await out.embedJpg(jpg)
          iw = embed.width
          ih = embed.height
        }

        let pw: number
        let ph: number
        if (pageSize === 'fit') {
          pw = iw
          ph = ih
        } else {
          const [short, long] = pageSize === 'a4' ? A4 : LETTER
          const landscape =
            orientation === 'landscape' || (orientation === 'auto' && iw > ih)
          ;[pw, ph] = landscape ? [long, short] : [short, long]
        }
        const page = out.addPage([pw, ph])
        const m = pageSize === 'fit' ? 0 : margin
        const scale = Math.min((pw - 2 * m) / iw, (ph - 2 * m) / ih)
        const w = iw * scale
        const h = ih * scale
        page.drawImage(embed, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h })
      }
      const blob = pdfToBlob(await out.save())
      const name = outName.endsWith('.pdf') ? outName : `${outName || 'images'}.pdf`
      // Keep the built PDF: its object URL feeds the inline preview and the
      // download button. The build no longer downloads on its own — the file
      // is shown (proof) first, and the download is its own click.
      const url = URL.createObjectURL(blob)
      if (lastPdfUrlRef.current) URL.revokeObjectURL(lastPdfUrlRef.current)
      lastPdfUrlRef.current = url
      setResultSize(blob.size)
      setLastPdf({
        blob,
        name,
        url,
        settingsKey: `${pageSize}|${orientation}|${margin}|${quality}`,
        listKey: items.map((i) => i.id).join('|'),
      })
    } catch {
      setError('Building the PDF failed — one of the images may be too large for this device\u2019s memory. Try fewer images at once.')
    } finally {
      setBuilding(false)
      setProgress('')
    }
  }

  return (
    <div>
      {items.length === 0 ? (
        <DropZone
          onFiles={addFiles}
          accept="image/*"
          title="Drop images — they become one PDF, in order"
          hint="JPEG, PNG, WebP, GIF, BMP, AVIF. Reorder before building; nothing is uploaded."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileImage className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {items.length} image{items.length === 1 ? '' : 's'} · {formatBytes(totalSize)}
                </p>
                <p className="text-xs text-muted-foreground">Each image lands on its own page, in this order.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={outName}
                onChange={(e) => set({ outName: e.target.value })}
                aria-label="PDF file name"
                className="h-9 w-40"
              />
              <Button size="sm" onClick={build} disabled={building}>
                {building ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileText className="size-4" aria-hidden="true" />}
                {building ? progress || 'Building…' : 'Build PDF'}
              </Button>
              <Button size="sm" variant="outline" onClick={clearAll}>
                Clear
              </Button>
            </div>
          </div>

          {resultSize !== null && (
            <p role="status" aria-live="polite" className="mt-3 rounded-lg border bg-card px-3 py-2 text-sm text-muted-foreground" data-testid="images-pdf-result">
              PDF built ({formatBytes(resultSize)}) — the preview below shows the real file; download it from there.
            </p>
          )}

          {lastPdf && (
            <section
              className="mt-3 rounded-xl border bg-card p-4"
              aria-label="Built PDF preview"
              data-testid="images-pdf-preview"
            >
              {(settingsStale || listStale) && (
                <p
                  aria-live="polite"
                  className="mb-3 inline-block rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-400"
                >
                  {settingsStale && !listStale
                    ? 'Built with earlier settings — rebuild to apply these'
                    : 'Built from an earlier image list or with earlier settings — rebuild to apply these'}
                </p>
              )}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={() => downloadBlob(lastPdf.blob, lastPdf.name)}>
                  <FileDown className="size-4" aria-hidden="true" /> Download {lastPdf.name}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {lastPdf.name} · {formatBytes(lastPdf.blob.size)} — the same file the preview renders.
                </span>
              </div>
              <iframe src={lastPdf.url} title="Built PDF preview" className="h-96 w-full rounded-lg border" />
              <p className="mt-2 text-xs text-muted-foreground">
                Rendered by this browser’s own PDF viewer — the Download button above saves exactly this file. Changed a setting or the list? Build again without re-adding the images.
              </p>
            </section>
          )}

          <section className="mt-3 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="Page options">
            <label className="text-xs font-medium text-muted-foreground">
              Page size
              <select
                value={pageSize}
                onChange={(e) => { set({ pageSize: e.target.value as PageSize }); setResultSize(null) }}
                className="mt-1 block h-9 w-full rounded-lg border bg-background px-2 text-sm text-foreground"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit to image</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Orientation
              <select
                value={orientation}
                onChange={(e) => { set({ orientation: e.target.value as Orientation }); setResultSize(null) }}
                disabled={pageSize === 'fit'}
                className="mt-1 block h-9 w-full rounded-lg border bg-background px-2 text-sm text-foreground disabled:opacity-40"
              >
                <option value="auto">Auto (per image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Margin
              <select
                value={margin}
                onChange={(e) => { set({ margin: Number(e.target.value) as Margin }); setResultSize(null) }}
                disabled={pageSize === 'fit'}
                className="mt-1 block h-9 w-full rounded-lg border bg-background px-2 text-sm text-foreground disabled:opacity-40"
              >
                <option value={0}>None</option>
                <option value={18}>Small (¼″)</option>
                <option value={36}>Large (½″)</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Order
              <select
                value={order}
                onChange={(e) => applyOrder(e.target.value as OrderMode)}
                className="mt-1 block h-9 w-full rounded-lg border bg-background px-2 text-sm text-foreground"
              >
                <option value="upload">Upload order</option>
                <option value="name">By file name (A to Z)</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              JPEG quality ({Math.round(quality * 100)}%)
              <input
                type="range"
                min={50}
                max={100}
                value={Math.round(quality * 100)}
                onChange={(e) => { set({ quality: Number(e.target.value) / 100 }); setResultSize(null) }}
                aria-label="JPEG quality"
                className="mt-3 block w-full accent-[--primary]"
              />
            </label>
          </section>

          <section
            className="mt-3 rounded-xl border bg-card p-4"
            aria-label="Page shape preview"
            data-testid="images-pdf-page-preview"
          >
            <div className="flex flex-wrap items-center gap-5">
              <div
                className="relative shrink-0 rounded-md border-2 border-dashed border-muted-foreground/40 bg-background"
                style={{ height: previewHeight, aspectRatio: `${pageBox.w} / ${pageBox.h}` }}
              >
                <div
                  className={
                    pageBox.marginX > 0 || pageBox.marginY > 0
                      ? 'absolute border border-dashed border-muted-foreground/25'
                      : 'absolute'
                  }
                  style={{
                    top: `${pageBox.marginY}%`,
                    bottom: `${pageBox.marginY}%`,
                    left: `${pageBox.marginX}%`,
                    right: `${pageBox.marginX}%`,
                  }}
                >
                  {items[0] && (
                    <img
                      src={items[0].url}
                      alt={`First image, ${items[0].file.name}, placed on the page`}
                      className="size-full object-contain"
                      onLoad={(e) => {
                        const { naturalWidth, naturalHeight } = e.currentTarget
                        if (naturalWidth > 0 && naturalHeight > 0) {
                          setFirstImageAspect(naturalWidth / naturalHeight)
                        }
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="min-w-0 text-xs text-muted-foreground">
                <p className="text-sm font-medium text-foreground">Page 1 of {items.length} at current settings</p>
                <p className="mt-1">{pageBox.label}</p>
                <p className="mt-1 max-w-[46ch]">
                  Dashed box: the page. Inner outline: the margin. The image is centered, object-contain inside the
                  margins — the build places it exactly like this.
                </p>
              </div>
            </div>
          </section>

          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="mt-4 rounded-xl border" data-testid="images-pdf-list">
            <ul className="divide-y text-sm">
              {items.map((it, idx) => (
                <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {idx + 1}
                    </span>
                    <img
                      src={it.url}
                      alt=""
                      aria-hidden="true"
                      className="size-12 shrink-0 rounded border object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-xs">{it.file.name}</span>
                      <span className="text-xs text-muted-foreground">{formatBytes(it.file.size)}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <Button size="sm" variant="ghost" className="min-h-11 min-w-11" aria-label={`Move ${it.file.name} up`} disabled={idx === 0} onClick={() => move(idx, -1)}>
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" className="min-h-11 min-w-11" aria-label={`Move ${it.file.name} down`} disabled={idx === items.length - 1} onClick={() => move(idx, 1)}>
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" className="min-h-11 min-w-11" aria-label={`Remove ${it.file.name}`} onClick={() => removeAt(idx)}>
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <DropZone
            onFiles={addFiles}
            accept={acceptAll}
            compact
            title="Add more images"
            hint="They join the end of the list."
          />
        </>
      )}
      <PrivacyStrip detail="The PDF is assembled on this device with pdf-lib; images are re-encoded locally by the browser's own canvas. Nothing is uploaded. Your page size, orientation, margin, order and file-name choices stay in this browser (sow-imagestopdf-settings-v1); your images never do." />
    </div>
  )
}

const acceptAll = 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif'
