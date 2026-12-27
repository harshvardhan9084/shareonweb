'use client'

// PDF Focus Reader — a distraction-free, single-page PDF reader with auto-advance,
// speed control, zoom, line highlight, and page memory. 100% on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Pause, Play } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useRunShortcut } from '@/components/instant/instant-kit'

const DEFAULTS = {
  speed: 8, // seconds per page
  zoom: 100,
  highlight: true,
  transition: 'fade',
}

export function PdfZoomPanReaderTool() {
  const [settings, set] = useToolSettings('pdf-zoom-pan-reader', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<any>(null)
  const [pageNum, setPageNum] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rendering, setRendering] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pageNumRef = useRef(pageNum)
  const playingRef = useRef(playing)
  const speedRef = useRef(settings.speed)
  const timerRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { pageNumRef.current = pageNum }, [pageNum])
  useEffect(() => { playingRef.current = playing }, [playing])
  useEffect(() => { speedRef.current = settings.speed }, [settings.speed])

  const renderPage = useCallback(async (page: number) => {
    if (!pdfDoc || !canvasRef.current) return
    setRendering(true)
    try {
      const pdfPage = await pdfDoc.getPage(page)
      const viewport = pdfPage.getViewport({ scale: settings.zoom / 100 })
      const canvas = canvasRef.current
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      await pdfPage.render({ canvasContext: ctx, viewport }).promise
    } catch {
      toast.error('Could not render this page.')
    } finally {
      setRendering(false)
    }
  }, [pdfDoc, settings.zoom])

  useEffect(() => {
    if (pdfDoc) renderPage(pageNum)
  }, [pdfDoc, pageNum, renderPage])

  useEffect(() => {
    const stored = sessionStorage.getItem('pdf-focus-last-page')
    if (stored && pdfDoc) {
      const p = parseInt(stored, 10)
      if (p >= 1 && p <= totalPages) setPageNum(p)
    }
  }, [pdfDoc, totalPages])

  useEffect(() => {
    if (pdfDoc) sessionStorage.setItem('pdf-focus-last-page', String(pageNum))
  }, [pdfDoc, pageNum])

  const handleFile = useCallback(async (f: File) => {
    if (!f.type.includes('pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }
    try {
      const buf = await f.arrayBuffer()
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js'
      const doc = await pdfjsLib.getDocument({ data: buf }).promise
      setPdfDoc(doc)
      setTotalPages(doc.numPages)
      setPageNum(1)
      setPlaying(false)
      toast.success(`Loaded ${doc.numPages} pages.`)
    } catch {
      toast.error('Could not read that PDF.')
    }
  }, [])

  const nextPage = useCallback(() => {
    setPageNum((p) => {
      if (p >= totalPages) {
        setPlaying(false)
        return p
      }
      return p + 1
    })
  }, [totalPages])

  const prevPage = useCallback(() => {
    setPageNum((p) => Math.max(1, p - 1))
  }, [])

  const togglePlay = useCallback(() => {
    if (!pdfDoc) {
      toast.error('Pick a PDF first.')
      return
    }
    setPlaying((p) => !p)
  }, [pdfDoc])

  useEffect(() => {
    if (playing && pdfDoc) {
      timerRef.current = window.setInterval(() => {
        if (pageNumRef.current >= totalPages) {
          setPlaying(false)
          return
        }
        setPageNum((p) => p + 1)
      }, speedRef.current * 1000)
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [playing, pdfDoc, totalPages])

  useRunShortcut(togglePlay)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowRight') {
        nextPage()
      } else if (e.key === 'ArrowLeft') {
        prevPage()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay, nextPage, prevPage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read locally in this tab and never leaves your device." />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => fileInputRef.current?.click()} className="min-h-11">
          {file ? 'Change PDF' : 'Pick PDF'}
        </Button>
        <Button onClick={togglePlay} variant="outline" className="min-h-11" disabled={!pdfDoc}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? 'Pause' : 'Play'}
        </Button>
      </div>

      {pdfDoc && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="speed">Speed (seconds/page)</Label>
              <Slider
                id="speed"
                min={2}
                max={30}
                step={1}
                value={[settings.speed]}
                onValueChange={([v]) => set({ speed: v })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoom">Zoom</Label>
              <Slider
                id="zoom"
                min={75}
                max={200}
                step={5}
                value={[settings.zoom]}
                onValueChange={([v]) => set({ zoom: v })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transition">Transition</Label>
              <Select value={settings.transition} onValueChange={(v) => set({ transition: v })}>
                <SelectTrigger id="transition" className="min-h-11 w-full">
                  <SelectValue placeholder="Transition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fade">Fade</SelectItem>
                  <SelectItem value="none">Instant</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Switch
                id="highlight"
                checked={settings.highlight}
                onCheckedChange={(v) => set({ highlight: v })}
              />
              <Label htmlFor="highlight">Line highlight</Label>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-lg border border-border bg-background">
            <canvas ref={canvasRef} className={`mx-auto max-w-full ${settings.transition === 'fade' ? 'animate-in fade-in duration-300' : ''}`} />
            {settings.highlight && !rendering && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 border-y-2 border-primary/40 bg-primary/5" />
            )}
            {rendering && <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">Rendering…</div>}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button onClick={prevPage} variant="outline" className="min-h-11" disabled={pageNum <= 1}>
              Previous
            </Button>
            <div className="text-sm text-muted-foreground">
              Page {pageNum} of {totalPages}
            </div>
            <Button onClick={nextPage} variant="outline" className="min-h-11" disabled={pageNum >= totalPages}>
              Next
            </Button>
          </div>
        </>
      )}

      {!pdfDoc && (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          Pick a PDF to start reading. Your progress is saved in this tab.
        </div>
      )}
    </div>
  )
}
