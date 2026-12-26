'use client'

// Text Width Counter — measures visible character width (Unicode East Asian Width)
// and byte size (UTF-8) of any string, entirely in the browser.

import { useCallback, useState } from 'react'
import { Copy, Eraser } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function visibleWidth(str: string): number {
  let w = 0
  for (const ch of str) {
    const code = ch.codePointAt(0) ?? 0
    // East Asian Wide or Fullwidth (U+1100–U+115F, U+2E80–U+303E, etc.)
    if (
      (code >= 0x1100 && code <= 0x115f) ||
      (code >= 0x2e80 && code <= 0x303e) ||
      (code >= 0x3041 && code <= 0x33ff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0xa000 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe10 && code <= 0xfe19) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6) ||
      (code >= 0x1f300 && code <= 0x1faff) ||
      (code >= 0x20000 && code <= 0x2fffd) ||
      (code >= 0x30000 && code <= 0x3fffd)
    ) {
      w += 2
    } else {
      w += 1
    }
  }
  return w
}

function byteLength(str: string): number {
  return new TextEncoder().encode(str).length
}

export function TextWidthCounterTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('sow-text-width-counter-settings-v1', {})

  const width = visibleWidth(value)
  const bytes = byteLength(value)
  const chars = Array.from(value).length

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Input cleared.')
  }, [])

  const handleCopy = useCallback(() => {
    if (!value) {
      toast.error('Nothing to copy — type something first.')
      return
    }
    const report = `Visible width: ${width}\nCharacters: ${chars}\nBytes (UTF-8): ${bytes}`
    copyWithFeedback(report)
  }, [value, width, chars, bytes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Input
          id="text-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-11 font-mono"
          aria-describedby="text-help"
        />
        <p id="text-help" className="text-sm text-muted-foreground">
          Live results appear as you type.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-xs text-muted-foreground">Visible width</p>
          <p className="text-2xl font-semibold tabular-nums" aria-live="polite">{width}</p>
          <p className="text-xs text-muted-foreground">units (wide chars = 2)</p>
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-xs text-muted-foreground">Characters</p>
          <p className="text-2xl font-semibold tabular-nums" aria-live="polite">{chars}</p>
          <p className="text-xs text-muted-foreground">code points</p>
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-xs text-muted-foreground">Bytes</p>
          <p className="text-2xl font-semibold tabular-nums" aria-live="polite">{bytes}</p>
          <p className="text-xs text-muted-foreground">UTF-8</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1" disabled={!value}>
          <Copy className="mr-2 h-4 w-4" />
          Copy results
        </Button>
        <Button variant="outline" onClick={handleClear} className="min-h-11 flex-1" disabled={!value}>
          <Eraser className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}
