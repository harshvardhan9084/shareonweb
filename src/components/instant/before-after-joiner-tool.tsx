'use client'

// Before/After Joiner — stitches two images side by side with an optional
// divider line and Before/After labels. All processing happens on this device
// using the Canvas API; images never leave the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRightLeft, Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type DividerStyle = 'line' | 'gap' | 'labeled'

interface ImageData {
  dataUrl: string
  width: number
  height: number
}

export function BeforeAfterJoinerTool() {
  const [before, setBefore] = useState<ImageData | null>(null)
  const [after, setAfter] = useState<ImageData | null>(null)
  const [dividerStyle, setDividerStyle] = useState<DividerStyle>('labeled')
  const [dividerWidth, setDividerWidth] = useState(4)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const settings = useToolSettings('sow-before-after-joiner-settings-v1', {
    dividerStyle: 'labeled' as DividerStyle,
    dividerWidth: 4,
  })

  useEffect(() => {
    setDividerStyle(settings.dividerStyle)
    setDividerWidth(settings.dividerWidth)
  }, [settings])

  const loadImage = useCallback((file: File, setter: (img: ImageData) => void) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setter({ dataUrl: reader.result as string, width: img.width, height: img.height })
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [])

  const pickBefore = useFilePick((file) => loadImage(file, setBefore))
  const pickAfter = useFilePick((file) => loadImage(file, setAfter))

  const swap = useCallback(() => {
    setBefore(after)
    setAfter(before)
  }, [before, after])

  const renderResult = useCallback(() => {
    if (!before || !after) {
      toast.error('Add both images first.')
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    const maxHeight = Math.max(before.height, after.height)
    const gap = dividerStyle === 'gap' ? dividerWidth : 0
    const line = dividerStyle !== 'gap' ? dividerWidth : 0
    const labelHeight = dividerStyle === 'labeled' ? 36 : 0
    const totalWidth = before.width + after.width + gap + line
    const totalHeight = maxHeight + labelHeight

    canvas.width = totalWidth
    canvas.height = totalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, totalWidth, totalHeight)

    const beforeX = 0
    const afterX = before.width + gap + line
    const yOffset = labelHeight

    const beforeImg = new Image()
    const afterImg = new Image()
    let beforeLoaded = false
    let afterLoaded = false

    const draw = () => {
      if (!beforeLoaded || !afterLoaded) return
      ctx.drawImage(beforeImg, beforeX, yOffset, before.width, before.height)
      ctx.drawImage(afterImg, afterX, yOffset, after.width, after.height)

      if (dividerStyle === 'line' || dividerStyle === 'labeled') {
        ctx.fillStyle = '#000000'
        ctx.fillRect(before.width + gap, yOffset, line, maxHeight)
      }

      if (dividerStyle === 'labeled') {
        ctx.fillStyle = '#000000'
        ctx.fillRect(0, 0, totalWidth, labelHeight)
        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 16px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('Before', before.width / 2, labelHeight / 2)
        ctx.fillText('After', before.width + gap + line + after.width / 2, labelHeight / 2)
      }

      setResultUrl(canvas.toDataURL('image/png'))
    }

    beforeImg.onload = () => {
      beforeLoaded = true
      draw()
    }
    beforeImg.onerror = () => toast.error('Could not load the before image.')
    afterImg.onload = () => {
      afterLoaded = true
      draw()
    }
    afterImg.onerror = () => toast.error('Could not load the after image.')
    beforeImg.src = before.dataUrl
    afterImg.src = after.dataUrl
  }, [before, after, dividerStyle, dividerWidth])

  const dataUrlToBlob = (dataUrl: string): Blob => {
    const arr = dataUrl.split(',')
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png'
    const bstr = atob(arr[1])
    const u8arr = new Uint8Array(bstr.length)
    for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i)
    return new Blob([u8arr], { type: mime })
  }

  const download = useCallback(() => {
    if (!resultUrl) return
    const blob = dataUrlToBlob(resultUrl)
    downloadBlob(blob, safeFilename('before-after-joined.png'))
  }, [resultUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Before image</Label>
          {before ? (
            <img src={before.dataUrl} alt="Before" className="max-h-48 w-full rounded-md border object-contain" />
          ) : (
            <DropZone onFiles={(files) => files[0] && loadImage(files[0], setBefore)} />
          )}
          {before && (
            <Button variant="ghost" size="sm" className="min-h-11 w-full" onClick={() => setBefore(null)}>
              <ImagePlus className="mr-2 h-4 w-4" /> Replace
            </Button>
          )}
        </div>
        <div className="space-y-2">
          <Label>After image</Label>
          {after ? (
            <img src={after.dataUrl} alt="After" className="max-h-48 w-full rounded-md border object-contain" />
          ) : (
            <DropZone onFiles={(files) => files[0] && loadImage(files[0], setAfter)} />
          )}
          {after && (
            <Button variant="ghost" size="sm" className="min-h-11 w-full" onClick={() => setAfter(null)}>
              <ImagePlus className="mr-2 h-4 w-4" /> Replace
            </Button>
          )}
        </div>
      </div>
      <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={swap}>
        <ArrowRightLeft className="mr-2 h-4 w-4" /> Swap order
      </Button>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="divider-style">Divider style</Label>
          <Select id="divider-style" value={dividerStyle} onValueChange={(v) => setDividerStyle(v as DividerStyle)}>
            <option value="line">Line</option>
            <option value="gap">Gap</option>
            <option value="labeled">Labeled (Before/After)</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="divider-width">Divider width: {dividerWidth}px</Label>
          <Slider
            id="divider-width"
            min={1}
            max={20}
            step={1}
            value={[dividerWidth]}
            onValueChange={(v) => setDividerWidth(v[0])}
          />
        </div>
      </div>
      <Button className="min-h-11 w-full sm:w-auto" onClick={renderResult}>
        Join images
      </Button>
      <canvas ref={canvasRef} className="hidden" />
      {resultUrl && (
        <div className="space-y-2">
          <img src={resultUrl} alt="Joined result" className="max-h-96 w-full rounded-md border object-contain" />
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <DownloadAllButton files={[{ blob: dataUrlToBlob(resultUrl), filename: safeFilename('before-after-joined.png') }]} />
          </div>
        </div>
      )}
    </div>
  )
}
