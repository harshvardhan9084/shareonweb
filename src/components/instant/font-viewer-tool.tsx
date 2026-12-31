'use client'

// Font File Preview — type-test TTF/OTF/WOFF files locally.
// Uses the browser's FontFace API to load and render fonts entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { formatBytes, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Type } from 'lucide-react'

const DEFAULTS = { size: 32, bold: false, italic: false }

interface LoadedFont {
  name: string
  blob: Blob
  size: number
  family: string
  style: string
}

async function loadFont(file: File): Promise<LoadedFont> {
  const blob = file.slice()
  const family = `preview-${file.name.replace(/[^a-zA-Z0-9]/g, '-')}-${Date.now()}`
  const url = URL.createObjectURL(blob)
  const fontFace = new FontFace(family, `url(${url})`)
  try {
    await fontFace.load()
    document.fonts.add(fontFace)
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('Unsupported font format')
  }
  const style = fontFace.style || 'normal'
  return { name: file.name, blob, size: file.size, family, style }
}

export function FontViewerTool() {
  const [fonts, setFonts] = useState<LoadedFont[]>([])
  const [text, setText] = useState('The quick brown fox jumps over the lazy dog 0123456789')
  const [settings, set] = useToolSettings('font-viewer', DEFAULTS)

  const onFiles = useCallback(async (files: File[]) => {
    if (!files.length) return
    const valid = files.filter(f => /\.(ttf|otf|woff)$/i.test(f.name))
    if (!valid.length) {
      toast.error('Only TTF, OTF, or WOFF files are supported.')
      return
    }
    try {
      const loaded = await Promise.all(valid.map(loadFont))
      setFonts(prev => [...prev, ...loaded])
      toast.success(`Loaded ${loaded.length} font${loaded.length > 1 ? 's' : ''}`)
    } catch {
      toast.error('One or more files could not be parsed as fonts.')
    }
  }, [])

  const { pick, input } = useFilePick('.ttf,.otf,.woff', true, false, onFiles)

  const removeFont = useCallback((index: number) => {
    setFonts(prev => {
      const next = [...prev]
      const removed = next[index]
      if (removed) {
        document.fonts.delete(new FontFace(removed.family, ''))
        // Revoke the object URL by re-creating it from the blob is not possible;
        // we keep the URL in the blob's private store. Instead, we just delete the font.
      }
      next.splice(index, 1)
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    fonts.forEach(f => {
      document.fonts.delete(new FontFace(f.family, ''))
    })
    setFonts([])
  }, [fonts])

  const fontStyle = useMemo(() => ({
    fontFamily: fonts.map(f => f.family).join(', '),
    fontSize: `${settings.size}px`,
    fontWeight: settings.bold ? 700 : 400,
    fontStyle: settings.italic ? 'italic' : 'normal'
  }), [fonts, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All font files are parsed and rendered in this tab — nothing leaves your device." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11">Add Font Files</Button>
        {fonts.length > 0 && (
          <Button variant="outline" onClick={clearAll} className="min-h-11">Clear All</Button>
        )}
      </div>

      {fonts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Type className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">Drop TTF, OTF, or WOFF files to preview them.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sample-text">Sample Text</Label>
            <Input id="sample-text" value={text} onChange={e => setText(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="size">Preview Size: {settings.size}px</Label>
            <Slider id="size" min={12} max={96} step={1} value={[settings.size]} onValueChange={v => set({ size: v[0] })} />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.bold} onCheckedChange={v => set({ bold: v })} />
              Bold
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.italic} onCheckedChange={v => set({ italic: v })} />
              Italic
            </label>
          </div>

          <div className="space-y-3">
            {fonts.map((font, i) => (
              <div key={font.family} className="rounded-lg border p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{font.name}</p>
                    <p className="text-xs text-muted-foreground">{font.style} • {formatBytes(font.size)}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeFont(i)}>Remove</Button>
                </div>
                <div style={{ fontFamily: font.family, fontSize: `${settings.size}px`, fontWeight: settings.bold ? 700 : 400, fontStyle: settings.italic ? 'italic' : 'normal' }} className="break-all">
                  {text || ' '}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
