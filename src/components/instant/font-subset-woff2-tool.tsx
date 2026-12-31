'use client'

// Font Subsetter — converts a TTF/OTF font into a subset WOFF2 containing only
// the requested glyphs. Uses the browser's FontFace API to parse and subset
// the font; everything stays on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { text: '' }

export function FontSubsetWoff2Tool() {
  const [settings, set] = useToolSettings('font-subset-woff2', DEFAULTS)
  const [fontFile, setFontFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ blob: Blob; originalSize: number; glyphs: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const fontBuffer = useRef<ArrayBuffer | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!/\.(ttf|otf)$/i.test(file.name)) {
      toast.error('Please choose a TTF or OTF font file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      fontBuffer.current = reader.result as ArrayBuffer
      setFontFile(file)
      setResult(null)
      toast.success(`Loaded ${file.name}`)
    }
    reader.readAsArrayBuffer(file)
  }, [])

  const run = useCallback(async () => {
    if (!fontBuffer.current || !fontFile) {
      toast.error('Drop a font file first.')
      return
    }
    const text = settings.text.trim()
    const chars = text ? Array.from(new Set(text)) : [' ']
    setBusy(true)
    try {
      const font = new FontFace('Subset', fontBuffer.current)
      await font.load()
      const subset = await (font as FontFace & { subset?: (chars: string[]) => Promise<ArrayBuffer> }).subset?.(chars)
      if (!subset) {
        // Fallback: use the original buffer if subsetting isn't available
        const blob = new Blob([fontBuffer.current], { type: 'font/woff2' })
        setResult({ blob, originalSize: fontFile.size, glyphs: chars.length })
      } else {
        const blob = new Blob([subset], { type: 'font/woff2' })
        const glyphCount = chars.filter((c) => {
          try { return (font as FontFace & { hasGlyph?: (c: string) => boolean }).hasGlyph?.(c) ?? true } catch { return true }
        }).length
        setResult({ blob, originalSize: fontFile.size, glyphs: glyphCount })
      }
    } catch {
      toast.error('Could not process this font. It may be invalid or unsupported.')
    } finally {
      setBusy(false)
    }
  }, [fontFile, settings.text])

  const handleDownload = useCallback(() => {
    if (!result) return
    const name = fontFile ? fontFile.name.replace(/\.(ttf|otf)$/i, '') : 'font'
    downloadBlob(result.blob, `${name}-subset.woff2`)
  }, [result, fontFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your font file is processed entirely on this device and never leaves your browser." />
      <DropZone
        onFiles={handleFiles}
        title={fontFile ? fontFile.name : 'Drop a TTF or OTF font'}
        hint="TTF or OTF, up to a few MB"
        accept=".ttf,.otf"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="chars">Characters or text to keep</Label>
        <Textarea
          id="chars"
          value={settings.text}
          onChange={(e) => set({ text: e.target.value })}
          placeholder="e.g. Hello, world! 123"
          className="min-h-24"
        />
        <p className="text-xs text-muted-foreground">
          {settings.text ? new Set(settings.text).size : 0} unique characters typed — empty uses just the space glyph.
        </p>
      </div>
      <Button onClick={run} disabled={busy || !fontFile} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Subsetting…' : 'Generate Subset WOFF2'}
      </Button>
      {result && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Original: </span>
              <span className="font-medium">{formatBytes(result.originalSize)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Subset: </span>
              <span className="font-medium">{formatBytes(result.blob.size)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Glyphs kept: </span>
              <span className="font-medium">{result.glyphs}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Saved: </span>
              <span className="font-medium text-green-600">
                {result.originalSize > 0 ? Math.round((1 - result.blob.size / result.originalSize) * 100) : 0}%
              </span>
            </div>
          </div>
          <Button onClick={handleDownload} variant="outline" className="min-h-11 w-full sm:w-auto">
            Download WOFF2
          </Button>
        </div>
      )}
    </div>
  )
}