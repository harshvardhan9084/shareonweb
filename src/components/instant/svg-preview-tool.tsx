'use client'

// SVG Preview — view SVG files with zoom and code side by side.
// Everything runs in the browser using native SVG rendering.

import { useCallback, useEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, Maximize, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SvgPreviewTool() {
  const [svgCode, setSvgCode] = useState('')
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState('')
  const previewRef = useRef<HTMLDivElement>(null)
  const [settings, setSettings] = useToolSettings('svg-preview', { fitOnLoad: true })

  const validateSvg = useCallback((code: string): boolean => {
    const trimmed = code.trim()
    if (!trimmed) {
      setError('SVG code is empty.')
      return false
    }
    if (!trimmed.startsWith('<svg')) {
      setError('This does not look like valid SVG code.')
      return false
    }
    const parser = new DOMParser()
    const doc = parser.parseFromString(trimmed, 'image/svg+xml')
    if (doc.querySelector('parsererror')) {
      setError('Invalid SVG markup detected.')
      return false
    }
    setError('')
    return true
  }, [])

  const handleCodeChange = useCallback((code: string) => {
    setSvgCode(code)
    if (validateSvg(code) && settings.fitOnLoad) {
      setZoom(1)
    }
  }, [validateSvg, settings.fitOnLoad])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      if (content.length > 2000000) {
        toast.error('File is too large (max 2MB)')
        return
      }
      handleCodeChange(content)
      toast.success('SVG loaded successfully')
    }
    reader.onerror = () => toast.error('Failed to read file')
    reader.readAsText(file)
  }, [handleCodeChange])

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text.length > 2000000) {
        toast.error('Pasted content is too large (max 2MB)')
        return
      }
      handleCodeChange(text)
    } catch {
      toast.error('Unable to access clipboard')
    }
  }, [handleCodeChange])

  const zoomIn = useCallback(() => setZoom(z => Math.min(z * 1.2, 5)), [])
  const zoomOut = useCallback(() => setZoom(z => Math.max(z / 1.2, 0.2)), [])
  const fitView = useCallback(() => {
    if (!previewRef.current) return
    const svgEl = previewRef.current.querySelector('svg')
    if (!svgEl) return
    const rect = svgEl.getBoundingClientRect()
    const container = previewRef.current.getBoundingClientRect()
    const scale = Math.min(container.width / rect.width, container.height / rect.height, 1)
    setZoom(Math.max(scale, 0.2))
  }, [])

  useEffect(() => {
    if (svgCode && settings.fitOnLoad) fitView()
  }, [svgCode, settings.fitOnLoad, fitView])

  const handleDownload = useCallback(() => {
    if (!svgCode) {
      toast.error('No SVG to download')
      return
    }
    const blob = new Blob([svgCode], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename('svg-preview.svg'))
  }, [svgCode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your SVG never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="svg-code">SVG Code</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <DropZone onFile={handleFile} className="flex-1" />
          <Button variant="outline" onClick={handlePaste} className="min-h-11">Paste</Button>
        </div>
        <textarea
          id="svg-code"
          className="min-h-40 w-full rounded-md border bg-background p-3 font-mono text-sm"
          value={svgCode}
          onChange={(e) => handleCodeChange(e.target.value)}
          placeholder="<svg ...>...</svg>"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      {svgCode && !error && (
        <Tabs defaultValue="preview">
          <TabsList className="w-full">
            <TabsTrigger value="preview" className="flex-1">Preview</TabsTrigger>
            <TabsTrigger value="code" className="flex-1">Code</TabsTrigger>
          </TabsList>
          <TabsContent value="preview" className="space-y-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={zoomOut} className="min-h-11 min-w-11 shrink-0" aria-label="Zoom out">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Slider
                value={[zoom]}
                min={0.2}
                max={5}
                step={0.1}
                onValueChange={([v]) => setZoom(v)}
                className="flex-1"
                aria-label="Zoom level"
              />
              <Button variant="outline" size="icon" onClick={zoomIn} className="min-h-11 min-w-11 shrink-0" aria-label="Zoom in">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={fitView} className="min-h-11 min-w-11 shrink-0" aria-label="Fit to screen">
                <Maximize className="h-4 w-4" />
              </Button>
            </div>
            <div
              ref={previewRef}
              className="min-h-64 overflow-auto rounded-md border bg-muted p-4"
            >
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
                <div dangerouslySetInnerHTML={{ __html: svgCode }} />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="code">
            <pre className="overflow-auto rounded-md border bg-background p-4 font-mono text-sm">
              {svgCode}
            </pre>
          </TabsContent>
        </Tabs>
      )}

      {svgCode && !error && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => copyWithFeedback(svgCode)} className="min-h-11">
            <Copy className="mr-2 h-4 w-4" /> Copy Code
          </Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11">
            <Download className="mr-2 h-4 w-4" /> Download SVG
          </Button>
        </div>
      )}
    </div>
  )
}
