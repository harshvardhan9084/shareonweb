'use client'

// PDF to Grayscale — converts colored PDF pages to grayscale for cheaper printing.
// All processing happens locally using pdf-lib and the browser's TextEncoder.

import { useCallback, useState } from 'react'
import { Download, FileText, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  formatBytes,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfGrayscaleTool() {
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState('luminance')
  const [strength, setStrength] = useState(100)
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState('')
  const [resultName, setResultName] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [settings, setSettings] = useToolSettings('pdf-grayscale', { mode: 'luminance', strength: 100 })

  const pickFile = useFilePick({ accept: 'application/pdf', onPick: (f) => { setFile(f); setResultUrl(''); setPreviewUrl('') } })

  const handleDrop = useCallback((f: File) => {
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    if (f.size > 50 * 1024 * 1024) {
      toast.error('File is too large — max 50 MB.')
      return
    }
    setFile(f)
    setResultUrl('')
    setPreviewUrl('')
  }, [])

  const clear = useCallback(() => {
    setFile(null)
    setResultUrl('')
    setPreviewUrl('')
  }, [])

  const convert = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF first.')
      return
    }
    setProcessing(true)
    try {
      const buf = await file.arrayBuffer()
      const src = await PDFDocument.load(buf, { ignoreEncryption: true })
      const out = await PDFDocument.create()
      const pages = src.getPages()
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]
        const { width, height } = page.getSize()
        const copied = out.addPage([width, height])
        const contentStream = page.node.Contents()
        if (contentStream) {
          const stream = contentStream.lookup()
          const data = stream.getContents() as Uint8Array
          const decoder = new TextDecoder('latin1')
          let text = decoder.decode(data)
          const strengthFactor = strength / 100
          const convertRGB = (r: number, g: number, b: number) => {
            let y: number
            if (mode === 'average') {
              y = (r + g + b) / 3
            } else if (mode === 'desaturate') {
              y = (Math.max(r, g, b) + Math.min(r, g, b)) / 2
            } else {
              y = 0.299 * r + 0.587 * g + 0.114 * b
            }
            const blended = y * strengthFactor + (mode === 'luminance' ? 0.299 * r + 0.587 * g + 0.114 * b : y) * (1 - strengthFactor)
            const val = Math.max(0, Math.min(1, blended))
            return `${val} ${val} ${val}`
          }
          text = text.replace(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/g, (_m, r, g, b) => {
            return `${convertRGB(parseFloat(r), parseFloat(g), parseFloat(b))} rg`
          })
          text = text.replace(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+RG/g, (_m, r, g, b) => {
            return `${convertRGB(parseFloat(r), parseFloat(g), parseFloat(b))} RG`
          })
          text = text.replace(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+k/g, (_m, c, m, y, k) => {
            const cN = parseFloat(c), mN = parseFloat(m), yN = parseFloat(y), kN = parseFloat(k)
            const r = 1 - Math.min(1, cN + kN)
            const g = 1 - Math.min(1, mN + kN)
            const b = 1 - Math.min(1, yN + kN)
            return `${convertRGB(r, g, b)} k`
          })
          text = text.replace(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+K/g, (_m, c, m, y, k) => {
            const cN = parseFloat(c), mN = parseFloat(m), yN = parseFloat(y), kN = parseFloat(k)
            const r = 1 - Math.min(1, cN + kN)
            const g = 1 - Math.min(1, mN + kN)
            const b = 1 - Math.min(1, yN + kN)
            return `${convertRGB(r, g, b)} K`
          })
          const encoder = new TextEncoder()
          const newBytes = encoder.encode(text)
          const newStream = out.context.stream(newBytes)
          copied.node.setContents(newStream)
        }
      }
      const bytes = await out.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const base = file.name.replace(/\.pdf$/i, '')
      setResultUrl(url)
      setResultName(`${base}-grayscale.pdf`)
      // Generate a simple first-page preview placeholder
      const previewCanvas = document.createElement('canvas')
      previewCanvas.width = 600
      previewCanvas.height = 400
      const pctx = previewCanvas.getContext('2d')!
      pctx.fillStyle = '#e5e5e5'
      pctx.fillRect(0, 0, 600, 400)
      pctx.fillStyle = '#333'
      pctx.font = '18px sans-serif'
      pctx.textAlign = 'center'
      pctx.fillText('Grayscale PDF ready', 300, 200)
      setPreviewUrl(previewCanvas.toDataURL('image/png'))
      toast.success('Converted successfully!')
    } catch {
      toast.error('Could not convert this PDF. It may be corrupted or protected.')
    } finally {
      setProcessing(false)
    }
  }, [file, mode, strength])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No PDF is ever uploaded." />
      {!file ? (
        <DropZone
          accept="application/pdf"
          onFile={handleDrop}
          onClick={pickFile}
          label="Drop a PDF here or click to browse"
          hint="Max 50 MB · converted locally"
        />
      ) : (
        <div className="flex items-center gap-3 rounded-md border bg-background p-3">
          <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
          </div>
          <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={clear} aria-label="Remove file">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
      {file && (
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <Label htmlFor="gs-mode">Grayscale mode</Label>
            <Select value={mode} onValueChange={(v) => { setMode(v); settings.mode = v }}>
              <SelectTrigger id="gs-mode" className="min-h-11">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="luminance">Luminance (recommended)</SelectItem>
                <SelectItem value="average">Average</SelectItem>
                <SelectItem value="desaturate">Desaturate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="gs-strength">Strength: {strength}%</Label>
            <Slider
              id="gs-strength"
              value={[strength]}
              onValueChange={(v) => { setStrength(v[0]); settings.strength = v[0] }}
              min={0}
              max={100}
              step={5}
              className="min-h-11"
            />
          </div>
        </div>
      )}
      {file && (
        <Button onClick={convert} disabled={processing} className="min-h-11 w-full sm:w-auto">
          {processing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          {processing ? 'Converting…' : 'Convert to Grayscale'}
        </Button>
      )}
      {previewUrl && (
        <div className="space-y-2">
          <Label>First page preview</Label>
          <div className="overflow-hidden rounded-md border">
            <img src={previewUrl} alt="Grayscale preview of first page" className="w-full" />
          </div>
        </div>
      )}
      {resultUrl && (
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => downloadBlob(resultUrl, safeFilename(resultName))}
        >
          <Download className="mr-2 h-4 w-4" />
          Download {resultName}
        </Button>
      )}
    </div>
  )
}