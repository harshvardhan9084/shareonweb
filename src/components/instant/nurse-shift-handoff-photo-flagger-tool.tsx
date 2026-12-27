'use client'

// Handoff Photo Flagger — annotate a whiteboard or paper handoff photo with
// color-coded highlight boxes and labels, then download the result as a PNG.
// Everything runs on-device via the Canvas API; no image ever leaves the tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useFilePick, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { color: 'red' }

interface Mark {
  x: number; y: number; w: number; h: number
  color: string; label: string
}

export function NurseShiftHandoffPhotoFlaggerTool() {
  const [settings, set] = useToolSettings('nurse-shift-handoff-photo-flagger', DEFAULTS)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [marks, setMarks] = useState<Mark[]>([])
  const [drawing, setDrawing] = useState(false)
  const [start, setStart] = useState({ x: 0, y: 0 })
  const [current, setCurrent] = useState({ x: 0, y: 0 })
  const [labelDraft, setLabelDraft] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const drawImage = useCallback((image: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxW = 900
    const scale = Math.min(1, maxW / image.width)
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        let source = image
        if (file.size > 10 * 1024 * 1024) {
          const c = document.createElement('canvas')
          const scale = Math.min(1, 2000 / image.width)
          c.width = Math.round(image.width * scale)
          c.height = Math.round(image.height * scale)
          const ctx = c.getContext('2d')
          if (ctx) {
            ctx.drawImage(image, 0, 0, c.width, c.height)
            const downscaled = new Image()
            downscaled.onload = () => {
              setImg(downscaled)
              drawImage(downscaled)
            }
            downscaled.src = c.toDataURL('image/png')
            return
          }
        }
        setImg(source)
        drawImage(source)
      }
      image.src = reader.result as string
    }
    reader.readAsDataURL(file)
    setMarks([])
  }, [drawImage])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const getPos = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const scaleX = canvasRef.current!.width / rect.width
    const scaleY = canvasRef.current!.height / rect.height
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY }
  }

  const onMouseDown = (e: React.MouseEvent) => {
    if (!img) return
    const p = getPos(e)
    setDrawing(true)
    setStart(p)
    setCurrent(p)
  }

  const onMouseMove = (e: React.MouseEvent) => {
    if (!drawing) return
    setCurrent(getPos(e))
  }

  const onMouseUp = () => {
    if (!drawing || !img) return
    const x = Math.min(start.x, current.x)
    const y = Math.min(start.y, current.y)
    const w = Math.abs(current.x - start.x)
    const h = Math.abs(current.y - start.y)
    if (w > 5 && h > 5) {
      setMarks(prev => [...prev, { x, y, w, h, color: settings.color, label: labelDraft.trim() || 'Note' }])
      setLabelDraft('')
    }
    setDrawing(false)
  }

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    marks.forEach(m => {
      ctx.fillStyle = m.color === 'red' ? 'rgba(239,68,68,0.35)' : 'rgba(234,179,8,0.35)'
      ctx.fillRect(m.x, m.y, m.w, m.h)
      ctx.strokeStyle = m.color === 'red' ? '#dc2626' : '#ca8a04'
      ctx.lineWidth = 3
      ctx.strokeRect(m.x, m.y, m.w, m.h)
      ctx.font = 'bold 16px sans-serif'
      ctx.fillStyle = m.color === 'red' ? '#dc2626' : '#ca8a04'
      ctx.fillText(m.label, m.x + 4, m.y - 6)
    })
    if (drawing) {
      const x = Math.min(start.x, current.x)
      const y = Math.min(start.y, current.y)
      const w = Math.abs(current.x - start.x)
      const h = Math.abs(current.y - start.y)
      ctx.fillStyle = settings.color === 'red' ? 'rgba(239,68,68,0.35)' : 'rgba(234,179,8,0.35)'
      ctx.fillRect(x, y, w, h)
      ctx.strokeStyle = settings.color === 'red' ? '#dc2626' : '#ca8a04'
      ctx.lineWidth = 3
      ctx.strokeRect(x, y, w, h)
    }
  }, [img, marks, drawing, start, current, settings.color])

  useEffect(() => {
    redraw()
  }, [redraw])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'handoff-flagged.png')
    }, 'image/png')
  }

  const updateLabel = (index: number, value: string) => {
    setMarks(prev => prev.map((m, i) => i === index ? { ...m, label: value || 'Note' } : m))
  }

  const removeMark = (index: number) => {
    setMarks(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photo is processed with the Canvas API in this tab and never leaves your device." />
      {input}
      {!img ? (
        <div className="rounded-lg border-2 border-dashed border-border p-8 text-center">
          <p className="mb-4 text-sm text-muted-foreground">Upload a photo of your handoff board or paper note.</p>
          <Button onClick={pick} className="min-h-11">Choose Photo</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="highlight-color">Highlight color</Label>
              <Select value={settings.color} onValueChange={(v) => set({ color: v })}>
                <SelectTrigger id="highlight-color" className="min-h-11 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="red">Red — urgent</SelectItem>
                  <SelectItem value="yellow">Yellow — follow-up</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex-1 min-w-[200px]">
              <Label htmlFor="label-input">Label (optional)</Label>
              <Input
                id="label-input"
                value={labelDraft}
                onChange={(e) => setLabelDraft(e.target.value)}
                placeholder="e.g. Check vitals"
                className="min-h-11"
              />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              className="block max-w-full cursor-crosshair"
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp}
            />
          </div>

          {marks.length > 0 && (
            <div className="space-y-2">
              <Label>Highlighted regions</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {marks.map((m, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-md border border-border p-2">
                    <Badge variant={m.color === 'red' ? 'destructive' : 'secondary'}>{m.color === 'red' ? 'Urgent' : 'Follow-up'}</Badge>
                    <Input
                      value={m.label}
                      onChange={(e) => updateLabel(i, e.target.value)}
                      className="min-h-9 h-9 flex-1"
                      aria-label={`Label for region ${i + 1}`}
                    />
                    <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeMark(i)}>Remove</Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button onClick={pick} variant="outline" className="min-h-11">New Photo</Button>
            <Button onClick={download} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}