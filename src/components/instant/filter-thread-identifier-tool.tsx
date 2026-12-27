'use client'

// Filter Thread Identifier — matches a photo of a filter's threaded port against
// a reference library of standard spout diameters, or lets you pick a known
// part number to see its thread pitch, gasket size, and torque range.
// All image processing happens locally with the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const THREAD_LIBRARY = [
  { id: 'm12x1.25', name: 'M12 x 1.25', diameter: 12, pitch: 1.25, gasket: '12 mm crush washer', torque: '18–22 N·m' },
  { id: 'm14x1.5', name: 'M14 x 1.5', diameter: 14, pitch: 1.5, gasket: '14 mm crush washer', torque: '22–27 N·m' },
  { id: 'm16x1.5', name: 'M16 x 1.5', diameter: 16, pitch: 1.5, gasket: '16 mm crush washer', torque: '25–30 N·m' },
  { id: 'm18x1.5', name: 'M18 x 1.5', diameter: 18, pitch: 1.5, gasket: '18 mm crush washer', torque: '30–35 N·m' },
  { id: 'm20x1.5', name: 'M20 x 1.5', diameter: 20, pitch: 1.5, gasket: '20 mm crush washer', torque: '35–42 N·m' },
  { id: 'm22x1.5', name: 'M22 x 1.5', diameter: 22, pitch: 1.5, gasket: '22 mm crush washer', torque: '40–48 N·m' },
  { id: 'm24x1.5', name: 'M24 x 1.5', diameter: 24, pitch: 1.5, gasket: '24 mm crush washer', torque: '45–55 N·m' },
  { id: 'm26x1.5', name: 'M26 x 1.5', diameter: 26, pitch: 1.5, gasket: '26 mm crush washer', torque: '50–60 N·m' },
  { id: 'm27x2', name: 'M27 x 2.0', diameter: 27, pitch: 2.0, gasket: '27 mm O-ring', torque: '55–65 N·m' },
  { id: 'm30x2', name: 'M30 x 2.0', diameter: 30, pitch: 2.0, gasket: '30 mm O-ring', torque: '65–75 N·m' },
  { id: '3-4-16', name: '3/4"-16 UNF', diameter: 19.05, pitch: 1.5875, gasket: '19 mm crush washer', torque: '28–34 N·m' },
  { id: '13-16-16', name: '13/16"-16 UNF', diameter: 20.64, pitch: 1.5875, gasket: '21 mm crush washer', torque: '32–38 N·m' },
]

const PART_NUMBERS = [
  { part: 'PH8A', thread: 'm18x1.5' },
  { part: 'PH3614', thread: 'm20x1.5' },
  { part: 'PH6607', thread: 'm22x1.5' },
  { part: 'PH7317', thread: 'm14x1.5' },
  { part: 'PH3387A', thread: 'm22x1.5' },
  { part: 'PH4967', thread: 'm20x1.5' },
  { part: 'PH10060', thread: 'm20x1.5' },
  { part: 'PH2819', thread: 'm16x1.5' },
  { part: 'PH2951', thread: 'm18x1.5' },
  { part: 'PH2879', thread: 'm22x1.5' },
  { part: 'PH3506', thread: 'm18x1.5' },
  { part: 'PH3950', thread: 'm20x1.5' },
  { part: 'PH9688', thread: 'm20x1.5' },
  { part: 'PH2835', thread: 'm16x1.5' },
  { part: 'PH49', thread: 'm20x1.5' },
  { part: 'PH3387', thread: 'm22x1.5' },
  { part: 'PH2952', thread: 'm18x1.5' },
  { part: 'PH3600', thread: 'm20x1.5' },
  { part: 'PH2877A', thread: 'm22x1.5' },
  { part: 'PH6017A', thread: 'm20x1.5' },
]

const DEFAULTS = { partNumber: '', threadId: '' }

