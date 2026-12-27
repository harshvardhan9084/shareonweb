'use client'

// Micro Interaction Preview — preview button micro-interactions with easing
// curves and transforms, then copy the generated CSS. All image processing
// happens in this tab via the Canvas API; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DropZone, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  easing: 'ease-in',
  duration: 600,
  transform: 'shake'
}

const EASINGS: Record<string, string> = {
  'ease-in': 'cubic-bezier(0.42, 0, 1, 1)',
  'ease-out': 'cubic-bezier(0, 0, 0.58, 1)',
  bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  elastic: 'cubic-bezier(0.68, -0.6, 0.32, 1.6)'
}

const TRANSFORMS: Record<string, { name: string; keyframes: string }> = {
  shake: {
    name: 'shake',
    keyframes: `@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}`
  },
  scale: {
    name: 'scale',
    keyframes: `@keyframes scale {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}`
  },
  slide: {
    name: 'slide',
    keyframes: `@keyframes slide {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(12px); }
}`
  },
  glow: {
    name: 'glow',
    keyframes: `@keyframes glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
  50% { box-shadow: 0 0 20px 4px rgba(59, 130, 246, 0.5); }
}`
  }
}

function buildCss(settings: typeof DEFAULTS): string {
  const tf = TRANSFORMS[settings.transform]
  return `${tf.keyframes}

.preview-element {
  animation: ${tf.name} ${settings.duration}ms ${EASINGS[settings.easing]} infinite;
}`
}

export function MicroInteractionPreviewTool() {
  const [image, setImage] = useState<{ url: string; name: string; size: number } | null>(null)
  const [unsupported, setUnsupported] = useState(false)
  const [settings, set] = useToolSettings('micro-interaction-preview', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setUnsupported(true)
      setImage(null)
      toast.error('Please upload an image file (PNG, JPG, WEBP).')
      return
    }
    setUnsupported(false)
    const url = URL.createObjectURL(file)
    setImage({ url, name: file.name, size: file.size })
  }, [])

  const css = buildCss(settings)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your screenshot is processed in this tab with the Canvas API. Nothing is uploaded." />

      {!image && !unsupported && (
        <DropZone
          onFiles={handleFiles}
          title="Drop a button screenshot"
          hint="PNG, JPG, or WEBP — processed only on this device"
          accept="image/*"
          multiple={false}
        />
      )}

      {unsupported && (
        <Alert>
          <AlertDescription className="text-sm">
            That file type is not supported. Please upload a PNG, JPG, or WEBP image.
          </AlertDescription>
        </Alert>
      )}

      {image && (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{image.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(image.size)}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={() => {
                URL.revokeObjectURL(image.url)
                setImage(null)
              }}
            >
              Replace
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="easing-select">Easing curve</Label>
            <Select value={settings.easing} onValueChange={(v) => set({ easing: v })}>
              <SelectTrigger id="easing-select" className="min-h-11 w-full">
                <SelectValue placeholder="Pick easing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ease-in">Ease-in</SelectItem>
                <SelectItem value="ease-out">Ease-out</SelectItem>
                <SelectItem value="bounce">Bounce</SelectItem>
                <SelectItem value="elastic">Elastic</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration-slider">Duration: {settings.duration}ms</Label>
            <Slider
              id="duration-slider"
              min={100}
              max={2000}
              step={50}
              value={[settings.duration]}
              onValueChange={(v) => set({ duration: v[0] })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="transform-select">Transform style</Label>
            <Select value={settings.transform} onValueChange={(v) => set({ transform: v })}>
              <SelectTrigger id="transform-select" className="min-h-11 w-full">
                <SelectValue placeholder="Pick transform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shake">Shake</SelectItem>
                <SelectItem value="scale">Scale</SelectItem>
                <SelectItem value="slide">Slide</SelectItem>
                <SelectItem value="glow">Glow</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Live preview
            </p>
            <div className="flex items-center justify-center">
              <img
                src={image.url}
                alt="Uploaded button preview"
                className="preview-element max-h-40 max-w-full rounded-md object-contain"
                style={{ animation: `${TRANSFORMS[settings.transform].name} ${settings.duration}ms ${EASINGS[settings.easing]} infinite` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Generated CSS</Label>
            <pre className="max-h-48 overflow-auto rounded-md border border-border bg-background p-3 text-xs">
              {css}
            </pre>
            <Button
              variant="outline"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => copyWithFeedback(css)}
            >
              Copy CSS
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
