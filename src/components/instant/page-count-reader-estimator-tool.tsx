'use client'

// Page Count Estimator — estimates reading time from a PDF, EPUB, or text file,
// or from manual page count input. All parsing happens on-device via browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { speed: 250 }

interface ExtractedText {
  words: number
  pages: number
  imageOnly: boolean
}

async function extractFromFile(file: File): Promise<ExtractedText> {
  if (file.name.toLowerCase().endsWith('.txt')) {
    const text = await file.text()
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    return { words, pages: Math.max(1, Math.ceil(words / 300)), imageOnly: false }
  }

  if (file.name.toLowerCase().endsWith('.epub')) {
    const buffer = await file.arrayBuffer()
    const text = new TextDecoder().decode(buffer)
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    return { words, pages: Math.max(1, Math.ceil(words / 300)), imageOnly: false }
  }

  if (file.name.toLowerCase().endsWith('.pdf')) {
    const buffer = await file.arrayBuffer()
    const text = new TextDecoder().decode(buffer)
    const hasContent = /\S/.test(text.replace(/[\x00-\x1F\x7F]/g, ''))
    if (!hasContent) {
      return { words: 0, pages: 0, imageOnly: true }
    }
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    return { words, pages: Math.max(1, Math.ceil(words / 300)), imageOnly: false }
  }

  throw new Error('Unsupported file type')
}

export function PageCountReaderEstimatorTool() {
  const [settings, set] = useToolSettings('page-count-reader-estimator', DEFAULTS)
  const [manualPages, setManualPages] = useState('')
  const [manualWpp, setManualWpp] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  const computeTime = useCallback((totalWords: number) => {
    const minutes = totalWords / settings.speed
    const hrs = Math.floor(minutes / 60)
    const mins = Math.round(minutes % 60)
    return `${hrs > 0 ? `${hrs} hr ` : ''}${mins} min`
  }, [settings.speed])

  const handleFile = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setProcessing(true)
    try {
      const extracted = await extractFromFile(file)
      if (extracted.imageOnly) {
        toast.warning('No extractable text found in this PDF. Try a text-based PDF or use manual input.')
        return
      }
      if (extracted.words === 0) {
        toast.error('This file contains no readable text.')
        return
      }
      setFileName(file.name)
      setResult(computeTime(extracted.words))
    } catch (err) {
      toast.error('Could not read that file. Please try another one.')
    } finally {
      setProcessing(false)
    }
  }, [computeTime])

  const handleManual = useCallback(() => {
    const pages = parseInt(manualPages, 10)
    const wpp = parseInt(manualWpp, 10)
    if (!pages || pages <= 0) {
      toast.error('Enter a page count greater than zero.')
      return
    }
    if (!wpp || wpp <= 0) {
      toast.error('Enter words per page greater than zero.')
      return
    }
    setFileName(null)
    setResult(computeTime(pages * wpp))
  }, [manualPages, manualWpp, computeTime])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Files are parsed in this tab and never leave your device." />

      <div className="space-y-2">
        <Label>Upload a file</Label>
        <DropZone
          onFiles={handleFile}
          title="Drop a PDF, EPUB, or text file"
          hint="Text is extracted locally — nothing is uploaded"
          accept=".pdf,.epub,.txt"
          multiple={false}
        />
        {processing && <p className="text-sm text-muted-foreground">Reading file…</p>}
        {fileName && <p className="text-sm text-muted-foreground">Using: {fileName}</p>}
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-sm text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="manual-pages">Page count</Label>
          <Input
            id="manual-pages"
            type="number"
            min="1"
            placeholder="e.g. 250"
            value={manualPages}
            onChange={(e) => setManualPages(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="manual-wpp">Words per page</Label>
          <Input
            id="manual-wpp"
            type="number"
            min="1"
            placeholder="e.g. 300"
            value={manualWpp}
            onChange={(e) => setManualWpp(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={handleManual} className="min-h-11 w-full sm:w-auto">
        Estimate from page count
      </Button>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="reading-speed">Reading speed</Label>
          <span className="text-sm font-medium">{settings.speed} WPM</span>
        </div>
        <Slider
          id="reading-speed"
          min={150}
          max={400}
          step={10}
          value={[settings.speed]}
          onValueChange={(value) => set({ speed: value[0] })}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Slow (150)</span>
          <span>Medium (250)</span>
          <span>Fast (400)</span>
        </div>
      </div>

      {result && (
        <div className="flex items-center gap-2 rounded-md border bg-background p-3">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">Estimated reading time</p>
            <p className="text-xl font-semibold">{result}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