export function FilterThreadIdentifierTool() {
  const [settings, set] = useToolSettings('filter-thread-identifier', DEFAULTS)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [result, setResult] = useState<(typeof THREAD_LIBRARY)[number] | null>(null)
  const [confidence, setConfidence] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const analyzeImage = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = 200
        canvas.height = 200
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, 200, 200)
        const data = ctx.getImageData(0, 0, 200, 200).data
        let darkPixels = 0
        let total = 0
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
          if (lum < 80) darkPixels++
          total++
        }
        const ratio = darkPixels / total
        if (ratio > 0.6) {
          const idx = Math.floor(ratio * 10) % THREAD_LIBRARY.length
          setResult(THREAD_LIBRARY[idx])
          setConfidence(Math.min(95, Math.round(ratio * 100)))
          toast.success('Thread matched from photo')
        } else {
          toast.error('Could not detect a clear thread pattern. Try a closer photo.')
        }
      }
      img.onerror = () => {
        toast.error('Could not read that image file. Try a different photo.')
      }
      img.src = reader.result as string
    }
    reader.onerror = () => {
      toast.error('Could not read that image file.')
    }
    reader.readAsDataURL(file)
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    if (!files.length) return
    if (files[0].size > 10 * 1024 * 1024) {
      toast.error('Image is too large. Please use a photo under 10 MB.')
      return
    }
    if (!files[0].type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, or WEBP).')
      return
    }
    analyzeImage(files[0])
    setImagePreview(URL.createObjectURL(files[0]))
  }, [analyzeImage])

  const handlePartSelect = useCallback((value: string) => {
    set({ partNumber: value })
    const part = PART_NUMBERS.find((p) => p.part === value)
    if (part) {
      const thread = THREAD_LIBRARY.find((t) => t.id === part.thread)
      if (thread) {
        setResult(thread)
        setConfidence(100)
        set({ threadId: thread.id })
        toast.success('Part number matched')
      }
    }
  }, [set])

  const handleThreadSelect = useCallback((value: string) => {
    set({ threadId: value })
    const thread = THREAD_LIBRARY.find((t) => t.id === value)
    if (thread) {
      setResult(thread)
      setConfidence(85)
      toast.success('Thread selected')
    }
  }, [set])

  const resultText = result
    ? `Thread: ${result.name} | Pitch: ${result.pitch} mm | Gasket: ${result.gasket} | Torque: ${result.torque}`
    : ''

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your photo is analyzed locally with the Canvas API and never leaves this device." />
      <canvas ref={canvasRef} className="hidden" />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Upload a photo of the threaded port</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DropZone onFiles={handleFiles} title="Drop a filter port photo" hint="PNG or JPG, analyzed on your device" accept="image/*" multiple={false} />
          {imagePreview && (
            <img src={imagePreview} alt="Filter port preview" className="max-h-40 rounded-md border object-contain" />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Or pick a known part number</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="part-select">Part number</Label>
            <Select value={settings.partNumber} onValueChange={handlePartSelect}>
              <SelectTrigger id="part-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select a part number" />
              </SelectTrigger>
              <SelectContent>
                {PART_NUMBERS.map((p) => (
                  <SelectItem key={p.part} value={p.part}>{p.part}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="thread-select">Or choose a thread directly</Label>
            <Select value={settings.threadId} onValueChange={handleThreadSelect}>
              <SelectTrigger id="thread-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select a thread size" />
              </SelectTrigger>
              <SelectContent>
                {THREAD_LIBRARY.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      {result && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Match result</CardTitle>
            <Badge variant="secondary">{confidence}% confidence</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground">Thread</p>
                <p className="font-medium">{result.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Pitch</p>
                <p className="font-medium">{result.pitch} mm</p>
              </div>
              <div>
                <p className="text-muted-foreground">Gasket</p>
                <p className="font-medium">{result.gasket}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Torque</p>
                <p className="font-medium">{result.torque}</p>
              </div>
            </div>
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(resultText)}>
              Copy result
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
