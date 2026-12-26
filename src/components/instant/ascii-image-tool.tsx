'use client'

// ASCII Art Maker — converts images to text art by mapping brightness to
// characters. Fully client-side: reads the image via FileReader, draws it to
// an offscreen canvas, samples pixels, and maps luminance to a chosen charset.
// No network calls, no server — everything stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { Copy, Download, ImagePlus, Invert, Trash2, Type } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const CHARSETS = {
  fine: ' .:-=+*#%@',
  blocky: ' ░▒▓█',
  sparse: ' .oO0@',
  dense: '@%#*+=-:. ',
} as const

type CharsetKey = keyof typeof CHARSETS

function imageToAscii(img: HTMLImageElement, width: number, invert: boolean, charset: string): string {
  const targetHeight = Math.max(1, Math.round(img.height * (width / img.width) * 0.5))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.drawImage(img, 0, 0, width, targetHeight)
  const { data } = ctx.getImageData(0, 0, width, targetHeight)
  let out = ''
  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
      const idx = invert ? 1 - lum : lum
      out += charset[Math.min(charset.length - 1, Math.floor(idx * charset.length))]
    }
    out += '\n'
  }
  return out
}

export function AsciiImageTool() {
  const [imgSrc, setImgSrc] = useState<string | null>(null)
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null)
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('image')
  const imgRef = useRef<HTMLImageElement | null>(null)

  const settings = useToolSettings('sow-ascii-image-settings-v1', {
    width: 80,
    invert: false,
    charset: 'fine' as CharsetKey,
  })

  const { pickFile } = useFilePick({
    accept: 'image/*',
    onFile: async (file) => {
      const url = URL.createObjectURL(file)
      setImgSrc(url)
      setFileName(file.name.replace(/\.[^.]+$/, '') || 'image')
      const img = new Image()
      img.onload = () => {
        setImgEl(img)
        imgRef.current = img
      }
      img.onerror = () => {
        toast.error('Could not read that image.')
        URL.revokeObjectURL(url)
        setImgSrc(null)
      }
      img.src = url
    },
  })

  const run = useCallback(() => {
    const img = imgRef.current
    if (!img || !img.width) {
      toast.error('Add an image first.')
      return
    }
    const out = imageToAscii(img, settings.width, settings.invert, CHARSETS[settings.charset])
    setResult(out)
  }, [settings.width, settings.invert, settings.charset])

  const clear = useCallback(() => {
    if (imgSrc) URL.revokeObjectURL(imgSrc)
    setImgSrc(null)
    setImgEl(null)
    imgRef.current = null
    setResult('')
  }, [imgSrc])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename(`${fileName}-ascii.txt`))
  }, [result, fileName])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />

      <div className="space-y-2">
        <Label>The photo</Label>
        {!imgSrc ? (
          <button
            type="button"
            onClick={pickFile}
            className="flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-background p-4 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <ImagePlus className="h-8 w-8" />
            <span className="text-sm font-medium">Drop an image or tap to browse</span>
          </button>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc} alt="Selected photo preview" className="h-16 w-16 rounded object-cover" />
            <span className="flex-1 truncate text-sm text-muted-foreground">{fileName}</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={pickFile}>
              Replace
            </Button>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={clear} aria-label="Remove image">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="width">Width: {settings.width} chars</Label>
          <Slider
            id="width"
            min={40}
            max={200}
            step={10}
            value={[settings.width]}
            onValueChange={([v]) => settings.set('width', v)}
            className="py-2"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="charset">Character set</Label>
          <Select value={settings.charset} onValueChange={(v) => settings.set('charset', v as CharsetKey)}>
            <SelectTrigger id="charset" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fine">Fine</SelectItem>
              <SelectItem value="blocky">Blocky</SelectItem>
              <SelectItem value="sparse">Sparse</SelectItem>
              <SelectItem value="dense">Dense</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-background p-3">
        <div className="flex items-center gap-2">
          <Invert className="h-4 w-4 text-muted-foreground" />
          <Label htmlFor="invert" className="text-sm font-medium">Invert brightness</Label>
        </div>
        <Switch id="invert" checked={settings.invert} onCheckedChange={(v) => settings.set('invert', v)} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          <Type className="mr-2 h-4 w-4" />
          Generate ASCII Art
        </Button>
        {result && (
          <>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </>
        )}
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-background p-3 text-xs leading-tight">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
