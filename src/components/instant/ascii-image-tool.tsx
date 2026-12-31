'use client'

// ASCII Art Maker — converts a photo into a grid of characters.
// The image is drawn to a hidden canvas, sampled per cell, and mapped
// to characters by luminance. All processing stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, DropZone, PrivacyStrip, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  charset: 'classic',
  width: 100,
  invert: false,
}

const CHARSETS: Record<string, string> = {
  classic: ' .:-=+*#%@',
  blocky: ' ░▒▓█',
  fine: ' .\'`^",:;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
  minimal: ' .oO0@',
}

function imageToAscii(img: HTMLImageElement, width: number, invert: boolean, chars: string): string {
  const targetWidth = Math.max(1, Math.min(width, img.naturalWidth))
  const ratio = img.naturalHeight / img.naturalWidth
  const height = Math.max(1, Math.round(targetWidth * ratio * 0.5))
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.drawImage(img, 0, 0, targetWidth, height)
  const { data } = ctx.getImageData(0, 0, targetWidth, height)
  const lines: string[] = []
  for (let y = 0; y < height; y++) {
    let line = ''
    for (let x = 0; x < targetWidth; x++) {
      const i = (y * targetWidth + x) * 4
      const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      const normalized = invert ? 1 - luminance / 255 : luminance / 255
      const idx = Math.min(chars.length - 1, Math.floor(normalized * (chars.length - 1)))
      line += chars[idx]
    }
    lines.push(line)
  }
  return lines.join('\n')
}

export function AsciiImageTool() {
  const [settings, set] = useToolSettings('ascii-image', DEFAULTS)
  const [result, setResult] = useState('')
  const [imageName, setImageName] = useState('')
  const [hasImage, setHasImage] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      setHasImage(true)
      setImageName(file.name)
      setResult(imageToAscii(img, settings.width, settings.invert, CHARSETS[settings.charset]))
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image. Try another file.')
    }
    img.src = url
  })

  const regenerate = useCallback(() => {
    if (!imgRef.current) {
      toast.error('Pick an image first.')
      return
    }
    setResult(imageToAscii(imgRef.current, settings.width, settings.invert, CHARSETS[settings.charset]))
  }, [settings.width, settings.invert, settings.charset])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate ASCII art before downloading.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain' })
    const base = imageName.replace(/\.[^.]*$/, '') || 'ascii-art'
    downloadBlob(blob, `${base}-ascii.txt`)
  }, [result, imageName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image is processed in this tab with the Canvas API and never leaves your device." />
      {input}
      {!hasImage && (
        <DropZone
          onFiles={(files) => {
            const file = files[0]
            if (!file) return
            const url = URL.createObjectURL(file)
            const img = new Image()
            img.onload = () => {
              imgRef.current = img
              setHasImage(true)
              setImageName(file.name)
              setResult(imageToAscii(img, settings.width, settings.invert, CHARSETS[settings.charset]))
              URL.revokeObjectURL(url)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              toast.error('Could not read that image. Try another file.')
            }
            img.src = url
          }}
          title="Drop an image here"
          hint="or click to browse — PNG, JPG, or GIF"
          accept="image/*"
          multiple={false}
        />
      )}
      {hasImage && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={pick} variant="outline" className="min-h-11">Change image</Button>
            <Button onClick={regenerate} className="min-h-11">Apply</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11" disabled={!result}>Download .txt</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="charset">Character set</Label>
              <Select value={settings.charset} onValueChange={(v) => set({ charset: v })}>
                <SelectTrigger id="charset" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="classic">Classic</SelectItem>
                  <SelectItem value="blocky">Blocky</SelectItem>
                  <SelectItem value="fine">Fine</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="width">Width: {settings.width} chars</Label>
              <Slider
                id="width"
                min={40}
                max={200}
                step={5}
                value={[settings.width]}
                onValueChange={(v) => set({ width: v[0] })}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="invert" checked={settings.invert} onCheckedChange={(v) => set({ invert: v })} />
            <Label htmlFor="invert">Invert (light background)</Label>
          </div>
          {result && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Result</Label>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
              </div>
              <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-xs leading-tight">{result}</pre>
            </div>
          )}
        </>
      )}
    </div>
  )
}
