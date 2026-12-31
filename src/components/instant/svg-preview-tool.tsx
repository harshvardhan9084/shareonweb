'use client'

// SVG Preview — view an SVG file with zoom controls and a side-by-side code panel.
// Everything runs on this device using the FileReader, Blob, and Canvas APIs.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { ZoomIn, ZoomOut, RotateCw, Download, Copy } from 'lucide-react'

const DEFAULTS = { zoom: 1, rotate: 0 }

export function SvgPreviewTool() {
  const [svgText, setSvgText] = useState('')
  const [error, setError] = useState('')
  const [settings, set] = useToolSettings('svg-preview', DEFAULTS)
  const svgRef = useRef<SVGSVGElement>(null)
  const [svgBlob, setSvgBlob] = useState<Blob | null>(null)
  const [pngBlob, setPngBlob] = useState<Blob | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        setError('The file is empty.')
        toast.error('The file is empty.')
        return
      }
      const parser = new DOMParser()
      const doc = parser.parseFromString(text, 'image/svg+xml')
      if (doc.querySelector('parsererror')) {
        setError('Invalid SVG markup.')
        toast.error('Invalid SVG markup.')
        return
      }
      setSvgText(text)
      setSvgBlob(new Blob([text], { type: 'image/svg+xml' }))
      setError('')
      set({ zoom: 1, rotate: 0 })
      toast.success('SVG loaded.')
    }
    reader.readAsText(file)
  }, [set])

  const handlePaste = useCallback((text: string) => {
    if (!text.trim()) {
      setError('Pasted content is empty.')
      toast.error('Pasted content is empty.')
      return
    }
    const parser = new DOMParser()
    const doc = parser.parseFromString(text, 'image/svg+xml')
    if (doc.querySelector('parsererror')) {
      setError('Invalid SVG markup.')
      toast.error('Invalid SVG markup.')
      return
    }
    setSvgText(text)
    setSvgBlob(new Blob([text], { type: 'image/svg+xml' }))
    setError('')
    set({ zoom: 1, rotate: 0 })
    toast.success('SVG loaded from paste.')
  }, [set])

  const renderPng = useCallback(async () => {
    if (!svgRef.current) return
    const svg = svgRef.current
    const clone = svg.cloneNode(true) as SVGSVGElement
    const xml = new XMLSerializer().serializeToString(clone)
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = 2
      canvas.width = img.naturalWidth * scale
      canvas.height = img.naturalHeight * scale
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((b) => {
        if (b) {
          setPngBlob(b)
          toast.success('PNG ready.')
        }
        URL.revokeObjectURL(url)
      }, 'image/png')
    }
    img.src = url
  }, [])

  const handleDownloadSvg = useCallback(() => {
    if (!svgBlob) return
    downloadBlob(svgBlob, 'preview.svg')
  }, [svgBlob])

  const handleDownloadPng = useCallback(() => {
    if (pngBlob) {
      downloadBlob(pngBlob, 'preview.png')
    } else {
      toast.error('Generate the PNG first.')
    }
  }, [pngBlob])

  const handleClear = useCallback(() => {
    setSvgText('')
    setSvgBlob(null)
    setPngBlob(null)
    setError('')
    set({ zoom: 1, rotate: 0 })
  }, [set])

  const zoom = useCallback((factor: number) => {
    set({ zoom: Math.min(5, Math.max(0.2, settings.zoom * factor)) })
  }, [settings.zoom, set])

  const rotate = useCallback(() => {
    set({ rotate: (settings.rotate + 90) % 360 })
  }, [settings.rotate, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your SVG is read and rendered in this tab. Nothing is uploaded." />

      {!svgText ? (
        <div className="space-y-4">
          <DropZone
            onFiles={handleFiles}
            title="Drop an SVG file here"
            hint="or click to browse — also works with paste"
            accept=".svg,image/svg+xml"
            multiple={false}
          />
          <div className="space-y-2">
            <Label htmlFor="svg-paste">Or paste SVG code</Label>
            <Textarea
              id="svg-paste"
              placeholder="<svg ...>"
              value={svgText}
              onChange={(e) => setSvgText(e.target.value)}
              className="min-h-32 font-mono text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => handlePaste(svgText)} className="min-h-11">
              Load from text
            </Button>
            <TwoStepClear
              question="Clear the SVG preview?"
              onErase={handleClear}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => zoom(1.2)} aria-label="Zoom in">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => zoom(0.8)} aria-label="Zoom out">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={rotate} aria-label="Rotate">
              <RotateCw className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">{Math.round(settings.zoom * 100)}%</span>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={handleDownloadSvg}>
                <Download className="mr-2 h-4 w-4" /> SVG
              </Button>
              <Button variant="outline" className="min-h-11" onClick={renderPng}>
                PNG
              </Button>
              {pngBlob && (
                <Button className="min-h-11" onClick={handleDownloadPng}>
                  <Download className="mr-2 h-4 w-4" /> Download PNG
                </Button>
              )}
              <TwoStepClear
                question="Clear the SVG preview?"
                onErase={handleClear}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-background p-4 overflow-auto" style={{ maxHeight: '480px' }}>
              <svg
                ref={svgRef}
                dangerouslySetInnerHTML={{ __html: svgText }}
                className="h-auto w-full"
                style={{ transform: `scale(${settings.zoom}) rotate(${settings.rotate}deg)`, transformOrigin: 'center center' }}
                aria-label="SVG preview"
              />
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium">Source code</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(svgText)}
                  aria-label="Copy SVG source"
                >
                  <Copy className="mr-2 h-4 w-4" /> Copy
                </Button>
              </div>
              <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs font-mono">
                {svgText}
              </pre>
            </div>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}