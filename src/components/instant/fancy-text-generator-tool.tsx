'use client'

// Fancy Text Generator — converts plain text into bold, italic, script, and
// fullwidth Unicode styles. All mapping is done locally with plain string
// operations, so nothing leaves this device.

import { useCallback, useState } from 'react'
import { Copy, Download, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Unicode offset maps for each style. Each style has a base offset that we
// add to the character code of ASCII letters.
const STYLES = {
  bold: { label: 'Bold', offset: 0x1d400 - 0x41 },
  italic: { label: 'Italic', offset: 0x1d434 - 0x41 },
  boldItalic: { label: 'Bold Italic', offset: 0x1d468 - 0x41 },
  script: { label: 'Script', offset: 0x1d49c - 0x41 },
  boldScript: { label: 'Bold Script', offset: 0x1d4d0 - 0x41 },
  fullwidth: { label: 'Fullwidth', offset: 0xff21 - 0x41 },
} as const

type StyleKey = keyof typeof STYLES

function convertChar(ch: string, offset: number): string {
  const code = ch.charCodeAt(0)
  // Uppercase A-Z
  if (code >= 0x41 && code <= 0x5a) return String.fromCharCode(code + offset)
  // Lowercase a-z
  if (code >= 0x61 && code <= 0x7a) {
    // Fullwidth lowercase has its own offset
    if (offset === 0xff21 - 0x41) return String.fromCharCode(code + (0xff41 - 0x61))
    return String.fromCharCode(code + offset)
  }
  // Fullwidth digits
  if (offset === 0xff21 - 0x41 && code >= 0x30 && code <= 0x39) {
    return String.fromCharCode(code + (0xff10 - 0x30))
  }
  return ch
}

function convertText(text: string, offset: number): string {
  return text.split('').map((ch) => convertChar(ch, offset)).join('')
}

export function FancyTextGeneratorTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('fancy-text-generator', {
    bold: true,
    italic: true,
    boldItalic: true,
    script: false,
    boldScript: false,
    fullwidth: false,
  })

  const results = useCallback(() => {
    const out: Record<StyleKey, string> = { bold: '', italic: '', boldItalic: '', script: '', boldScript: '', fullwidth: '' }
    for (const key of Object.keys(STYLES) as StyleKey[]) {
      if (settings[key]) {
        out[key] = convertText(value, STYLES[key].offset)
      }
    }
    return out
  }, [value, settings])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    const anyEnabled = (Object.keys(STYLES) as StyleKey[]).some((k) => settings[k])
    if (!anyEnabled) {
      toast.error('Turn on at least one style.')
      return
    }
    toast.success('Styles generated.')
  }, [value, settings])

  useRunShortcut(run)

  const output = results()
  const enabledCount = (Object.keys(STYLES) as StyleKey[]).filter((k) => settings[k]).length

  const downloadAll = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type something first.')
      return
    }
    const lines = (Object.keys(STYLES) as StyleKey[])
      .filter((k) => settings[k])
      .map((k) => `${STYLES[k].label}: ${output[k]}`)
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('fancy-text') + '.txt')
    toast.success('Downloaded as text file.')
  }, [value, settings, output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text is never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="fancy-input">Your text</Label>
        <Input
          id="fancy-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type something cool…"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label>Styles</Label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(Object.keys(STYLES) as StyleKey[]).map((key) => (
            <div key={key} className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
              <span className="text-sm font-medium">{STYLES[key].label}</span>
              <Switch
                checked={settings[key]}
                onCheckedChange={(checked) => { settings[key] = checked }}
                aria-label={`Toggle ${STYLES[key].label} style`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          <Sparkles className="mr-2 h-4 w-4" />
          Generate Styles
        </Button>
        <Button variant="outline" onClick={downloadAll} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download All
        </Button>
      </div>
      {enabledCount > 0 && value.trim() && (
        <div className="space-y-3">
          {(Object.keys(STYLES) as StyleKey[])
            .filter((k) => settings[k])
            .map((key) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{STYLES[key].label}</span>
                  <span className="text-xs text-muted-foreground">{output[key].length} chars</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">
                    {output[key]}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => copyWithFeedback(output[key])}
                  >
                    <Copy className="mr-1 h-3 w-3" />
                    Copy
                  </Button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}