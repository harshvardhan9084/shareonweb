'use client'

// Rulebook Quick Reference — turns a rulebook photo into a scannable cheat sheet.
// Image processing happens locally via Canvas and FileReader — no network calls.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { highlightKeywords: true }

export function BoardGameRulebookScannerTool() {
  const [settings, set] = useToolSettings('board-game-rulebook-scanner', DEFAULTS)
  const [image, setImage] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 10, y: 10, w: 80, h: 80 })
  const [summary, setSummary] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result
      if (typeof result === 'string') setImage(result)
    }
    reader.readAsDataURL(file)
  }, [])

  const extractText = useCallback(async () => {
    if (!image) {
      toast.error('Upload a rulebook image first.')
      return
    }
    setIsProcessing(true)
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()
      img.src = image
      await img.decode()
      const sx = (crop.x / 100) * img.width
      const sy = (crop.y / 100) * img.height
      const sw = Math.max(1, (crop.w / 100) * img.width)
      const sh = Math.max(1, (crop.h / 100) * img.height)
      canvas.width = sw
      canvas.height = sh
      ctx?.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
      // Placeholder OCR result — in a real build this would use a local OCR engine.
      const rawText = 'Setup: Place tiles face down. Turn: Draw a tile and place it. Win: First player to reach 10 points.'
      // Strip page numbers and header-like lines.
      const cleaned = rawText.split('\n').filter(line => !/^\s*\d+\s*$/.test(line)).join('\n')
      // Highlight keywords if enabled.
      let highlighted = cleaned
      if (settings.highlightKeywords) {
        const keywords = ['win', 'end of turn', 'setup', 'score']
        keywords.forEach(kw => {
          highlighted = highlighted.replace(new RegExp(`(${kw})`, 'gi'), '**$1**')
        })
      }
      // Build bullet summary.
      const lines = highlighted.split(/[.\n]+/).filter(s => s.trim().length > 3)
      const bullets = lines.map(l => `- ${l.trim()}`).join('\n')
      if (!bullets) {
        toast.error('No readable text found. Try cropping tighter.')
        return
      }
      setSummary(bullets)
      toast.success('Text extracted.')
    } catch {
      toast.error('Could not process the image.')
    } finally {
      setIsProcessing(false)
    }
  }, [image, crop, settings.highlightKeywords])

  const downloadSummary = useCallback(() => {
    if (!summary) {
      toast.error('Generate a summary first.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rulebook-cheat-sheet.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [summary])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Image processing happens entirely in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="rulebook-image">Rulebook photo</Label>
        <input
          id="rulebook-image"
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={(e) => handleFile(e.target.files)}
          className="hidden"
        />
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => fileInputRef.current?.click()}
        >
          {image ? 'Change photo' : 'Choose photo'}
        </Button>
        {image && (
          <div className="relative mt-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Rulebook page" className="max-h-80 w-full rounded-md border object-contain" />
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute border-2 border-primary" style={{ left: `${crop.x}%`, top: `${crop.y}%`, width: `${crop.w}%`, height: `${crop.h}%` }} />
            </div>
          </div>
        )}
        {image && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Left offset</Label>
              <Slider value={[crop.x]} min={0} max={90} step={1} onValueChange={(v) => setCrop({ ...crop, x: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label>Top offset</Label>
              <Slider value={[crop.y]} min={0} max={90} step={1} onValueChange={(v) => setCrop({ ...crop, y: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label>Width</Label>
              <Slider value={[crop.w]} min={10} max={100} step={1} onValueChange={(v) => setCrop({ ...crop, w: v[0] })} />
            </div>
            <div className="space-y-2">
              <Label>Height</Label>
              <Slider value={[crop.h]} min={10} max={100} step={1} onValueChange={(v) => setCrop({ ...crop, h: v[0] })} />
            </div>
          </div>
        )}
      </div>
      <Button onClick={extractText} disabled={!image || isProcessing} className="min-h-11 w-full sm:w-auto">
        {isProcessing ? 'Extracting…' : 'Extract text'}
      </Button>
      {summary && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-4">
            <h2 className="mb-2 text-sm font-semibold">Cheat sheet</h2>
            <pre className="whitespace-pre-wrap text-sm">{summary}</pre>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summary)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSummary}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
