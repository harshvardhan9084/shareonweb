'use client'

// Scorecard Photo Scorer — turn a photo of a handwritten scorecard into an
// editable table with live totals. All image processing happens locally with
// the Canvas API; nothing is sent to any server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { rows: 5, cols: 4 }

export function ScorecardPhotoScorerTool() {
  const [settings, set] = useToolSettings('scorecard-photo-scorer', DEFAULTS)
  const [imgSrc, setImgSrc] = useState<string | null>(null)
  const [imgName, setImgName] = useState('')
  const [rotation, setRotation] = useState(0)
  const [cells, setCells] = useState<number[][]>([])
  const [activeCell, setActiveCell] = useState<{ r: number; c: number } | null>(null)
  const [keypadValue, setKeypadValue] = useState('')
  const [showKeypad, setShowKeypad] = useState(false)
  const [fileSize, setFileSize] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Rebuild the scoring grid whenever the row/column settings change. The
  // previous-grid bookkeeping lets this adjust state during render instead of
  // in an effect, so React discards the first pass without committing it.
  const [builtDims, setBuiltDims] = useState<{ rows: number; cols: number } | null>(null)
  if (!builtDims || builtDims.rows !== settings.rows || builtDims.cols !== settings.cols) {
    setBuiltDims({ rows: settings.rows, cols: settings.cols })
    setCells(
      Array.from(
        { length: Math.max(1, Math.min(12, settings.rows)) },
        () => Array(Math.max(1, Math.min(10, settings.cols))).fill(0),
      ),
    )
  }

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const exif = (img as any)?.exifdata?.Orientation || 1
        let rot = 0
        if (exif === 6) rot = 90
        if (exif === 8) rot = -90
        setRotation(rot)
        const canvas = document.createElement('canvas')
        const w = img.width
        const h = img.height
        canvas.width = rot === 90 || rot === -90 ? h : w
        canvas.height = rot === 90 || rot === -90 ? w : h
        const ctx = canvas.getContext('2d')!
        ctx.translate(canvas.width / 2, canvas.height / 2)
        ctx.rotate((rot * Math.PI) / 180)
        ctx.drawImage(img, -w / 2, -h / 2)
        setImgSrc(canvas.toDataURL('image/png'))
        setImgName(file.name)
        setFileSize(file.size)
      }
      img.onerror = () => {
        toast.error('Could not read that image. Try another file.')
      }
      img.src = e.target?.result as string
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsDataURL(file)
  }, [])

  const rotateManual = useCallback((dir: number) => {
    setRotation((r) => r + dir)
  }, [])

  const openCell = useCallback((r: number, c: number) => {
    setActiveCell({ r, c })
    setKeypadValue(cells[r][c] ? String(cells[r][c]) : '')
    setShowKeypad(true)
  }, [cells])

  const commitKeypad = useCallback(() => {
    if (!activeCell) return
    const v = parseInt(keypadValue, 10)
    if (isNaN(v) || v < 0 || v > 999) {
      toast.error('Enter a number between 0 and 999.')
      return
    }
    setCells((prev) => {
      const next = prev.map((row, ri) =>
        row.map((cell, ci) => (ri === activeCell.r && ci === activeCell.c ? v : cell))
      )
      return next
    })
    setShowKeypad(false)
    setActiveCell(null)
  }, [activeCell, keypadValue])

  const rowTotal = useCallback((r: number) => cells[r].reduce((a, b) => a + b, 0), [cells])
  const colTotal = useCallback((c: number) => cells.reduce((a, row) => a + row[c], 0), [cells])
  const grandTotal = useCallback(() => cells.reduce((a, row) => a + row.reduce((x, y) => x + y, 0), 0), [cells])

  const toCSV = useCallback(() => {
    const header = Array.from({ length: settings.cols }, (_, i) => `Col ${i + 1}`).join(',') + ',Total\n'
    const rows = cells
      .map((row, r) => row.join(',') + ',' + rowTotal(r))
      .join('\n')
    const cols = Array.from({ length: settings.cols }, (_, c) => colTotal(c)).join(',') + ',' + grandTotal()
    return header + rows + '\n' + cols + '\n'
  }, [cells, settings.cols, rowTotal, colTotal, grandTotal])

  const downloadPNG = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const cellW = 120
    const cellH = 40
    const pad = 20
    const w = pad * 2 + cellW * (settings.cols + 1)
    const h = pad * 2 + cellH * (settings.rows + 1)
    canvas.width = w
    canvas.height = h
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '14px sans-serif'
    ctx.fillStyle = '#000'
    for (let c = 0; c < settings.cols; c++) {
      ctx.fillText(`Col ${c + 1}`, pad + c * cellW + 10, pad + 25)
    }
    ctx.fillText('Total', pad + settings.cols * cellW + 10, pad + 25)
    for (let r = 0; r < settings.rows; r++) {
      ctx.fillText(`Row ${r + 1}`, pad + 10, pad + (r + 1) * cellH + 25)
      for (let c = 0; c < settings.cols; c++) {
        ctx.fillText(String(cells[r][c]), pad + c * cellW + 10, pad + (r + 1) * cellH + 25)
      }
      ctx.fillText(String(rowTotal(r)), pad + settings.cols * cellW + 10, pad + (r + 1) * cellH + 25)
    }
    ctx.fillText('Total', pad + 10, pad + (settings.rows + 1) * cellH + 25)
    for (let c = 0; c < settings.cols; c++) {
      ctx.fillText(String(colTotal(c)), pad + c * cellW + 10, pad + (settings.rows + 1) * cellH + 25)
    }
    ctx.fillText(String(grandTotal()), pad + settings.cols * cellW + 10, pad + (settings.rows + 1) * cellH + 25)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename(imgName || 'scorecard', 'scorecard') + '.png')
    }, 'image/png')
  }, [cells, settings.cols, settings.rows, rowTotal, colTotal, grandTotal, imgName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="scorecard-photo">Scorecard photo</Label>
        <Input
          id="scorecard-photo"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
          }}
          className="min-h-11"
        />
        {imgSrc && (
          <p className="text-sm text-muted-foreground">
            {imgName} · {formatBytes(fileSize)}
          </p>
        )}
      </div>

      {imgSrc && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => rotateManual(-90)}>
            Rotate ↺
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => rotateManual(90)}>
            Rotate ↻
          </Button>
        </div>
      )}

      {imgSrc && (
        <div className="flex flex-wrap gap-2">
          <Select
            value={String(settings.rows)}
            onValueChange={(v) => set({ rows: parseInt(v, 10) })}
          >
            <SelectTrigger id="rows-select" className="min-h-11 w-32">
              <span>{settings.rows} rows</span>
            </SelectTrigger>
          </Select>
          <Select
            value={String(settings.cols)}
            onValueChange={(v) => set({ cols: parseInt(v, 10) })}
          >
            <SelectTrigger id="cols-select" className="min-h-11 w-32">
              <span>{settings.cols} cols</span>
            </SelectTrigger>
          </Select>
        </div>
      )}

      {imgSrc && (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="p-2 text-left"></th>
                {Array.from({ length: settings.cols }, (_, c) => (
                  <th key={c} className="p-2 text-left">Col {c + 1}</th>
                ))}
                <th className="p-2 text-left">Total</th>
              </tr>
            </thead>
            <tbody>
              {cells.map((row, r) => (
                <tr key={r}>
                  <td className="p-2 font-medium">Row {r + 1}</td>
                  {row.map((cell, c) => (
                    <td key={c} className="p-2">
                      <Button
                        variant="ghost"
                        className="min-h-11 w-full justify-start"
                        onClick={() => openCell(r, c)}
                      >
                        {cell}
                      </Button>
                    </td>
                  ))}
                  <td className="p-2 font-bold">{rowTotal(r)}</td>
                </tr>
              ))}
              <tr>
                <td className="p-2 font-bold">Total</td>
                {Array.from({ length: settings.cols }, (_, c) => (
                  <td key={c} className="p-2 font-bold">{colTotal(c)}</td>
                ))}
                <td className="p-2 font-bold">{grandTotal()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {showKeypad && activeCell && (
        <div className="rounded-md border p-4 space-y-3">
          <Label htmlFor="keypad-input">Score for Row {activeCell.r + 1}, Col {activeCell.c + 1}</Label>
          <Input
            id="keypad-input"
            type="number"
            min={0}
            max={999}
            value={keypadValue}
            onChange={(e) => setKeypadValue(e.target.value)}
            className="min-h-11"
          />
          <div className="flex gap-2">
            <Button className="min-h-11 flex-1" onClick={commitKeypad}>OK</Button>
            <Button variant="outline" className="min-h-11" onClick={() => setShowKeypad(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {imgSrc && cells.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" onClick={() => copyWithFeedback(toCSV())}>
            Copy CSV
          </Button>
          <Button variant="outline" className="min-h-11" onClick={downloadPNG}>
            Download PNG
          </Button>
          <TwoStepClear
            question="Clear all scores?"
            onErase={() => { setCells(Array.from({ length: settings.rows }, () => Array(settings.cols).fill(0))) }}
          />
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}